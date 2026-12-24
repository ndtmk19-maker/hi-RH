import { getDb } from "@/db/client";
import { newId } from "@/lib/utils";
import type { AuthUser } from "@/lib/auth";

export function logAudit(params: {
  actor: Pick<AuthUser, "id" | "name"> | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  details?: Record<string, unknown>;
}) {
  try {
    const db = getDb();
    db.prepare(
      `INSERT INTO audit_logs (id, actor_user_id, actor_name, action, entity_type, entity_id, summary, details_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      newId("aud"),
      params.actor?.id ?? null,
      params.actor?.name ?? "System",
      params.action,
      params.entityType,
      params.entityId ?? null,
      params.summary,
      JSON.stringify(params.details ?? {})
    );
  } catch (err) {
    console.error("[AUDIT LOG ERROR]", err);
  }
}

export function addMemberTimeline(params: {
  memberId: string;
  eventType: string;
  title: string;
  description?: string | null;
  actorUserId?: string | null;
  meta?: Record<string, unknown>;
}) {
  const db = getDb();
  db.prepare(
    `INSERT INTO member_timeline (id, member_id, event_type, title, description, actor_user_id, meta_json)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    newId("mtl"),
    params.memberId,
    params.eventType,
    params.title,
    params.description ?? null,
    params.actorUserId ?? null,
    JSON.stringify(params.meta ?? {})
  );
}

export function getActiveAcademicYearId(): string {
  const db = getDb();
  const active = db
    .prepare(`SELECT id FROM academic_years WHERE is_active = 1 ORDER BY starts_at DESC LIMIT 1`)
    .get() as { id: string } | undefined;
  if (active) return active.id;
  const fallback = db.prepare(`SELECT id FROM academic_years ORDER BY starts_at DESC LIMIT 1`).get() as
    | { id: string }
    | undefined;
  if (!fallback) {
    throw new Error("No academic year configured in database.");
  }
  return fallback.id;
}

export function getMemberAttendanceSummary(memberId: string) {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) AS present_count,
         SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END) AS late_count,
         SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) AS absent_count,
         SUM(CASE WHEN status = 'justified' THEN 1 ELSE 0 END) AS justified_count
       FROM attendance_records
       WHERE member_id = ?`
    )
    .get(memberId) as {
    total: number;
    present_count: number;
    late_count: number;
    absent_count: number;
    justified_count: number;
  };
  const total = Number(row.total || 0);
  const present = Number(row.present_count || 0);
  const late = Number(row.late_count || 0);
  const absent = Number(row.absent_count || 0);
  const justified = Number(row.justified_count || 0);
  // Fair university-club rate: justified absences are excluded from penalty denominator
  const countedTotal = Math.max(0, total - justified);
  const rate = countedTotal > 0 ? Math.round(((present + late * 0.75) / countedTotal) * 100) : null;
  return { total, present, late, absent, justified, countedTotal, rate };
}

export function generateNextMemberCode(yearLabel?: string): string {
  const db = getDb();
  const yr = (yearLabel || "2026").slice(0, 4);
  const prefix = `HOI-${yr}-`;
  const row = db
    .prepare(`SELECT member_code FROM members WHERE member_code LIKE ? ORDER BY member_code DESC LIMIT 1`)
    .get(`${prefix}%`) as { member_code: string } | undefined;
  let seq = 1;
  if (row?.member_code) {
    const num = Number(row.member_code.split("-").pop());
    if (Number.isFinite(num)) seq = num + 1;
  }
  return `${prefix}${String(seq).padStart(3, "0")}`;
}

export function generateNextCandidateCode(campaignId: string, deptCode: string): string {
  const db = getDb();
  const prefix = `${deptCode.toUpperCase()}.`;
  const rows = db
    .prepare(`SELECT candidate_code FROM candidates WHERE campaign_id = ? AND candidate_code LIKE ?`)
    .all(campaignId, `${prefix}%`) as { candidate_code: string }[];
  let maxSeq = 0;
  for (const r of rows) {
    const n = Number(r.candidate_code.split(".").pop());
    if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
  }
  return `${prefix}${String(maxSeq + 1).padStart(2, "0")}`;
}
