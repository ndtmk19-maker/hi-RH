import QRCode from "qrcode";
import { NextResponse } from "next/server";
import { defineRoute } from "@/lib/api";
import { getDb } from "@/db/client";
import { NotFoundError } from "@/lib/errors";

/**
 * Generates a QR code containing ONLY the member's opaque random token (zero PII exposed).
 * Inspired directly by ETIC Plateforme's secure QR design.
 */
export const GET = defineRoute<{ id: string }>(["admin", "manager", "member"], async ({ params }) => {
  const db = getDb();
  const m = db
    .prepare(`SELECT member_code, qr_token FROM members WHERE id = ?`)
    .get(params.id) as { member_code: string; qr_token: string } | undefined;
  if (!m) throw new NotFoundError("Member not found.");

  const pngBuffer = await QRCode.toBuffer(m.qr_token, {
    type: "png",
    width: 360,
    margin: 2,
    color: { dark: "#140F1E", light: "#FFFFFF" },
  });

  return new NextResponse(new Uint8Array(pngBuffer), {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `inline; filename="${m.member_code}-qr.png"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
});
