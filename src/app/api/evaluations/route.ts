import { z } from "zod";
import { created, defineRoute, ok, parseBody } from "@/lib/api";
import { getDb } from "@/db/client";
import { DEFAULT_EVALUATION_CRITERIA, EVAL_PERIOD_TYPES } from "@/lib/constants";
import { getActiveAcademicYearId, getMemberAttendanceSummary, logAudit } from "@/lib/domain";
import { newId, safeJsonParse } from "@/lib/utils";

export const GET = defineRoute(["admin", "manager", "member"], async ({ req }) => {
  const db = getDb();
  const reqCampaignId = req.nextUrl.searchParams.get("campaignId");

  const campaigns = db
    .prepare(
      `SELECT ec.*, ay.name AS year_name, d.code AS dept_code,
              (SELECT COUNT(*) FROM evaluations e WHERE e.campaign_id = ec.id) AS total_evals,
              (SELECT COUNT(*) FROM evaluations e WHERE e.campaign_id = ec.id AND e.status = 'approved') AS approved_evals
       FROM evaluation_campaigns ec
       JOIN academic_years ay ON ay.id = ec.academic_year_id
       LEFT JOIN departments d ON d.id = ec.department_id
       ORDER BY ec.created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const activeId = reqCampaignId || (campaigns[0]?.id as string | undefined) || "";
  const evals = activeId
    ? (db
        .prepare(
          `SELECT e.*, m.member_code, m.full_name, m.role_title,
                  d.code AS dept_code, d.color_hex AS dept_color,
                  u.name AS evaluator_name
           FROM evaluations e
           JOIN members m ON m.id = e.member_id
           JOIN departments d ON d.id = m.department_id
           LEFT JOIN users u ON u.id = e.evaluator_user_id
           WHERE e.campaign_id = ?
           ORDER BY d.sort_order, m.full_name`
        )
        .all(activeId) as Array<Record<string, unknown>>)
    : [];

  return ok({
    activeCampaignId: activeId,
    campaigns: campaigns.map((c) => ({
      ...c,
      criteria: safeJsonParse(c.criteria_json as string, DEFAULT_EVALUATION_CRITERIA),
    })),
    evaluations: evals.map((e) => ({
      ...e,
      scores: safeJsonParse<Record<string, number>>(e.scores_json as string, {}),
      liveAttendance: getMemberAttendanceSummary(e.member_id as string),
    })),
  });
});

const createCampaignSchema = z.object({
  title: z.string().trim().min(3).max(140),
  periodType: z.enum(EVAL_PERIOD_TYPES).default("semester"),
  departmentId: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
  description: z.string().trim().max(500).optional(),
  populateMembers: z.boolean().default(true),
});

export const POST = defineRoute(["admin", "manager"], async ({ req, user }) => {
  const body = await parseBody(req, createCampaignSchema);
  const db = getDb();
  const yearId = getActiveAcademicYearId();
  const id = newId("evc");

  db.prepare(
    `INSERT INTO evaluation_campaigns (id, title, period_type, academic_year_id, department_id, due_date, status, criteria_json, description, created_by)
     VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`
  ).run(id, body.title, body.periodType, yearId, body.departmentId || null, body.dueDate || null, JSON.stringify(DEFAULT_EVALUATION_CRITERIA), body.description ?? null, user.id);

  if (body.populateMembers) {
    const members = body.departmentId
      ? (db.prepare(`SELECT id FROM members WHERE is_archived = 0 AND status IN ('active','probation') AND department_id = ?`).all(body.departmentId) as { id: string }[])
      : (db.prepare(`SELECT id FROM members WHERE is_archived = 0 AND status IN ('active','probation')`).all() as { id: string }[]);
    const stmt = db.prepare(
      `INSERT OR IGNORE INTO evaluations (id, campaign_id, member_id, evaluator_user_id, attendance_rate_snapshot, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`
    );
    for (const m of members) {
      const att = getMemberAttendanceSummary(m.id);
      stmt.run(newId("evl"), id, m.id, user.id, att.rate);
    }
  }

  logAudit({ actor: user, action: "evaluation.campaign_created", entityType: "evaluation_campaign", entityId: id, summary: `Launched evaluation campaign "${body.title}".` });
  return created({ id });
});
