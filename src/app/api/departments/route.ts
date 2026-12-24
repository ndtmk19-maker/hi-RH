import { z } from "zod";
import { created, defineRoute, ok, parseBody } from "@/lib/api";
import { getDb } from "@/db/client";
import { logAudit } from "@/lib/domain";
import { newId } from "@/lib/utils";

export const GET = defineRoute(["admin", "manager", "member"], async () => {
  const db = getDb();
  const depts = db
    .prepare(
      `SELECT d.id, d.code, d.name, d.color_hex, d.description, d.target_headcount, d.sort_order, d.is_active,
              SUM(CASE WHEN m.id IS NOT NULL AND m.is_archived = 0 AND m.status IN ('active','probation') THEN 1 ELSE 0 END) AS active_count,
              SUM(CASE WHEN m.id IS NOT NULL AND m.is_archived = 0 AND m.status = 'probation' THEN 1 ELSE 0 END) AS probation_count,
              SUM(CASE WHEN m.id IS NOT NULL AND m.is_archived = 0 AND m.status = 'inactive' THEN 1 ELSE 0 END) AS inactive_count
       FROM departments d
       LEFT JOIN members m ON m.department_id = d.id
       GROUP BY d.id
       ORDER BY d.sort_order, d.name`
    )
    .all() as Array<{
    id: string;
    code: string;
    name: string;
    color_hex: string;
    description: string | null;
    target_headcount: number;
    sort_order: number;
    is_active: number;
    active_count: number;
    probation_count: number;
    inactive_count: number;
  }>;

  const subs = db
    .prepare(
      `SELECT s.id, s.department_id, s.name, s.description, s.sort_order, s.is_active,
              COUNT(CASE WHEN m.id IS NOT NULL AND m.is_archived = 0 AND m.status IN ('active','probation') THEN 1 END) AS member_count
       FROM subdivisions s
       LEFT JOIN members m ON m.subdivision_id = s.id
       GROUP BY s.id
       ORDER BY s.sort_order, s.name`
    )
    .all() as Array<{
    id: string;
    department_id: string;
    name: string;
    description: string | null;
    sort_order: number;
    is_active: number;
    member_count: number;
  }>;

  // Department attendance rates (excluding justified absences)
  const attRows = db
    .prepare(
      `SELECT m.department_id,
              COUNT(ar.id) AS total,
              SUM(CASE WHEN ar.status = 'present' THEN 1 ELSE 0 END) AS present_c,
              SUM(CASE WHEN ar.status = 'late' THEN 1 ELSE 0 END) AS late_c,
              SUM(CASE WHEN ar.status = 'justified' THEN 1 ELSE 0 END) AS just_c
       FROM attendance_records ar
       JOIN members m ON m.id = ar.member_id
       GROUP BY m.department_id`
    )
    .all() as Array<{ department_id: string; total: number; present_c: number; late_c: number; just_c: number }>;
  const attMap = new Map<string, number | null>();
  for (const r of attRows) {
    const denom = Math.max(0, Number(r.total) - Number(r.just_c));
    attMap.set(r.department_id, denom > 0 ? Math.round(((Number(r.present_c) + Number(r.late_c) * 0.75) / denom) * 100) : null);
  }

  return ok(
    depts.map((d) => ({
      id: d.id,
      code: d.code,
      name: d.name,
      colorHex: d.color_hex,
      description: d.description,
      targetHeadcount: d.target_headcount,
      sortOrder: d.sort_order,
      isActive: Boolean(d.is_active),
      activeCount: Number(d.active_count || 0),
      probationCount: Number(d.probation_count || 0),
      inactiveCount: Number(d.inactive_count || 0),
      attendanceRate: attMap.get(d.id) ?? null,
      subdivisions: subs
        .filter((s) => s.department_id === d.id)
        .map((s) => ({
          id: s.id,
          name: s.name,
          description: s.description,
          sortOrder: s.sort_order,
          isActive: Boolean(s.is_active),
          memberCount: Number(s.member_count || 0),
        })),
    }))
  );
});

const createDeptSchema = z.object({
  code: z.string().trim().min(2).max(6).toUpperCase(),
  name: z.string().trim().min(2).max(80),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a valid hex color like #7F11E0."),
  description: z.string().trim().max(300).optional(),
  targetHeadcount: z.number().int().min(1).max(200).optional(),
  subdivisions: z.array(z.string().trim().min(1).max(80)).optional(),
});

export const POST = defineRoute(["admin"], async ({ req, user }) => {
  const body = await parseBody(req, createDeptSchema);
  const db = getDb();
  const id = newId("dept");
  const maxOrder = Number((db.prepare(`SELECT COALESCE(MAX(sort_order), 0) AS m FROM departments`).get() as { m: number }).m);
  db.prepare(
    `INSERT INTO departments (id, code, name, color_hex, description, target_headcount, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, body.code, body.name, body.colorHex, body.description ?? null, body.targetHeadcount ?? 15, maxOrder + 1);

  if (body.subdivisions?.length) {
    const stmt = db.prepare(
      `INSERT OR IGNORE INTO subdivisions (id, department_id, name, sort_order) VALUES (?, ?, ?, ?)`
    );
    body.subdivisions.forEach((s, i) => stmt.run(newId("sub"), id, s, i + 1));
  }

  logAudit({
    actor: user,
    action: "department.created",
    entityType: "department",
    entityId: id,
    summary: `Created department ${body.name} (${body.code}).`,
  });

  return created({ id, ...body });
});
