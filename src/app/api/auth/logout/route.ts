import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookieOptions, deleteSessionByToken, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    try {
      deleteSessionByToken(token);
    } catch {
      // ignore
    }
  }
  const res = NextResponse.json({ ok: true, data: { signedOut: true } });
  res.cookies.set(clearSessionCookieOptions());
  return res;
}
