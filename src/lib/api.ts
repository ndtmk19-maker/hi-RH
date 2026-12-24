import { NextRequest, NextResponse } from "next/server";
import { ZodError, type z } from "zod";
import { AppError, RateLimitError, ValidationError } from "@/lib/errors";
import { getUserBySessionToken, SESSION_COOKIE_NAME, type AuthUser } from "@/lib/auth";
import { type UserRole } from "@/lib/constants";
import { isUniqueConstraintError } from "@/db/client";

export interface ApiSuccess<T> {
  ok: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiFailure {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function ok<T>(data: T, status = 200, meta?: Record<string, unknown>) {
  const payload: ApiSuccess<T> = meta ? { ok: true, data, meta } : { ok: true, data };
  return NextResponse.json(payload, { status });
}

export function created<T>(data: T) {
  return ok(data, 201);
}

export function handleApiError(err: unknown) {
  if (err instanceof AppError) {
    const body: ApiFailure = {
      ok: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    };
    return NextResponse.json(body, { status: err.status });
  }
  if (err instanceof ZodError) {
    const body: ApiFailure = {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: err.issues[0]?.message || "Please review the submitted fields.",
        details: err.flatten(),
      },
    };
    return NextResponse.json(body, { status: 400 });
  }
  if (isUniqueConstraintError(err)) {
    const body: ApiFailure = {
      ok: false,
      error: {
        code: "CONFLICT",
        message: "A record with this unique value already exists.",
      },
    };
    return NextResponse.json(body, { status: 409 });
  }
  console.error("[HOI-HR API ERROR]", err);
  const body: ApiFailure = {
    ok: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected server error occurred.",
    },
  };
  return NextResponse.json(body, { status: 500 });
}

export interface RouteContext<P = Record<string, string>> {
  req: NextRequest;
  user: AuthUser;
  params: P;
}

export function defineRoute<P = Record<string, string>>(
  roles: readonly UserRole[],
  handler: (ctx: RouteContext<P>) => Promise<Response>
) {
  return async (req: NextRequest, routeCtx: { params: Promise<P> }) => {
    try {
      const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
      const user = getUserBySessionToken(token);
      if (!user) {
        return NextResponse.json<ApiFailure>(
          { ok: false, error: { code: "UNAUTHENTICATED", message: "Please sign in to continue." } },
          { status: 401 }
        );
      }
      if (!roles.includes(user.role)) {
        return NextResponse.json<ApiFailure>(
          { ok: false, error: { code: "FORBIDDEN", message: "Your role does not allow this action." } },
          { status: 403 }
        );
      }
      const params = await routeCtx.params;
      return await handler({ req, user, params });
    } catch (err) {
      return handleApiError(err);
    }
  };
}

export function definePublicRoute<P = Record<string, string>>(
  handler: (ctx: { req: NextRequest; params: P }) => Promise<Response>
) {
  return async (req: NextRequest, routeCtx: { params: Promise<P> }) => {
    try {
      const params = await routeCtx.params;
      return await handler({ req, params });
    } catch (err) {
      return handleApiError(err);
    }
  };
}

export async function parseBody<S extends z.ZodTypeAny>(req: NextRequest, schema: S): Promise<z.output<S>> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new ValidationError("Request body must be valid JSON.");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || "Invalid input fields.", parsed.error.flatten());
  }
  return parsed.data;
}

// Simple bounded in-memory sliding-window rate limiter for auth & public forms
const rateBuckets = new Map<string, number[]>();

export function assertRateLimit(key: string, maxRequests: number, windowMs: number): void {
  const now = Date.now();
  const prev = rateBuckets.get(key) ?? [];
  const recent = prev.filter((t) => now - t < windowMs);
  if (recent.length >= maxRequests) {
    throw new RateLimitError();
  }
  recent.push(now);
  rateBuckets.set(key, recent);
  if (rateBuckets.size > 2000) {
    // opportunistic pruning
    for (const [k, v] of rateBuckets.entries()) {
      if (v.every((t) => now - t > windowMs)) rateBuckets.delete(k);
    }
  }
}

export function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local"
  );
}
