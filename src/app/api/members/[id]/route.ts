import { z } from "zod";
import { defineRoute, ok, parseBody } from "@/lib/api";
import { getDb } from "@/db/client";
import { NotFoundError } from "@/lib/errors";
import { addMemberTimeline, getMemberAttendanceSummary, logAudit } from "@/lib/domain";
import { safeJsonParse } from "@/lib/utils";

export const GET = defineRoute<{ id: string }>(["admin", "manager", "member"], async ({ params }) => {
  const db = getDb();
  const m = db
    .prepare(
      `SELECT m.*, d.code AS dept_code, d.name AS dept_name, d.color_hex AS dept_color,
              s.name AS sub_name, ay.name AS year_name
       FROM members m
       JOIN departments d ON d.id = m.department_id
       LEFT JOIN subdivisions s ON s.id = m.subdivision_id
       JOIN academic_years ay ON ay.id = m.academic_year_id
       WHERE m.id = ?`
    )
    .get(params.id) as Record<string, unknown> | undefined;

  if (!m) throw new NotFoundError("Member not found.");

  const timeline = db
    .prepare(
      `SELECT t.id, t.event_type, t.title, t.description, t.created_at, u.name AS actor_name
       FROM member_timeline t
       LEFT JOIN users u ON u.id = t.actor_user_id
       WHERE t.member_id = ?
       ORDER BY t.created_at DESC`
    )
    .all(params.id);

  const attendanceHistory = db
    .prepare(
      `SELECT ar.id, ar.status, ar.method, ar.justification, ar.recorded_at,
              s.id AS session_id, s.title AS session_title, s.type AS session_type, s.session_date
       FROM attendance_records ar
       JOIN attendance_sessions s ON s.id = ar.session_id
       WHERE ar.member_id = ?
       ORDER BY s.session_date DESC`
    )
    .all(params.id);

  const evaluations = db
    .prepare(
      `SELECT e.id, e.weighted_score, e.attendance_rate_snapshot, e.justified_context,
              e.strengths, e.improvements, e.recommendations, e.status, e.approved_at,
              ec.title AS campaign_title, ec.period_type
       FROM evaluations e
       JOIN evaluation_campaigns ec ON ec.id = e.campaign_id
       WHERE e.member_id = ?
       ORDER BY e.updated_at DESC`
    )
    .all(params.id);

  let sourceCandidate = null;
  if (m.source_candidate_id) {
    sourceCandidate = db
      .prepare(
        `SELECT c.candidate_code, c.motivation, c.stage, c.created_at, rc.title AS campaign_title
         FROM candidates c
         JOIN recruitment_campaigns rc ON rc.id = c.campaign_id
         WHERE c.id = ?`
      )
      .get(m.source_candidate_id as string);
  }

  return ok({
    id: m.id,
    memberCode: m.member_code,
    qrToken: m.qr_token,
    fullName: m.full_name,
    email: m.email,
    phone: m.phone,
    faculty: m.faculty,
    specialty: m.specialty,
    academicLevel: m.academic_level,
    departmentId: m.department_id,
    deptCode: m.dept_code,
    deptName: m.dept_name,
    deptColor: m.dept_color,
    subdivisionId: m.subdivision_id,
    subdivisionName: m.sub_name,
    roleTitle: m.role_title,
    status: m.status,
    joinedAt: m.joined_at,
    leftAt: m.left_at,
    skills: safeJsonParse<string[]>(m.skills_json as string, []),
    availability: m.availability,
    hrNotes: m.hr_notes,
    academicYear: m.year_name,
    isArchived: Boolean(m.is_archived),
    archivedAt: m.archived_at,
    attendanceSummary: getMemberAttendanceSummary(params.id),
    attendanceHistory,
    evaluations,
    timeline,
    sourceCandidate,
  });
});

const patchMemberSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().nullable().optional().or(z.literal("")),
  phone: z.string().trim().max(40).nullable().optional(),
  faculty: z.string().trim().max(120).nullable().optional(),
  specialty: z.string().trim().max(120).nullable().optional(),
  academicLevel: z.string().trim().max(20).nullable().optional(),
  departmentId: z.string().optional(),
  subdivisionId: z.string().nullable().optional(),
  roleTitle: z.string().trim().max(80).optional(),
  status: z.enum(["active", "probation", "inactive", "alumni", "archived"]).optional(),
  skills: z.array(z.string().trim()).optional(),
  availability: z.string().trim().max(140).nullable().optional(),
  hrNotes: z.string().trim().max(2000).nullable().optional(),
  isArchived: z.boolean().optional(),
});

export const PATCH = defineRoute<{ id: string }>(["admin", "manager", "member"], async ({ req, user, params }) => {
  const body = await parseBody(req, patchMemberSchema);
  const db = getDb();
  const prev = db
    .prepare(`SELECT id, full_name, department_id, status, is_archived FROM members WHERE id = ?`)
    .get(params.id) as
    | { id: string; full_name: string; department_id: string; status: string; is_archived: number }
    | undefined;
  if (!prev) throw new NotFoundError("Member not found.");

  const sets: string[] = ["updated_at = datetime('now')"];
  const vals: (string | number | null)[] = [];
  if (body.fullName !== undefined) { sets.push("full_name = ?"); vals.push(body.fullName); }
  if (body.email !== undefined) { sets.push("email = ?"); vals.push(body.email || null); }
  if (body.phone !== undefined) { sets.push("phone = ?"); vals.push(body.phone || null); }
  if (body.faculty !== undefined) { sets.push("faculty = ?"); vals.push(body.faculty); }
  if (body.specialty !== undefined) { sets.push("specialty = ?"); vals.push(body.specialty); }
  if (body.academicLevel !== undefined) { sets.push("academic_level = ?"); vals.push(body.academicLevel); }
  if (body.departmentId !== undefined) { sets.push("department_id = ?"); vals.push(body.departmentId); }
  if (body.subdivisionId !== undefined) { sets.push("subdivision_id = ?"); vals.push(body.subdivisionId || null); }
  if (body.roleTitle !== undefined) { sets.push("role_title = ?"); vals.push(body.roleTitle); }
  if (body.status !== undefined) { sets.push("status = ?"); vals.push(body.status); }
  if (body.skills !== undefined) { sets.push("skills_json = ?"); vals.push(JSON.stringify(body.skills)); }
  if (body.availability !== undefined) { sets.push("availability = ?"); vals.push(body.availability); }
  if (body.hrNotes !== undefined) { sets.push("hr_notes = ?"); vals.push(body.hrNotes); }
  if (body.isArchived !== undefined) {
    sets.push("is_archived = ?", "archived_at = ?");
    vals.push(body.isArchived ? 1 : 0, body.isArchived ? new Date().toISOString() : null);
  }

  db.prepare(`UPDATE members SET ${sets.join(", ")} WHERE id = ?`).run(...vals, params.id);

  if (body.departmentId && body.departmentId !== prev.department_id) {
    const newDept = db.prepare(`SELECT name FROM departments WHERE id = ?`).get(body.departmentId) as { name: string } | undefined;
    addMemberTimeline({
      memberId: params.id,
      eventType: "transfer",
      title: `Transferred to ${newDept?.name || "new department"}`,
      actorUserId: user.id,
    });
  }
  if (body.status && body.status !== prev.status) {
    addMemberTimeline({
      memberId: params.id,
      eventType: "status_change",
      title: `Status changed to ${body.status}`,
      actorUserId: user.id,
    });
  }
  if (body.isArchived !== undefined && (body.isArchived ? 1 : 0) !== prev.is_archived) {
    addMemberTimeline({
      memberId: params.id,
      eventType: body.isArchived ? "archived" : "restored",
      title: body.isArchived ? "Record archived" : "Record restored from archives",
      actorUserId: user.id,
    });
  }

  logAudit({
    actor: user,
    action: body.isArchived ? "member.archived" : "member.updated",
    entityType: "member",
    entityId: params.id,
    summary: `Updated member ${prev.full_name}.`,
  });

  return ok({ id: params.id, updated: true });
});

export const DELETE = defineRoute<{ id: string }>(["admin"], async ({ user, params }) => {
  const db = getDb();
  const prev = db.prepare(`SELECT id, full_name FROM members WHERE id = ?`).get(params.id) as
    | { id: string; full_name: string }
    | undefined;
  if (!prev) throw new NotFoundError("Member not found.");

  // Soft-archive by default to preserve attendance/evaluation history
  db.prepare(`UPDATE members SET is_archived = 1, status = 'archived', archived_at = ?, updated_at = datetime('now') WHERE id = ?`).run(
    new Date().toISOString(),
    params.id
  );
  logAudit({
    actor: user,
    action: "member.archived",
    entityType: "member",
    entityId: params.id,
    summary: `Archived member ${prev.full_name}.`,
  });
  return ok({ id: params.id, archived: true });
});
