import { z } from "zod";
import { created, defineRoute, ok, parseBody } from "@/lib/api";
import { getDb } from "@/db/client";
import {
  addMemberTimeline,
  generateNextMemberCode,
  getActiveAcademicYearId,
  logAudit,
} from "@/lib/domain";
import { generateQrToken, newId, safeJsonParse } from "@/lib/utils";
import { MEMBER_STATUSES } from "@/lib/constants";

export const GET = defineRoute(["admin", "manager", "member"], async ({ req }) => {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") || "").trim();
  const deptId = sp.get("departmentId") || "";
  const status = sp.get("status") || "";
  const archived = sp.get("archived") === "true";
  const incomplete = sp.get("filter") === "incomplete";

  const where: string[] = [];
  const params: (string | number)[] = [];

  if (archived) {
    where.push("(m.is_archived = 1 OR m.status = 'archived' OR m.status = 'alumni')");
  } else {
    where.push("m.is_archived = 0");
  }
  if (q) {
    where.push("(m.full_name LIKE ? OR m.member_code LIKE ? OR COALESCE(m.email,'') LIKE ? OR COALESCE(m.role_title,'') LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }
  if (deptId) {
    where.push("m.department_id = ?");
    params.push(deptId);
  }
  if (status && (MEMBER_STATUSES as readonly string[]).includes(status)) {
    where.push("m.status = ?");
    params.push(status);
  }
  if (incomplete) {
    where.push("(m.email IS NULL OR m.email = '' OR m.phone IS NULL OR m.phone = '')");
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT m.*, d.code AS dept_code, d.name AS dept_name, d.color_hex AS dept_color,
              s.name AS sub_name, ay.name AS year_name,
              (SELECT COUNT(*) FROM attendance_records ar WHERE ar.member_id = m.id) AS att_total,
              (SELECT SUM(CASE WHEN ar.status = 'present' THEN 1 ELSE 0 END) FROM attendance_records ar WHERE ar.member_id = m.id) AS att_present,
              (SELECT SUM(CASE WHEN ar.status = 'late' THEN 1 ELSE 0 END) FROM attendance_records ar WHERE ar.member_id = m.id) AS att_late,
              (SELECT SUM(CASE WHEN ar.status = 'justified' THEN 1 ELSE 0 END) FROM attendance_records ar WHERE ar.member_id = m.id) AS att_justified
       FROM members m
       JOIN departments d ON d.id = m.department_id
       LEFT JOIN subdivisions s ON s.id = m.subdivision_id
       JOIN academic_years ay ON ay.id = m.academic_year_id
       ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
       ORDER BY d.sort_order, m.full_name`
    )
    .all(...params) as Array<Record<string, unknown>>;

  return ok(
    rows.map((r) => {
      const total = Number(r.att_total || 0);
      const just = Number(r.att_justified || 0);
      const denom = Math.max(0, total - just);
      const rate = denom > 0 ? Math.round(((Number(r.att_present || 0) + Number(r.att_late || 0) * 0.75) / denom) * 100) : null;
      return {
        id: r.id,
        memberCode: r.member_code,
        qrToken: r.qr_token,
        fullName: r.full_name,
        email: r.email,
        phone: r.phone,
        faculty: r.faculty,
        specialty: r.specialty,
        academicLevel: r.academic_level,
        departmentId: r.department_id,
        deptCode: r.dept_code,
        deptName: r.dept_name,
        deptColor: r.dept_color,
        subdivisionId: r.subdivision_id,
        subdivisionName: r.sub_name,
        roleTitle: r.role_title,
        status: r.status,
        joinedAt: r.joined_at,
        skills: safeJsonParse<string[]>(r.skills_json as string, []),
        availability: r.availability,
        academicYear: r.year_name,
        isArchived: Boolean(r.is_archived),
        attendanceRate: rate,
        attendanceTotal: total,
      };
    })
  );
});

const createMemberSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  email: z.string().trim().email("Enter a valid email.").optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  faculty: z.string().trim().max(120).optional(),
  specialty: z.string().trim().max(120).optional(),
  academicLevel: z.string().trim().max(20).optional(),
  departmentId: z.string().min(1, "Select a department."),
  subdivisionId: z.string().optional().nullable(),
  roleTitle: z.string().trim().max(80).default("Member"),
  status: z.enum(["active", "probation", "inactive", "alumni"]).default("active"),
  joinedAt: z.string().optional(),
  skills: z.array(z.string().trim()).optional(),
  availability: z.string().trim().max(140).optional(),
  hrNotes: z.string().trim().max(1000).optional(),
});

export const POST = defineRoute(["admin", "manager", "member"], async ({ req, user }) => {
  const body = await parseBody(req, createMemberSchema);
  const db = getDb();
  const yearId = getActiveAcademicYearId();
  const yearRow = db.prepare(`SELECT name FROM academic_years WHERE id = ?`).get(yearId) as { name: string };
  const id = newId("mem");
  const code = generateNextMemberCode(yearRow.name);
  const qrToken = generateQrToken();
  const joinedAt = body.joinedAt || new Date().toISOString().slice(0, 10);

  db.prepare(
    `INSERT INTO members (
      id, member_code, qr_token, full_name, email, phone, faculty, specialty, academic_level,
      department_id, subdivision_id, role_title, status, joined_at, skills_json, availability, hr_notes, academic_year_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    code,
    qrToken,
    body.fullName,
    body.email || null,
    body.phone || null,
    body.faculty ?? null,
    body.specialty ?? null,
    body.academicLevel ?? null,
    body.departmentId,
    body.subdivisionId || null,
    body.roleTitle || "Member",
    body.status,
    joinedAt,
    JSON.stringify(body.skills ?? []),
    body.availability ?? null,
    body.hrNotes ?? null,
    yearId
  );

  addMemberTimeline({
    memberId: id,
    eventType: "joined",
    title: `Member record created (${code})`,
    description: `Assigned as ${body.roleTitle || "Member"} (${body.status}).`,
    actorUserId: user.id,
  });

  logAudit({
    actor: user,
    action: "member.created",
    entityType: "member",
    entityId: id,
    summary: `Added member ${body.fullName} (${code}).`,
  });

  return created({ id, memberCode: code, qrToken });
});
