import { defineRoute, ok } from "@/lib/api";
import { getDb } from "@/db/client";

export const GET = defineRoute(["admin", "manager", "member"], async ({ req }) => {
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  if (q.length < 2) return ok([]);
  const like = `%${q}%`;
  const db = getDb();

  const members = db
    .prepare(
      `SELECT m.id, m.member_code, m.full_name, d.code AS dept_code
       FROM members m
       JOIN departments d ON d.id = m.department_id
       WHERE m.full_name LIKE ? OR m.member_code LIKE ? OR COALESCE(m.email,'') LIKE ?
       LIMIT 5`
    )
    .all(like, like, like) as Array<{ id: string; member_code: string; full_name: string; dept_code: string }>;

  const candidates = db
    .prepare(
      `SELECT c.id, c.candidate_code, c.full_name, c.stage
       FROM candidates c
       WHERE c.full_name LIKE ? OR c.candidate_code LIKE ? OR c.email LIKE ?
       LIMIT 5`
    )
    .all(like, like, like) as Array<{ id: string; candidate_code: string; full_name: string; stage: string }>;

  const reports = db
    .prepare(
      `SELECT id, title, period_label, status FROM reports WHERE title LIKE ? OR COALESCE(period_label,'') LIKE ? LIMIT 4`
    )
    .all(like, like) as Array<{ id: string; title: string; period_label: string | null; status: string }>;

  return ok([
    ...members.map((m) => ({
      type: "Member",
      label: m.full_name,
      sub: `${m.member_code} · ${m.dept_code}`,
      href: `/members/${m.id}`,
    })),
    ...candidates.map((c) => ({
      type: "Candidate",
      label: c.full_name,
      sub: `${c.candidate_code} · ${c.stage.replaceAll("_", " ")}`,
      href: `/recruitment?tab=candidates&q=${encodeURIComponent(c.candidate_code)}`,
    })),
    ...reports.map((r) => ({
      type: "Report",
      label: r.title,
      sub: `${r.period_label || "Report"} · ${r.status}`,
      href: `/rapport/${r.id}`,
    })),
  ]);
});
