import { z } from "zod";
import { created, definePublicRoute, ok, parseBody, assertRateLimit, getClientIp } from "@/lib/api";
import { getDb } from "@/db/client";
import { runSeed } from "@/db/seed";
import { NotFoundError, BadRequestError } from "@/lib/errors";
import { generateNextCandidateCode } from "@/lib/domain";
import { newId } from "@/lib/utils";

/**
 * PUBLIC recruitment application endpoint.
 * Applicants NEVER gain access to the internal HR workspace or other candidates' data.
 */
export const GET = definePublicRoute<{ slug: string }>(async ({ params }) => {
  runSeed();
  const db = getDb();
  const camp = db
    .prepare(
      `SELECT id, slug, title, description, opens_at, closes_at, status
       FROM recruitment_campaigns WHERE slug = ?`
    )
    .get(params.slug) as { id: string; slug: string; title: string; description: string | null; opens_at: string | null; closes_at: string | null; status: string } | undefined;

  if (!camp) throw new NotFoundError("Recruitment campaign not found.");

  const departments = db
    .prepare(`SELECT id, code, name, color_hex, description FROM departments WHERE is_active = 1 ORDER BY sort_order`)
    .all();

  return ok({ campaign: camp, departments });
});

const applySchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name.").max(120),
  email: z.string().trim().email("Please enter a valid email address."),
  phone: z.string().trim().min(8, "Please enter a valid phone number.").max(40),
  faculty: z.string().trim().min(2, "Please specify your faculty or major.").max(120),
  academicLevel: z.string().trim().min(1, "Select your academic level.").max(20),
  firstChoiceDeptId: z.string().min(1, "Choose your preferred department."),
  secondChoiceDeptId: z.string().optional().nullable(),
  motivation: z.string().trim().min(20, "Tell us a little more about your motivation (at least 20 characters).").max(2000),
  skills: z.string().trim().max(300).optional(),
  availability: z.string().trim().max(200).optional(),
});

export const POST = definePublicRoute<{ slug: string }>(async ({ req, params }) => {
  assertRateLimit(`apply:${getClientIp(req)}`, 10, 60_000);
  const body = await parseBody(req, applySchema);
  const db = getDb();
  const camp = db
    .prepare(`SELECT id, status FROM recruitment_campaigns WHERE slug = ?`)
    .get(params.slug) as { id: string; status: string } | undefined;

  if (!camp) throw new NotFoundError("Recruitment campaign not found.");
  if (camp.status !== "open") throw new BadRequestError("This recruitment campaign is not currently accepting applications.");

  const dept = db.prepare(`SELECT code FROM departments WHERE id = ?`).get(body.firstChoiceDeptId) as { code: string } | undefined;
  if (!dept) throw new BadRequestError("Selected department is invalid.");

  // Automatic duplicate detection without blocking submission or leaking existing candidate info
  const existing = db
    .prepare(`SELECT id FROM candidates WHERE campaign_id = ? AND lower(email) = lower(?) LIMIT 1`)
    .get(camp.id, body.email) as { id: string } | undefined;

  const id = newId("cnd");
  const code = generateNextCandidateCode(camp.id, dept.code);
  const skillsArr = (body.skills || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12);

  db.prepare(
    `INSERT INTO candidates (
      id, candidate_code, campaign_id, full_name, email, phone, faculty, academic_level,
      first_choice_dept_id, second_choice_dept_id, motivation, skills_json, availability,
      stage, is_duplicate, duplicate_of_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'received', ?, ?)`
  ).run(
    id, code, camp.id, body.fullName, body.email, body.phone, body.faculty,
    body.academicLevel, body.firstChoiceDeptId, body.secondChoiceDeptId || null,
    body.motivation, JSON.stringify(skillsArr), body.availability ?? null,
    existing ? 1 : 0, existing?.id ?? null
  );

  // Return minimal confirmation only (never internal IDs or duplicate flags)
  return created({ referenceCode: code, received: true });
});
