import { z } from "zod";
import { created, defineRoute, ok, parseBody } from "@/lib/api";
import { getDb } from "@/db/client";
import { getActiveAcademicYearId, logAudit } from "@/lib/domain";
import { newId, safeJsonParse } from "@/lib/utils";
import { REPORT_TYPES } from "@/lib/constants";

export const GET = defineRoute(["admin", "manager", "member"], async () => {
  const db = getDb();
  const reports = db
    .prepare(
      `SELECT r.id, r.title, r.report_type, r.period_label, r.status, r.version, r.updated_at, r.approved_at,
              d.code AS dept_code, d.color_hex AS dept_color,
              u.name AS author_name, rv.name AS reviewer_name,
              ay.name AS year_name
       FROM reports r
       LEFT JOIN departments d ON d.id = r.department_id
       LEFT JOIN users u ON u.id = r.author_user_id
       LEFT JOIN users rv ON rv.id = r.reviewer_user_id
       JOIN academic_years ay ON ay.id = r.academic_year_id
       ORDER BY r.updated_at DESC`
    )
    .all();

  const templates = db.prepare(`SELECT * FROM report_templates ORDER BY name`).all() as Array<Record<string, unknown>>;

  return ok({
    reports,
    templates: templates.map((t) => ({
      id: t.id,
      name: t.name,
      reportType: t.report_type,
      description: t.description,
      blocks: safeJsonParse(t.blocks_json as string, []),
    })),
  });
});

const createSchema = z.object({
  title: z.string().trim().min(2).max(160),
  reportType: z.enum(REPORT_TYPES).default("monthly"),
  departmentId: z.string().optional().nullable(),
  periodLabel: z.string().trim().max(80).optional(),
  templateId: z.string().optional().nullable(),
});

export const POST = defineRoute(["admin", "manager", "member"], async ({ req, user }) => {
  const body = await parseBody(req, createSchema);
  const db = getDb();
  const yearId = getActiveAcademicYearId();
  let blocks: unknown[] = [
    { id: newId("blk"), type: "heading", level: 2, content: "Executive summary" },
    { id: newId("blk"), type: "paragraph", content: "Write your key takeaways for House of Ideas here." },
  ];
  if (body.templateId) {
    const tpl = db.prepare(`SELECT blocks_json FROM report_templates WHERE id = ?`).get(body.templateId) as { blocks_json: string } | undefined;
    if (tpl) blocks = safeJsonParse(tpl.blocks_json, blocks);
  }
  const id = newId("rep");
  db.prepare(
    `INSERT INTO reports (id, title, report_type, department_id, academic_year_id, period_label, status, blocks_json, author_user_id)
     VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?)`
  ).run(id, body.title, body.reportType, body.departmentId || null, yearId, body.periodLabel ?? null, JSON.stringify(blocks), user.id);

  logAudit({ actor: user, action: "report.created", entityType: "report", entityId: id, summary: `Created report "${body.title}".` });
  return created({ id });
});
