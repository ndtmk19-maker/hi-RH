import { z } from "zod";
import { created, defineRoute, ok, parseBody } from "@/lib/api";
import { getDb } from "@/db/client";
import { CANDIDATE_STAGES } from "@/lib/constants";
import { generateNextCandidateCode, logAudit } from "@/lib/domain";
import { newId } from "@/lib/utils";
import { NotFoundError } from "@/lib/errors";

const createSchema = z.object({
  campaignId: z.string().min(1),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().max(40).optional(),
  faculty: z.string().trim().max(120).optional(),
  academicLevel: z.string().trim().max(20).optional(),
  firstChoiceDeptId: z.string().min(1),
  secondChoiceDeptId: z.string().optional().nullable(),
  motivation: z.string().trim().max(1500).optional(),
  skills: z.array(z.string()).optional(),
  availability: z.string().trim().max(200).optional(),
});

export const POST = defineRoute(["admin", "manager", "member"], async ({ req, user }) => {
  const body = await parseBody(req, createSchema);
  const db = getDb();
  const dept = db.prepare(`SELECT code FROM departments WHERE id = ?`).get(body.firstChoiceDeptId) as { code: string } | undefined;
  if (!dept) throw new NotFoundError("First choice department not found.");

  const existing = db
    .prepare(`SELECT id FROM candidates WHERE campaign_id = ? AND lower(email) = lower(?) LIMIT 1`)
    .get(body.campaignId, body.email) as { id: string } | undefined;

  const id = newId("cnd");
  const code = generateNextCandidateCode(body.campaignId, dept.code);

  db.prepare(
    `INSERT INTO candidates (
      id, candidate_code, campaign_id, full_name, email, phone, faculty, academic_level,
      first_choice_dept_id, second_choice_dept_id, motivation, skills_json, availability,
      stage, is_duplicate, duplicate_of_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'received', ?, ?)`
  ).run(
    id, code, body.campaignId, body.fullName, body.email, body.phone ?? null,
    body.faculty ?? null, body.academicLevel ?? null, body.firstChoiceDeptId,
    body.secondChoiceDeptId || null, body.motivation ?? null, JSON.stringify(body.skills ?? []),
    body.availability ?? null, existing ? 1 : 0, existing?.id ?? null
  );

  logAudit({ actor: user, action: "candidate.added", entityType: "candidate", entityId: id, summary: `Added candidate ${body.fullName} (${code})${existing ? " [flagged duplicate]" : ""}.` });
  return created({ id, candidateCode: code, isDuplicate: Boolean(existing) });
});

const patchSchema = z.object({
  id: z.string().min(1),
  stage: z.enum(CANDIDATE_STAGES).optional(),
  screeningNotes: z.string().trim().max(1000).optional(),
  decisionNotes: z.string().trim().max(1000).optional(),
  finalDecisionDeptId: z.string().nullable().optional(),
  clearDuplicate: z.boolean().optional(),
});

export const PATCH = defineRoute(["admin", "manager", "member"], async ({ req, user }) => {
  const body = await parseBody(req, patchSchema);
  const db = getDb();
  const prev = db.prepare(`SELECT id, candidate_code, full_name FROM candidates WHERE id = ?`).get(body.id) as
    | { id: string; candidate_code: string; full_name: string }
    | undefined;
  if (!prev) throw new NotFoundError("Candidate not found.");

  // Only admin/manager may finalize accepted/rejected/waitlisted decisions
  const isFinalDecision = body.stage && ["accepted", "rejected", "waitlisted"].includes(body.stage);
  const sets: string[] = ["updated_at = datetime('now')"];
  const vals: (string | number | null)[] = [];
  if (body.stage) { sets.push("stage = ?"); vals.push(body.stage); }
  if (body.screeningNotes !== undefined) { sets.push("screening_notes = ?"); vals.push(body.screeningNotes); }
  if (body.decisionNotes !== undefined) { sets.push("decision_notes = ?"); vals.push(body.decisionNotes); }
  if (body.finalDecisionDeptId !== undefined) { sets.push("final_decision_dept_id = ?"); vals.push(body.finalDecisionDeptId); }
  if (body.clearDuplicate) { sets.push("is_duplicate = 0"); }
  if (isFinalDecision) {
    sets.push("decided_by = ?", "decided_at = ?");
    vals.push(user.id, new Date().toISOString());
  }

  db.prepare(`UPDATE candidates SET ${sets.join(", ")} WHERE id = ?`).run(...vals, body.id);
  logAudit({ actor: user, action: "candidate.updated", entityType: "candidate", entityId: body.id, summary: `Moved ${prev.candidate_code} (${prev.full_name})${body.stage ? ` to ${body.stage}` : ""}.` });
  return ok({ id: body.id, updated: true });
});
