import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { type UserRole } from "@/lib/constants";
import { newId } from "@/lib/utils";
import { ForbiddenError, UnauthenticatedError } from "@/lib/errors";

export const SESSION_COOKIE_NAME = "hoi_hr_session";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 48; // 48 hours (matches VIC Recruitment session policy)

function getSigningSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  // Stable per-project secret across Vercel lambda instances when SESSION_SECRET isn't configured yet.
  // Always set a strong SESSION_SECRET in production environment variables.
  const seed = process.env.VERCEL_PROJECT_ID || process.env.VERCEL_URL || "hoi-hr-local-dev-secret-change-me";
  return crypto.createHash("sha256").update(`hoi-hr-v1:${seed}`).digest("hex");
}

function signTokenPayload(user: AuthUser, expiresAtMs: number): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      jobTitle: user.jobTitle,
      phone: user.phone,
      avatarInitials: user.avatarInitials,
      exp: expiresAtMs,
    })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", getSigningSecret()).update(payload).digest("base64url");
  return `v1.${payload}.${sig}`;
}

function verifySignedToken(token: string): AuthUser | null {
  if (!token.startsWith("v1.")) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [, payload, sig] = parts;
  const expected = crypto.createHmac("sha256", getSigningSecret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      uid: string;
      email: string;
      name: string;
      role: UserRole;
      jobTitle: string | null;
      phone: string | null;
      avatarInitials: string;
      exp: number;
    };
    if (!data.uid || !data.exp || data.exp <= Date.now()) return null;
    if (!["admin", "manager", "member"].includes(data.role)) return null;
    return {
      id: data.uid,
      email: data.email,
      name: data.name,
      role: data.role,
      jobTitle: data.jobTitle ?? null,
      phone: data.phone ?? null,
      avatarInitials: data.avatarInitials || "HR",
    };
  } catch {
    return null;
  }
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  jobTitle: string | null;
  phone: string | null;
  avatarInitials: string;
}

export function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function hashPassword(plain: string): string {
  return bcrypt.hashSync(plain, 10);
}

export function verifyPassword(plain: string, hash: string): boolean {
  return bcrypt.compareSync(plain, hash);
}

export function createSession(
  userId: string,
  meta?: { ipAddress?: string | null; userAgent?: string | null }
): { token: string; expiresAt: string } {
  const db = getDb();
  const expiresAtMs = Date.now() + SESSION_DURATION_MS;
  const expiresAt = new Date(expiresAtMs).toISOString();

  // On Vercel serverless, /tmp SQLite is not shared across instances, so emit an HMAC-signed token.
  // On normal persistent servers, use opaque DB-backed random tokens for instant revocation.
  let token: string;
  if (process.env.VERCEL === "1") {
    const u = db
      .prepare(`SELECT id, email, name, role, job_title, phone, avatar_initials FROM users WHERE id = ?`)
      .get(userId) as
      | { id: string; email: string; name: string; role: UserRole; job_title: string | null; phone: string | null; avatar_initials: string }
      | undefined;
    if (u) {
      token = signTokenPayload(
        {
          id: u.id,
          email: u.email,
          name: u.name,
          role: u.role,
          jobTitle: u.job_title,
          phone: u.phone,
          avatarInitials: u.avatar_initials,
        },
        expiresAtMs
      );
    } else {
      token = crypto.randomBytes(32).toString("base64url");
    }
  } else {
    token = crypto.randomBytes(32).toString("base64url");
  }

  const tokenHash = hashSessionToken(token);
  db.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, expires_at, ip_address, user_agent)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(newId("ses"), userId, tokenHash, expiresAt, meta?.ipAddress ?? null, meta?.userAgent ?? null);

  db.prepare(`UPDATE users SET last_login_at = datetime('now') WHERE id = ?`).run(userId);
  db.prepare(`DELETE FROM sessions WHERE expires_at < ?`).run(new Date().toISOString());

  return { token, expiresAt };
}

export function deleteSessionByToken(token: string): void {
  const db = getDb();
  const tokenHash = hashSessionToken(token);
  db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(tokenHash);
}

export function getUserBySessionToken(token: string | undefined | null): AuthUser | null {
  if (!token) return null;
  // On Vercel serverless, verify HMAC-signed token even if this lambda instance has an empty /tmp DB.
  if (process.env.VERCEL === "1" && token.startsWith("v1.")) {
    return verifySignedToken(token);
  }
  const db = getDb();
  const tokenHash = hashSessionToken(token);
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.name, u.role, u.job_title, u.phone, u.avatar_initials, u.is_active, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | {
        id: string;
        email: string;
        name: string;
        role: UserRole;
        job_title: string | null;
        phone: string | null;
        avatar_initials: string;
        is_active: number;
        expires_at: string;
      }
    | undefined;

  if (!row) {
    // Allow HMAC-verified token across separate Vercel lambda instances
    if (process.env.VERCEL === "1") {
      return verifySignedToken(token);
    }
    return null;
  }
  if (!row.is_active) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(tokenHash);
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    jobTitle: row.job_title,
    phone: row.phone,
    avatarInitials: row.avatar_initials,
  };
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return getUserBySessionToken(token);
}

export async function requireApiUser(allowedRoles?: readonly UserRole[]): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthenticatedError();
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new ForbiddenError("Your role does not allow this action.");
  }
  return user;
}

export async function requirePageUser(allowedRoles?: readonly UserRole[]): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    redirect("/?forbidden=1");
  }
  return user;
}

export function buildSessionCookieOptions(expiresAt: string) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.VERCEL === "1" || process.env.COOKIE_SECURE === "true",
    path: "/",
    expires: new Date(expiresAt),
  };
}

export function clearSessionCookieOptions() {
  return {
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.VERCEL === "1" || process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: 0,
  };
}
