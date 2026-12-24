import { z } from "zod";
import { defineRoute, ok, parseBody } from "@/lib/api";
import { getDb } from "@/db/client";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { logAudit } from "@/lib/domain";
import { buildLiveAiSnapshot } from "@/lib/ai";
import { safeJsonParse } from "@/lib/utils";
import { REPORT_STATUSES } from "@/lib/constants";

export const GET = defineRoute<{ id: string }>(["admin", "manager", "member"], async ({ params }) => {
  const db = getDb();
  const r = db
    .prepare(
      `SELECT r.*, d.code AS dept_code, d.name AS dept_name, d.color_hex AS dept_color,
              u.name AS author_name, rv.name AS reviewer_name, ay.name AS year_name
       FROM reports r
       LEFT JOIN departments d ON d.id = r.department_id
       LEFT JOIN users u ON u.id = r.author_user_id
       LEFT JOIN users rv ON rv.id = r.reviewer_user_id
       JOIN academic_years ay ON ay.id = r.academic_year_id
       WHERE r.id = ?`
    )
    .get(params.id) as Record<string, unknown> | undefined;

  if (!r) throw new NotFoundError("Report not found.");

  return ok({
    ...r,
    blocks: safeJsonParse<unknown[]>(r.blocks_json as string, []),
    liveData: buildLiveAiSnapshot(),
  });
});

const patchSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  periodLabel: z.string().trim().max(80).nullable().optional(),
  status: z.enum(REPORT_STATUSES).optional(),
  blocks: z.array(z.record(z.string(), z.unknown())).optional(),
});

export const PATCH = defineRoute<{ id: string }>(["admin", "manager", "member"], async ({ req, user, params }) => {
  const body = await parseBody(req, patchSchema);
  const db = getDb();
  const prev = db.prepare(`SELECT id, title, version FROM reports WHERE id = ?`).get(params.id) as
    | { id: string; title: string; version: number }
    | undefined;
  if (!prev) throw new NotFoundError("Report not found.");

  if (body.status === "approved" && !["admin", "manager"].includes(user.role)) {
    throw new ForbiddenError("Only HR Administrators or HR Managers can approve reports.");
  }

  const sets: string[] = ["updated_at = datetime('now')", "version = version + 1"];
  const vals: (string | number | null)[] = [];
  if (body.title !== undefined) { sets.push("title = ?"); vals.push(body.title); }
  if (body.periodLabel !== undefined) { sets.push("period_label = ?"); vals.push(body.periodLabel); }
  if (body.status !== undefined) { sets.push("status = ?"); vals.push(body.status); }
  if (body.blocks !== undefined) { sets.push("blocks_json = ?"); vals.push(JSON.stringify(body.blocks)); }
  if (body.status === "approved") {
    sets.push("reviewer_user_id = ?", "approved_at = ?");
    vals.push(user.id, new Date().toISOString());
  }

  db.prepare(`UPDATE reports SET ${sets.join(", ")} WHERE id = ?`).run(...vals, params.id);
  logAudit({ actor: user, action: body.status ? `report.${body.status}` : "report.updated", entityType: "report", entityId: params.id, summary: `Updated report "${prev.title}"${body.status ? ` → ${body.status}` : ""}.` });
  return ok({ id: params.id, updated: true, version: prev.version + 1 });
});
