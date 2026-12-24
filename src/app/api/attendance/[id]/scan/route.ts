import { z } from "zod";
import { defineRoute, ok, parseBody } from "@/lib/api";
import { getDb, isUniqueConstraintError } from "@/db/client";
import { BadRequestError, NotFoundError } from "@/lib/errors";
import { newId } from "@/lib/utils";

const scanSchema = z.object({
  qrToken: z.string().trim().optional(),
  memberId: z.string().trim().optional(),
  status: z.enum(["present", "late", "absent", "justified"]).default("present"),
  method: z.enum(["qr_scan", "manual", "bulk"]).default("qr_scan"),
  justification: z.string().trim().max(300).optional().nullable(),
});

/**
 * ETIC-inspired QR attendance check-in endpoint.
 * Business results ("already_scanned", "invalid_qr") return 200 `{ ok: true, data: { result } }`.
 * Atomic SQLite UNIQUE(session_id, member_id) prevents duplicate check-ins even under concurrent scans.
 */
export const POST = defineRoute<{ id: string }>(["admin", "manager", "member"], async ({ req, user, params }) => {
  const body = await parseBody(req, scanSchema);
  const db = getDb();

  const session = db
    .prepare(`SELECT id, title, is_active FROM attendance_sessions WHERE id = ?`)
    .get(params.id) as { id: string; title: string; is_active: number } | undefined;
  if (!session) throw new NotFoundError("Attendance session not found.");
  if (!session.is_active && body.method === "qr_scan") {
    throw new BadRequestError("This attendance session is closed and no longer accepts QR scans.");
  }

  let member: { id: string; member_code: string; full_name: string; dept_code: string; dept_color: string } | undefined;
  if (body.qrToken) {
    member = db
      .prepare(
        `SELECT m.id, m.member_code, m.full_name, d.code AS dept_code, d.color_hex AS dept_color
         FROM members m JOIN departments d ON d.id = m.department_id
         WHERE m.qr_token = ? OR upper(m.member_code) = upper(?)`
      )
      .get(body.qrToken.trim(), body.qrToken.trim()) as typeof member;
    if (!member) {
      return ok({ result: "invalid_qr", message: "QR code does not match any club member." });
    }
  } else if (body.memberId) {
    member = db
      .prepare(
        `SELECT m.id, m.member_code, m.full_name, d.code AS dept_code, d.color_hex AS dept_color
         FROM members m JOIN departments d ON d.id = m.department_id
         WHERE m.id = ?`
      )
      .get(body.memberId) as typeof member;
    if (!member) throw new NotFoundError("Member not found.");
  } else {
    throw new BadRequestError("Provide either a QR token or a member ID.");
  }

  // If manual update of existing record is requested, allow correction
  const existing = db
    .prepare(`SELECT id, status, recorded_at FROM attendance_records WHERE session_id = ? AND member_id = ?`)
    .get(params.id, member.id) as { id: string; status: string; recorded_at: string } | undefined;

  if (existing) {
    if (body.method === "qr_scan") {
      return ok({
        result: "already_scanned",
        message: `${member.full_name} (${member.member_code}) is already checked in as ${existing.status}.`,
        member,
        recordedAt: existing.recorded_at,
        status: existing.status,
      });
    }
    db.prepare(
      `UPDATE attendance_records SET status = ?, justification = ?, scanned_by = ?, recorded_at = datetime('now')
       WHERE id = ?`
    ).run(body.status, body.justification ?? null, user.id, existing.id);
    return ok({
      result: "updated",
      message: `Updated ${member.full_name} to ${body.status}.`,
      member,
      status: body.status,
    });
  }

  try {
    db.prepare(
      `INSERT INTO attendance_records (id, session_id, member_id, status, method, justification, scanned_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(newId("atr"), params.id, member.id, body.status, body.method, body.justification ?? null, user.id);
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return ok({
        result: "already_scanned",
        message: `${member.full_name} (${member.member_code}) was just scanned by another device.`,
        member,
      });
    }
    throw err;
  }

  return ok({
    result: "recorded",
    message: `${member.full_name} (${member.member_code}) marked ${body.status}.`,
    member,
    status: body.status,
  });
});
