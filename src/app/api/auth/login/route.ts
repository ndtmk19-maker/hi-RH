import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db/client";
import { runSeed } from "@/db/seed";
import {
  buildSessionCookieOptions,
  createSession,
  verifyPassword,
} from "@/lib/auth";
import { assertRateLimit, definePublicRoute, getClientIp, parseBody } from "@/lib/api";
import { UnauthenticatedError } from "@/lib/errors";
import { logAudit } from "@/lib/domain";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const POST = definePublicRoute(async ({ req }) => {
  const ip = getClientIp(req);
  assertRateLimit(`login:${ip}`, 20, 60_000);

  const { email, password } = await parseBody(req, loginSchema);
  runSeed();
  const db = getDb();
  const user = db
    .prepare(
      `SELECT id, email, name, password_hash, role, job_title, phone, avatar_initials, is_active
       FROM users WHERE lower(email) = lower(?)`
    )
    .get(email) as
    | {
        id: string;
        email: string;
        name: string;
        password_hash: string;
        role: "admin" | "manager" | "member";
        job_title: string | null;
        phone: string | null;
        avatar_initials: string;
        is_active: number;
      }
    | undefined;

  if (!user || !user.is_active || !verifyPassword(password, user.password_hash)) {
    throw new UnauthenticatedError("Invalid email or password.");
  }

  const { token, expiresAt } = createSession(user.id, {
    ipAddress: ip,
    userAgent: req.headers.get("user-agent")?.slice(0, 240) ?? null,
  });

  logAudit({
    actor: { id: user.id, name: user.name },
    action: "auth.login",
    entityType: "user",
    entityId: user.id,
    summary: `${user.name} signed in to HOI HR Control Room.`,
  });

  const res = NextResponse.json({
    ok: true,
    data: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      jobTitle: user.job_title,
      avatarInitials: user.avatar_initials,
    },
  });
  res.cookies.set({ ...buildSessionCookieOptions(expiresAt), value: token });
  return res;
});
