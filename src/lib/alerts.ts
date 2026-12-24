import { getDb } from "@/db/client";
import { newId } from "@/lib/utils";
import type { AlertSeverity } from "@/lib/constants";
import type { Locale } from "@/lib/i18n";

export interface DerivedAlertItem {
  id: string;
  severity: AlertSeverity;
  kind: string;
  title: string;
  message: string;
  targetUrl: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  source: "live_check" | "stored";
  status: "open" | "snoozed" | "resolved";
}

/**
 * VIC-Recruitment-inspired live integrity & operational alert engine.
 * Supports crisp English ("en") and natural, easy-to-understand Arabic ("ar").
 */
export function computeOperationalAlerts(locale: Locale = "en"): DerivedAlertItem[] {
  const ar = locale === "ar";
  const db = getDb();
  const items: DerivedAlertItem[] = [];
  const todayIso = new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString();

  const stored = db
    .prepare(`SELECT id, kind, entity_type, entity_id, status, snoozed_until FROM alerts`)
    .all() as {
    id: string;
    kind: string;
    entity_type: string | null;
    entity_id: string | null;
    status: "open" | "snoozed" | "resolved";
    snoozed_until: string | null;
  }[];
  const stateMap = new Map<string, (typeof stored)[number]>();
  for (const s of stored) {
    stateMap.set(`${s.kind}:${s.entity_type ?? ""}:${s.entity_id ?? ""}`, s);
  }

  const pushCheck = (
    severity: AlertSeverity,
    kind: string,
    title: string,
    message: string,
    targetUrl: string,
    entityType: string,
    entityId: string
  ) => {
    const key = `${kind}:${entityType}:${entityId}`;
    const existing = stateMap.get(key);
    if (existing?.status === "resolved") return;
    if (existing?.status === "snoozed" && existing.snoozed_until && existing.snoozed_until > nowIso) {
      return;
    }
    items.push({
      id: existing?.id || `live:${kind}:${entityType}:${entityId}`,
      severity,
      kind,
      title,
      message,
      targetUrl,
      entityType,
      entityId,
      createdAt: todayIso,
      source: existing ? "stored" : "live_check",
      status: existing?.status === "snoozed" ? "snoozed" : "open",
    });
  };

  // 1. Duplicate recruitment applications
  const dupCandidates = db
    .prepare(
      `SELECT c.id, c.candidate_code, c.full_name, c.email, rc.title AS campaign_title
       FROM candidates c
       JOIN recruitment_campaigns rc ON rc.id = c.campaign_id
       WHERE c.is_duplicate = 1 AND c.stage NOT IN ('rejected')`
    )
    .all() as { id: string; candidate_code: string; full_name: string; email: string; campaign_title: string }[];
  for (const d of dupCandidates) {
    pushCheck(
      "high",
      "duplicate_application",
      ar ? `طلب مكرر · ${d.candidate_code}` : `Duplicate application · ${d.candidate_code}`,
      ar
        ? `طلب المترشح ${d.full_name} مكرر بنفس البريد الإلكتروني. يرجى مراجعته أو رفض المكرر.`
        : `${d.full_name} (${d.email}) matches an earlier submission in ${d.campaign_title}. Review and merge or reject.`,
      `/recruitment?tab=candidates&q=${encodeURIComponent(d.email)}`,
      "candidate",
      d.id
    );
  }

  // 2. Shortlisted candidates without a scheduled interview
  const unscheduled = db
    .prepare(
      `SELECT c.id, c.candidate_code, c.full_name
       FROM candidates c
       WHERE c.stage = 'shortlisted'
         AND NOT EXISTS (
           SELECT 1 FROM interviews i WHERE i.candidate_id = c.id AND i.status IN ('scheduled', 'completed')
         )`
    )
    .all() as { id: string; candidate_code: string; full_name: string }[];
  for (const c of unscheduled) {
    pushCheck(
      "medium",
      "unscheduled_interview",
      ar ? `مقابلة غير مبرمجة · ${c.candidate_code}` : `Interview not scheduled · ${c.candidate_code}`,
      ar
        ? `المترشح ${c.full_name} في القائمة المختصرة ولم يتم تحديد موعد مقابلته بعد.`
        : `${c.full_name} is shortlisted but does not have an interview slot yet.`,
      `/recruitment?tab=interviews&candidate=${c.id}`,
      "candidate",
      c.id
    );
  }

  // 3. Overdue tasks
  const overdueTasks = db
    .prepare(
      `SELECT id, title, due_date, priority FROM tasks
       WHERE status != 'done' AND due_date IS NOT NULL AND due_date < ?`
    )
    .all(todayIso) as { id: string; title: string; due_date: string; priority: string }[];
  for (const t of overdueTasks) {
    pushCheck(
      t.priority === "high" ? "high" : "medium",
      "overdue_task",
      ar ? "مهمة متأخرة" : "Overdue task",
      ar
        ? `المهمة «${t.title}» كان موعدها بتاريخ ${t.due_date}.`
        : `"${t.title}" was due on ${t.due_date}.`,
      `/planning?tab=tasks`,
      "task",
      t.id
    );
  }

  // 4. Reports waiting for review/approval
  const reviewReports = db
    .prepare(`SELECT id, title, period_label FROM reports WHERE status = 'review'`)
    .all() as { id: string; title: string; period_label: string | null }[];
  for (const r of reviewReports) {
    pushCheck(
      "medium",
      "report_awaiting_review",
      ar ? "تقرير بانتظار الموافقة" : "Report awaiting approval",
      ar
        ? `التقرير «${r.title}» جاهز للمراجعة والاعتماد.`
        : `"${r.title}"${r.period_label ? ` (${r.period_label})` : ""} is submitted for review.`,
      `/rapport/${r.id}`,
      "report",
      r.id
    );
  }

  // 5. Pending evaluations in active campaigns
  const pendingEvals = db
    .prepare(
      `SELECT ec.id, ec.title, ec.due_date, COUNT(e.id) AS pending_count
       FROM evaluation_campaigns ec
       JOIN evaluations e ON e.campaign_id = ec.id AND e.status = 'pending'
       WHERE ec.status = 'active'
       GROUP BY ec.id`
    )
    .all() as { id: string; title: string; due_date: string | null; pending_count: number }[];
  for (const p of pendingEvals) {
    const isUrgent = p.due_date !== null && p.due_date <= todayIso;
    pushCheck(
      isUrgent ? "high" : "info",
      "pending_evaluations",
      ar ? `تقييمات متبقية · ${p.pending_count}` : `Pending evaluations · ${p.pending_count}`,
      ar
        ? `حملة «${p.title}» ما زال فيها ${p.pending_count} تقييم لم يكتمل بعد.`
        : `${p.title} still has ${p.pending_count} unsubmitted member evaluation${p.pending_count === 1 ? "" : "s"}.`,
      `/evaluation?campaign=${p.id}`,
      "evaluation_campaign",
      p.id
    );
  }

  // 6. Active attendance sessions with zero recorded check-ins
  const emptySessions = db
    .prepare(
      `SELECT s.id, s.title, s.session_date
       FROM attendance_sessions s
       WHERE s.is_active = 1
         AND s.session_date <= ?
         AND NOT EXISTS (SELECT 1 FROM attendance_records r WHERE r.session_id = s.id)`
    )
    .all(todayIso) as { id: string; title: string; session_date: string }[];
  for (const s of emptySessions) {
    pushCheck(
      "medium",
      "missing_attendance",
      ar ? "سجل حضور فارغ" : "Missing attendance records",
      ar
        ? `جلسة «${s.title}» (${s.session_date}) لا تحتوي على أي تسجيل حضور بعد.`
        : `Session "${s.title}" (${s.session_date}) has no attendance entries yet.`,
      `/attendance/${s.id}`,
      "attendance_session",
      s.id
    );
  }

  // 7. Incomplete member records (missing email or phone)
  const incompleteMembers = db
    .prepare(
      `SELECT id, member_code, full_name FROM members
       WHERE is_archived = 0 AND (email IS NULL OR email = '' OR phone IS NULL OR phone = '')
       LIMIT 10`
    )
    .all() as { id: string; member_code: string; full_name: string }[];
  if (incompleteMembers.length > 0) {
    pushCheck(
      "info",
      "incomplete_member_records",
      ar ? `بيانات أعضاء ناقصة · ${incompleteMembers.length}` : `Incomplete member records · ${incompleteMembers.length}`,
      ar
        ? `يوجد ${incompleteMembers.length} عضو تنقصهم معلومة البريد الإلكتروني أو رقم الهاتف.`
        : `${incompleteMembers.length} active member${incompleteMembers.length === 1 ? " is" : "s are"} missing an email or phone number.`,
      `/members?filter=incomplete`,
      "members_batch",
      "incomplete"
    );
  }

  // 8. Candidates accepted but not yet converted to members
  const unconverted = db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM candidates WHERE stage = 'accepted' AND converted_member_id IS NULL`
    )
    .get() as { cnt: number };
  if (unconverted.cnt > 0) {
    pushCheck(
      "info",
      "ready_to_onboard",
      ar ? "مقبولون جاهزون للانضمام" : "Accepted candidates ready to onboard",
      ar
        ? `يوجد ${unconverted.cnt} مترشح مقبول جاهز لتحويله إلى عضو رسمي في النادي.`
        : `${unconverted.cnt} accepted candidate${unconverted.cnt === 1 ? " is" : "s are"} ready to convert into official club member records.`,
      `/recruitment?tab=results`,
      "candidates_batch",
      "accepted_unconverted"
    );
  }

  const rank: Record<AlertSeverity, number> = { high: 3, medium: 2, info: 1 };
  items.sort((a, b) => rank[b.severity] - rank[a.severity] || a.title.localeCompare(b.title));
  return items;
}

export function acknowledgeAlert(params: {
  kind: string;
  entityType: string;
  entityId: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  status: "snoozed" | "resolved";
  snoozeDays?: number;
  userId: string;
}) {
  const db = getDb();
  const existing = db
    .prepare(`SELECT id FROM alerts WHERE kind = ? AND entity_type = ? AND entity_id = ?`)
    .get(params.kind, params.entityType, params.entityId) as { id: string } | undefined;
  const snoozedUntil =
    params.status === "snoozed"
      ? new Date(Date.now() + (params.snoozeDays || 3) * 86400000).toISOString()
      : null;

  if (existing) {
    db.prepare(
      `UPDATE alerts SET status = ?, snoozed_until = ?, resolved_by = ?, resolved_at = ? WHERE id = ?`
    ).run(
      params.status,
      snoozedUntil,
      params.status === "resolved" ? params.userId : null,
      params.status === "resolved" ? new Date().toISOString() : null,
      existing.id
    );
    return existing.id;
  }

  const id = newId("alt");
  db.prepare(
    `INSERT INTO alerts (id, severity, kind, title, message, entity_type, entity_id, status, snoozed_until, resolved_by, resolved_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    params.severity,
    params.kind,
    params.title,
    params.message,
    params.entityType,
    params.entityId,
    params.status,
    snoozedUntil,
    params.status === "resolved" ? params.userId : null,
    params.status === "resolved" ? new Date().toISOString() : null
  );
  return id;
}
