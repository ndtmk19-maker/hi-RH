import { z } from "zod";
import { defineRoute, ok, parseBody } from "@/lib/api";
import { getDb } from "@/db/client";
import { NotFoundError } from "@/lib/errors";
import { logAudit } from "@/lib/domain";

export const GET = defineRoute<{ id: string }>(["admin", "manager", "member"], async ({ params }) => {
  const db = getDb();
  const session = db
    .prepare(
      `SELECT s.*, d.code AS dept_code, d.name AS dept_name, d.color_hex AS dept_color
       FROM attendance_sessions s
       LEFT JOIN departments d ON d.id = s.department_id
       WHERE s.id = ?`
    )
    .get(params.id) as Record<string, unknown> | undefined;

  if (!session) throw new NotFoundError("Attendance session not found.");

  const records = db
    .prepare(
      `SELECT ar.id, ar.member_id, ar.status, ar.method, ar.justification, ar.recorded_at,
              m.member_code, m.full_name, d.code AS dept_code, d.color_hex AS dept_color,
              u.name AS scanner_name
       FROM attendance_records ar
       JOIN members m ON m.id = ar.member_id
       JOIN departments d ON d.id = m.department_id
       LEFT JOIN users u ON u.id = ar.scanned_by
       WHERE ar.session_id = ?
       ORDER BY ar.recorded_at DESC`
    )
    .all(params.id);

  const memberFilter = session.department_id
    ? `WHERE m.is_archived = 0 AND m.status IN ('active','probation') AND m.department_id = ?`
    : `WHERE m.is_archived = 0 AND m.status IN ('active','probation')`;
  const rosterArgs = session.department_id ? [session.department_id as string] : [];
  const roster = db
    .prepare(
      `SELECT m.id, m.member_code, m.qr_token, m.full_name, m.role_title,
              d.code AS dept_code, d.color_hex AS dept_color
       FROM members m
       JOIN departments d ON d.id = m.department_id
       ${memberFilter}
       ORDER BY d.sort_order, m.full_name`
    )
    .all(...rosterArgs);

  return ok({
    session: { ...session, isActive: Boolean(session.is_active) },
    records,
    roster,
  });
});

const patchSchema = z.object({
  isActive: z.boolean().optional(),
  notes: z.string().trim().max(500).optional(),
});

export const PATCH = defineRoute<{ id: string }>(["admin", "manager", "member"], async ({ req, user, params }) => {
  const body = await parseBody(req, patchSchema);
  const db = getDb();
  const prev = db.prepare(`SELECT title FROM attendance_sessions WHERE id = ?`).get(params.id) as { title: string } | undefined;
  if (!prev) throw new NotFoundError("Attendance session not found.");
  if (body.isActive !== undefined) {
    db.prepare(`UPDATE attendance_sessions SET is_active = ?, updated_at = datetime('now') WHERE id = ?`).run(
      body.isActive ? 1 : 0,
      params.id
    );
  }
  if (body.notes !== undefined) {
    db.prepare(`UPDATE attendance_sessions SET notes = ?, updated_at = datetime('now') WHERE id = ?`).run(
      body.notes,
      params.id
    );
  }
  logAudit({ actor: user, action: "attendance.session_updated", entityType: "attendance_session", entityId: params.id, summary: `${body.isActive === false ? "Closed" : "Updated"} attendance session "${prev.title}".` });
  return ok({ id: params.id, updated: true });
});
