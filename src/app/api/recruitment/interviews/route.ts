import { z } from "zod";
import { created, defineRoute, ok, parseBody } from "@/lib/api";
import { getDb } from "@/db/client";
import { newId } from "@/lib/utils";
import { logAudit } from "@/lib/domain";
import { NotFoundError } from "@/lib/errors";

const createSchema = z.object({
  campaignId: z.string().min(1),
  candidateId: z.string().min(1),
  binomeId: z.string().optional().nullable(),
  interviewerPrimaryName: z.string().trim().min(2).max(100),
  interviewerSecondaryName: z.string().trim().max(100).optional(),
  scheduledAt: z.string().min(4),
  durationMinutes: z.number().int().min(10).max(180).default(30),
  locationOrLink: z.string().trim().max(200).optional(),
});

export const POST = defineRoute(["admin", "manager", "member"], async ({ req, user }) => {
  const body = await parseBody(req, createSchema);
  const db = getDb();
  const id = newId("int");
  db.prepare(
    `INSERT INTO interviews (id, campaign_id, candidate_id, binome_id, interviewer_primary_name, interviewer_secondary_name, scheduled_at, duration_minutes, location_or_link, status, recorded_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?)`
  ).run(
    id, body.campaignId, body.candidateId, body.binomeId || null,
    body.interviewerPrimaryName, body.interviewerSecondaryName ?? null,
    body.scheduledAt, body.durationMinutes, body.locationOrLink ?? null, user.id
  );
  // Automatically advance candidate stage if still earlier than interview_scheduled
  db.prepare(
    `UPDATE candidates SET stage = 'interview_scheduled', updated_at = datetime('now')
     WHERE id = ? AND stage IN ('received','screening','shortlisted')`
  ).run(body.candidateId);

  logAudit({ actor: user, action: "interview.scheduled", entityType: "interview", entityId: id, summary: `Scheduled interview for candidate ${body.candidateId}.` });
  return created({ id });
});

const patchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["scheduled", "completed", "cancelled", "no_show"]).optional(),
  scores: z.record(z.string(), z.number().min(1).max(5)).optional(),
  recommendation: z.enum(["strong_yes", "yes", "maybe", "no"]).optional().nullable(),
  notes: z.string().trim().max(1500).optional(),
  scheduledAt: z.string().optional(),
});

export const PATCH = defineRoute(["admin", "manager", "member"], async ({ req, user }) => {
  const body = await parseBody(req, patchSchema);
  const db = getDb();
  const prev = db.prepare(`SELECT id, candidate_id FROM interviews WHERE id = ?`).get(body.id) as
    | { id: string; candidate_id: string }
    | undefined;
  if (!prev) throw new NotFoundError("Interview not found.");

  const sets: string[] = ["updated_at = datetime('now')", "recorded_by = ?"];
  const vals: (string | number | null)[] = [user.id];
  if (body.status) { sets.push("status = ?"); vals.push(body.status); }
  if (body.scheduledAt) { sets.push("scheduled_at = ?"); vals.push(body.scheduledAt); }
  if (body.recommendation !== undefined) { sets.push("recommendation = ?"); vals.push(body.recommendation); }
  if (body.notes !== undefined) { sets.push("notes = ?"); vals.push(body.notes); }
  if (body.scores) {
    const scoreVals = Object.values(body.scores);
    const avg = scoreVals.length ? Math.round((scoreVals.reduce((a, b) => a + b, 0) / scoreVals.length) * 10) / 10 : null;
    sets.push("scores_json = ?", "overall_score = ?");
    vals.push(JSON.stringify(body.scores), avg);
  }

  db.prepare(`UPDATE interviews SET ${sets.join(", ")} WHERE id = ?`).run(...vals, body.id);

  if (body.status === "completed") {
    db.prepare(
      `UPDATE candidates SET stage = 'interview_completed', updated_at = datetime('now')
       WHERE id = ? AND stage IN ('received','screening','shortlisted','interview_scheduled')`
    ).run(prev.candidate_id);
  }

  logAudit({ actor: user, action: "interview.updated", entityType: "interview", entityId: body.id, summary: `Updated interview evaluation (${body.status || "notes"}).` });
  return ok({ id: body.id, updated: true });
});
