import { defineRoute, ok } from "@/lib/api";
import { getDb, withTransaction } from "@/db/client";
import { BadRequestError, ConflictError, NotFoundError } from "@/lib/errors";
import {
  addMemberTimeline,
  generateNextMemberCode,
  getActiveAcademicYearId,
  logAudit,
} from "@/lib/domain";
import { generateQrToken, newId } from "@/lib/utils";

/**
 * Converts an accepted candidate into an official HOI member record without re-entering data.
 * Preserves full recruitment history on the member's timeline.
 */
export const POST = defineRoute<{ id: string }>(["admin", "manager"], async ({ user, params }) => {
  const result = withTransaction((db) => {
    const c = db.prepare(`SELECT * FROM candidates WHERE id = ?`).get(params.id) as Record<string, string | null> | undefined;
    if (!c) throw new NotFoundError("Candidate not found.");
    if (c.stage !== "accepted") throw new BadRequestError("Only accepted candidates can be onboarded into members.");
    if (c.converted_member_id) throw new ConflictError("This candidate has already been onboarded.");

    const existingEmail = c.email
      ? db.prepare(`SELECT id FROM members WHERE lower(email) = lower(?) AND is_archived = 0`).get(c.email)
      : null;
    if (existingEmail) throw new ConflictError("An active member with this email already exists.");

    const yearId = getActiveAcademicYearId();
    const yearRow = db.prepare(`SELECT name FROM academic_years WHERE id = ?`).get(yearId) as { name: string };
    const memberId = newId("mem");
    const memberCode = generateNextMemberCode(yearRow.name);
    const qrToken = generateQrToken();
    const deptId = c.final_decision_dept_id || c.first_choice_dept_id!;

    db.prepare(
      `INSERT INTO members (
        id, member_code, qr_token, full_name, email, phone, faculty, specialty, academic_level,
        department_id, subdivision_id, role_title, status, joined_at, skills_json, availability,
        academic_year_id, source_candidate_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Member', 'probation', ?, ?, ?, ?, ?)`
    ).run(
      memberId, memberCode, qrToken, c.full_name, c.email, c.phone, c.faculty, c.specialty,
      c.academic_level, deptId, c.final_decision_sub_id || null, new Date().toISOString().slice(0, 10),
      c.skills_json || "[]", c.availability, yearId, params.id
    );

    db.prepare(`UPDATE candidates SET converted_member_id = ?, updated_at = datetime('now') WHERE id = ?`).run(
      memberId,
      params.id
    );

    return { memberId, memberCode, candidateName: c.full_name, candidateCode: c.candidate_code };
  });

  addMemberTimeline({
    memberId: result.memberId,
    eventType: "onboarded",
    title: `Onboarded from recruitment (${result.candidateCode})`,
    description: `Converted from accepted candidate into official probation member ${result.memberCode}.`,
    actorUserId: user.id,
  });

  logAudit({
    actor: user,
    action: "candidate.onboarded",
    entityType: "member",
    entityId: result.memberId,
    summary: `Onboarded ${result.candidateName} (${result.candidateCode}) as ${result.memberCode}.`,
  });

  return ok(result, 201);
});
