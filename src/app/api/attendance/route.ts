import { z } from "zod";
import { created, defineRoute, ok, parseBody } from "@/lib/api";
import { getDb } from "@/db/client";
import { getActiveAcademicYearId, logAudit } from "@/lib/domain";
import { newId } from "@/lib/utils";

export const GET = defineRoute(["admin", "manager", "member"], async () => {
  const db = getDb();
  const sessions = db
    .prepare(
      `SELECT s.*, d.code AS dept_code, d.name AS dept_name, d.color_hex AS dept_color,
              u.name AS creator_name,
              (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = s.id AND ar.status = 'present') AS present_count,
              (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = s.id AND ar.status = 'late') AS late_count,
              (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = s.id AND ar.status = 'justified') AS justified_count,
              (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = s.id AND ar.status = 'absent') AS absent_count,
              (SELECT COUNT(*) FROM attendance_records ar WHERE ar.session_id = s.id) AS total_recorded
       FROM attendance_sessions s
       LEFT JOIN departments d ON d.id = s.department_id
       LEFT JOIN users u ON u.id = s.created_by
       ORDER BY s.is_active DESC, s.session_date DESC, s.created_at DESC`
    )
    .all();

  const totalMembers = Number(
    (db.prepare(`SELECT COUNT(*) AS cnt FROM members WHERE is_archived = 0 AND status IN ('active','probation')`).get() as { cnt: number }).cnt
  );

  return ok({ sessions, totalActiveMembers: totalMembers });
});

const createSchema = z.object({
  title: z.string().trim().min(2).max(140),
  type: z.enum(["meeting", "workshop", "training", "event", "department_meeting"]).default("meeting"),
  departmentId: z.string().optional().nullable(),
  sessionDate: z.string().min(4),
  notes: z.string().trim().max(500).optional(),
});

export const POST = defineRoute(["admin", "manager", "member"], async ({ req, user }) => {
  const body = await parseBody(req, createSchema);
  const db = getDb();
  const id = newId("att");
  const yearId = getActiveAcademicYearId();

  db.prepare(
    `INSERT INTO attendance_sessions (id, title, type, department_id, academic_year_id, session_date, is_active, notes, created_by)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`
  ).run(id, body.title, body.type, body.departmentId || null, yearId, body.sessionDate, body.notes ?? null, user.id);

  logAudit({
    actor: user,
    action: "attendance.session_created",
    entityType: "attendance_session",
    entityId: id,
    summary: `Opened attendance session "${body.title}".`,
  });

  return created({ id });
});
