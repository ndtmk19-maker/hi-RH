import { z } from "zod";
import { defineRoute, ok, parseBody } from "@/lib/api";
import { getDb } from "@/db/client";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { DEFAULT_EVALUATION_CRITERIA, type EvaluationCriterion } from "@/lib/constants";
import { addMemberTimeline, getMemberAttendanceSummary, logAudit } from "@/lib/domain";
import { safeJsonParse } from "@/lib/utils";

const patchSchema = z.object({
  scores: z.record(z.string(), z.number().min(1).max(5)).optional(),
  justifiedContext: z.string().trim().max(500).optional().nullable(),
  strengths: z.string().trim().max(1000).optional().nullable(),
  improvements: z.string().trim().max(1000).optional().nullable(),
  recommendations: z.string().trim().max(1000).optional().nullable(),
  status: z.enum(["pending", "submitted", "approved"]).optional(),
});

export const PATCH = defineRoute<{ id: string }>(["admin", "manager", "member"], async ({ req, user, params }) => {
  const body = await parseBody(req, patchSchema);
  const db = getDb();
  const prev = db
    .prepare(
      `SELECT e.id, e.member_id, e.campaign_id, ec.title AS campaign_title, ec.criteria_json, m.full_name
       FROM evaluations e
       JOIN evaluation_campaigns ec ON ec.id = e.campaign_id
       JOIN members m ON m.id = e.member_id
       WHERE e.id = ?`
    )
    .get(params.id) as
    | { id: string; member_id: string; campaign_id: string; campaign_title: string; criteria_json: string; full_name: string }
    | undefined;
  if (!prev) throw new NotFoundError("Evaluation record not found.");

  if (body.status === "approved" && !["admin", "manager"].includes(user.role)) {
    throw new ForbiddenError("Only HR Administrators or HR Managers can approve evaluations.");
  }

  const criteria = safeJsonParse<EvaluationCriterion[]>(prev.criteria_json, DEFAULT_EVALUATION_CRITERIA);
  const att = getMemberAttendanceSummary(prev.member_id);

  let weightedScore: number | null | undefined = undefined;
  if (body.scores) {
    const totalW = criteria.reduce((s, c) => s + c.weight, 0) || 100;
    const raw = criteria.reduce(
      (s, c) => s + ((body.scores![c.key] ?? 0) / (c.maxScore || 5)) * c.weight,
      0
    );
    weightedScore = Math.round(((raw / totalW) * 100) * 10) / 10;
  }

  const sets: string[] = ["updated_at = datetime('now')", "attendance_rate_snapshot = ?", "evaluator_user_id = ?"];
  const vals: (string | number | null)[] = [att.rate, user.id];
  if (body.scores !== undefined) { sets.push("scores_json = ?"); vals.push(JSON.stringify(body.scores)); }
  if (weightedScore !== undefined) { sets.push("weighted_score = ?"); vals.push(weightedScore); }
  if (body.justifiedContext !== undefined) { sets.push("justified_context = ?"); vals.push(body.justifiedContext); }
  if (body.strengths !== undefined) { sets.push("strengths = ?"); vals.push(body.strengths); }
  if (body.improvements !== undefined) { sets.push("improvements = ?"); vals.push(body.improvements); }
  if (body.recommendations !== undefined) { sets.push("recommendations = ?"); vals.push(body.recommendations); }
  if (body.status !== undefined) { sets.push("status = ?"); vals.push(body.status); }
  if (body.status === "approved") {
    sets.push("reviewed_by = ?", "approved_at = ?");
    vals.push(user.id, new Date().toISOString());
  }

  db.prepare(`UPDATE evaluations SET ${sets.join(", ")} WHERE id = ?`).run(...vals, params.id);

  if (body.status === "approved") {
    addMemberTimeline({
      memberId: prev.member_id,
      eventType: "evaluation_approved",
      title: `Evaluation approved · ${prev.campaign_title}`,
      description: `Weighted score: ${weightedScore ?? "—"} / 100.`,
      actorUserId: user.id,
    });
  }

  logAudit({ actor: user, action: body.status === "approved" ? "evaluation.approved" : "evaluation.updated", entityType: "evaluation", entityId: params.id, summary: `${body.status === "approved" ? "Approved" : "Updated"} evaluation for ${prev.full_name}.` });
  return ok({ id: params.id, weightedScore, updated: true });
});
