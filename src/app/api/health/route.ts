import { NextResponse } from "next/server";
import { getDb } from "@/db/client";

export async function GET() {
  try {
    const db = getDb();
    db.prepare("SELECT 1").get();
    return NextResponse.json({ ok: true, status: "healthy", service: "hoi-hr" });
  } catch {
    return NextResponse.json({ ok: false, status: "unhealthy" }, { status: 500 });
  }
}
