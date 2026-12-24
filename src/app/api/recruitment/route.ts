import { defineRoute, ok } from "@/lib/api";
import { getDb } from "@/db/client";
import { safeJsonParse } from "@/lib/utils";

export const GET = defineRoute(["admin", "manager", "member"], async ({ req }) => {
  const db = getDb();
  const requestedCampaignId = req.nextUrl.searchParams.get("campaignId");

  const campaigns = db
    .prepare(
      `SELECT rc.*, ay.name AS year_name,
              (SELECT COUNT(*) FROM candidates c WHERE c.campaign_id = rc.id) AS candidate_count
       FROM recruitment_campaigns rc
       JOIN academic_years ay ON ay.id = rc.academic_year_id
       ORDER BY rc.created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const activeCampaignId =
    requestedCampaignId ||
    (campaigns.find((c) => c.status === "open")?.id as string | undefined) ||
    (campaigns[0]?.id as string | undefined) ||
    "";

  const candidates = activeCampaignId
    ? (db
        .prepare(
          `SELECT c.*, d1.code AS first_dept_code, d1.name AS first_dept_name, d1.color_hex AS first_dept_color,
                  d2.code AS second_dept_code, df.code AS final_dept_code,
                  (SELECT i.overall_score FROM interviews i WHERE i.candidate_id = c.id AND i.status = 'completed' ORDER BY i.updated_at DESC LIMIT 1) AS latest_score,
                  (SELECT i.recommendation FROM interviews i WHERE i.candidate_id = c.id AND i.status = 'completed' ORDER BY i.updated_at DESC LIMIT 1) AS latest_rec,
                  (SELECT i.scheduled_at FROM interviews i WHERE i.candidate_id = c.id AND i.status = 'scheduled' ORDER BY i.scheduled_at ASC LIMIT 1) AS next_interview_at
           FROM candidates c
           JOIN departments d1 ON d1.id = c.first_choice_dept_id
           LEFT JOIN departments d2 ON d2.id = c.second_choice_dept_id
           LEFT JOIN departments df ON df.id = c.final_decision_dept_id
           WHERE c.campaign_id = ?
           ORDER BY c.created_at DESC`
        )
        .all(activeCampaignId) as Array<Record<string, unknown>>)
    : [];

  const binomes = activeCampaignId
    ? db
        .prepare(
          `SELECT b.*, d.code AS partner_dept_code, d.name AS partner_dept_name, d.color_hex AS partner_dept_color,
                  (SELECT COUNT(*) FROM interviews i WHERE i.binome_id = b.id) AS interview_count
           FROM interview_binomes b
           JOIN departments d ON d.id = b.partner_dept_id
           WHERE b.campaign_id = ?
           ORDER BY b.code`
        )
        .all(activeCampaignId)
    : [];

  const interviews = activeCampaignId
    ? (db
        .prepare(
          `SELECT i.*, c.candidate_code, c.full_name AS candidate_name, c.stage AS candidate_stage,
                  d.code AS dept_code, d.color_hex AS dept_color,
                  b.code AS binome_code
           FROM interviews i
           JOIN candidates c ON c.id = i.candidate_id
           JOIN departments d ON d.id = c.first_choice_dept_id
           LEFT JOIN interview_binomes b ON b.id = i.binome_id
           WHERE i.campaign_id = ?
           ORDER BY COALESCE(i.scheduled_at, '9999-12-31') ASC`
        )
        .all(activeCampaignId) as Array<Record<string, unknown>>)
    : [];

  return ok({
    activeCampaignId,
    campaigns: campaigns.map((c) => ({
      ...c,
      testMode: Boolean(c.test_mode),
      targetDepartments: safeJsonParse<string[]>(c.target_departments_json as string, []),
    })),
    candidates: candidates.map((c) => ({
      id: c.id,
      candidateCode: c.candidate_code,
      campaignId: c.campaign_id,
      fullName: c.full_name,
      email: c.email,
      phone: c.phone,
      faculty: c.faculty,
      academicLevel: c.academic_level,
      firstChoiceDeptId: c.first_choice_dept_id,
      firstDeptCode: c.first_dept_code,
      firstDeptName: c.first_dept_name,
      firstDeptColor: c.first_dept_color,
      secondDeptCode: c.second_dept_code,
      finalDeptCode: c.final_dept_code,
      motivation: c.motivation,
      skills: safeJsonParse<string[]>(c.skills_json as string, []),
      availability: c.availability,
      stage: c.stage,
      riskScore: c.risk_score,
      screeningNotes: c.screening_notes,
      decisionNotes: c.decision_notes,
      convertedMemberId: c.converted_member_id,
      isDuplicate: Boolean(c.is_duplicate),
      latestScore: c.latest_score,
      latestRec: c.latest_rec,
      nextInterviewAt: c.next_interview_at,
      createdAt: c.created_at,
    })),
    binomes,
    interviews: interviews.map((i) => ({
      ...i,
      scores: safeJsonParse<Record<string, number>>(i.scores_json as string, {}),
    })),
  });
});
