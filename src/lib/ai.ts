import { getDb } from "@/db/client";
import { computeOperationalAlerts } from "@/lib/alerts";
import { getActiveAcademicYearId } from "@/lib/domain";

export interface AiContextSnapshot {
  academicYear: string;
  activeMembers: number;
  probationMembers: number;
  archivedMembers: number;
  departmentBreakdown: Array<{ code: string; name: string; count: number; target: number }>;
  recruitment: {
    openCampaigns: number;
    totalCandidates: number;
    byStage: Record<string, number>;
    pendingInterviews: number;
    duplicates: number;
  };
  attendance: {
    sessions: number;
    totalRecords: number;
    presentRate: number;
  };
  evaluations: {
    activeCampaigns: number;
    pending: number;
    submitted: number;
    approved: number;
  };
  reports: {
    draft: number;
    review: number;
    approved: number;
  };
  tasks: {
    todo: number;
    inProgress: number;
    overdue: number;
  };
  openAlerts: number;
  highAlerts: number;
}

export function buildLiveAiSnapshot(): AiContextSnapshot {
  const db = getDb();
  const yearId = getActiveAcademicYearId();
  const yearRow = db.prepare(`SELECT name FROM academic_years WHERE id = ?`).get(yearId) as { name: string } | undefined;

  const memCounts = db
    .prepare(
      `SELECT
        SUM(CASE WHEN is_archived = 0 AND status = 'active' THEN 1 ELSE 0 END) AS active_cnt,
        SUM(CASE WHEN is_archived = 0 AND status = 'probation' THEN 1 ELSE 0 END) AS prob_cnt,
        SUM(CASE WHEN is_archived = 1 OR status IN ('alumni','archived') THEN 1 ELSE 0 END) AS arch_cnt
       FROM members`
    )
    .get() as { active_cnt: number; prob_cnt: number; arch_cnt: number };

  const deptBreakdown = db
    .prepare(
      `SELECT d.code, d.name, d.target_headcount AS target,
              COUNT(m.id) AS count
       FROM departments d
       LEFT JOIN members m ON m.department_id = d.id AND m.is_archived = 0 AND m.status IN ('active','probation')
       GROUP BY d.id
       ORDER BY d.sort_order`
    )
    .all() as Array<{ code: string; name: string; count: number; target: number }>;

  const candRows = db
    .prepare(`SELECT stage, COUNT(*) AS cnt FROM candidates GROUP BY stage`)
    .all() as Array<{ stage: string; cnt: number }>;
  const byStage: Record<string, number> = {};
  let totalCandidates = 0;
  for (const r of candRows) {
    byStage[r.stage] = Number(r.cnt);
    totalCandidates += Number(r.cnt);
  }

  const openCampaigns = Number(
    (db.prepare(`SELECT COUNT(*) AS cnt FROM recruitment_campaigns WHERE status = 'open'`).get() as { cnt: number }).cnt
  );
  const pendingInterviews = Number(
    (db.prepare(`SELECT COUNT(*) AS cnt FROM interviews WHERE status = 'scheduled'`).get() as { cnt: number }).cnt
  );
  const duplicates = Number(
    (db.prepare(`SELECT COUNT(*) AS cnt FROM candidates WHERE is_duplicate = 1 AND stage != 'rejected'`).get() as { cnt: number }).cnt
  );

  const attRow = db
    .prepare(
      `SELECT
         (SELECT COUNT(*) FROM attendance_sessions) AS sessions,
         COUNT(*) AS total,
         SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) AS present_c,
         SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END) AS late_c,
         SUM(CASE WHEN status = 'justified' THEN 1 ELSE 0 END) AS just_c
       FROM attendance_records`
    )
    .get() as { sessions: number; total: number; present_c: number; late_c: number; just_c: number };
  const denom = Math.max(0, Number(attRow.total || 0) - Number(attRow.just_c || 0));
  const presentRate = denom > 0 ? Math.round(((Number(attRow.present_c || 0) + Number(attRow.late_c || 0) * 0.75) / denom) * 100) : 0;

  const evalRows = db
    .prepare(`SELECT status, COUNT(*) AS cnt FROM evaluations GROUP BY status`)
    .all() as Array<{ status: string; cnt: number }>;
  const evalMap = Object.fromEntries(evalRows.map((r) => [r.status, Number(r.cnt)]));
  const activeEvalCamps = Number(
    (db.prepare(`SELECT COUNT(*) AS cnt FROM evaluation_campaigns WHERE status = 'active'`).get() as { cnt: number }).cnt
  );

  const repRows = db
    .prepare(`SELECT status, COUNT(*) AS cnt FROM reports GROUP BY status`)
    .all() as Array<{ status: string; cnt: number }>;
  const repMap = Object.fromEntries(repRows.map((r) => [r.status, Number(r.cnt)]));

  const todayIso = new Date().toISOString().slice(0, 10);
  const taskCounts = db
    .prepare(
      `SELECT
         SUM(CASE WHEN status = 'todo' THEN 1 ELSE 0 END) AS todo_c,
         SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS ip_c,
         SUM(CASE WHEN status != 'done' AND due_date IS NOT NULL AND due_date < ? THEN 1 ELSE 0 END) AS over_c
       FROM tasks`
    )
    .get(todayIso) as { todo_c: number; ip_c: number; over_c: number };

  const alerts = computeOperationalAlerts();

  return {
    academicYear: yearRow?.name || "2026-2027",
    activeMembers: Number(memCounts.active_cnt || 0),
    probationMembers: Number(memCounts.prob_cnt || 0),
    archivedMembers: Number(memCounts.arch_cnt || 0),
    departmentBreakdown: deptBreakdown,
    recruitment: {
      openCampaigns,
      totalCandidates,
      byStage,
      pendingInterviews,
      duplicates,
    },
    attendance: {
      sessions: Number(attRow.sessions || 0),
      totalRecords: Number(attRow.total || 0),
      presentRate,
    },
    evaluations: {
      activeCampaigns: activeEvalCamps,
      pending: evalMap.pending ?? 0,
      submitted: evalMap.submitted ?? 0,
      approved: evalMap.approved ?? 0,
    },
    reports: {
      draft: repMap.draft ?? 0,
      review: repMap.review ?? 0,
      approved: repMap.approved ?? 0,
    },
    tasks: {
      todo: Number(taskCounts.todo_c || 0),
      inProgress: Number(taskCounts.ip_c || 0),
      overdue: Number(taskCounts.over_c || 0),
    },
    openAlerts: alerts.length,
    highAlerts: alerts.filter((a) => a.severity === "high").length,
  };
}

export function getAiConfig() {
  const provider = (process.env.AI_PROVIDER || "").trim().toLowerCase();
  const apiKey = (process.env.AI_API_KEY || "").trim();
  const model = (process.env.AI_MODEL || "").trim();
  const baseUrl = (process.env.AI_BASE_URL || "").trim();
  const externalEnabled =
    (provider === "gemini" && !!apiKey) ||
    (provider === "openai" && !!apiKey) ||
    provider === "ollama";
  return {
    provider: externalEnabled ? provider : "local-grounded",
    model: model || (provider === "gemini" ? "gemini-2.0-flash" : provider === "openai" ? "gpt-4o-mini" : "built-in"),
    baseUrl,
    apiKey,
    externalEnabled,
  };
}

/**
 * Deterministic, zero-hallucination local assistant grounded strictly in real HOI-HR SQLite records.
 * Used automatically whenever no external AI provider is configured or if an external call fails.
 */
function answerLocally(prompt: string, s: AiContextSnapshot): string {
  const q = prompt.toLowerCase();
  const isArabic = /[\u0600-\u06FF]/.test(prompt);

  if (isArabic) {
    const arDepts: Record<string, string> = {
      HR: "الموارد البشرية",
      IT: "تكنولوجيا المعلومات",
      ER: "العلاقات الخارجية",
      IA: "الأنشطة الداخلية",
      SEC: "الأمانة العامة",
      MKT: "التسويق",
    };
    for (const d of s.departmentBreakdown) {
      const arName = arDepts[d.code] || d.name;
      if (q.includes(arName) || q.includes(d.name.toLowerCase()) || new RegExp(`\\b${d.code.toLowerCase()}\\b`).test(q)) {
        const gap = d.target - d.count;
        return `قسم **${arName} (${d.code})** يضم حالياً **${d.count}** عضو نشط/تحت التجربة من أصل الهدف **${d.target}**${gap > 0 ? ` (متبقٍ ${gap} مكان متاح)` : " (مكتمل)"}.`;
      }
    }
    if (q.includes("مقابل") || q.includes("توظيف") || q.includes("مترشح") || q.includes("حملة")) {
      return [
        `### ملخص التوظيف (${s.academicYear})`,
        `- **الحملات المفتوحة:** ${s.recruitment.openCampaigns}`,
        `- **إجمالي المترشحين:** ${s.recruitment.totalCandidates}`,
        `- **المقابلات المبرمجة:** ${s.recruitment.pendingInterviews}`,
        `- **الطلبات المكررة:** ${s.recruitment.duplicates}`,
        `- **المقبولون:** ${s.recruitment.byStage.accepted ?? 0} · **المراجعة النهائية:** ${s.recruitment.byStage.final_review ?? 0} · **القائمة المختصرة:** ${s.recruitment.byStage.shortlisted ?? 0}`,
      ].join("\n");
    }
    if (q.includes("حضور") || q.includes("غياب") || q.includes("تقرير الحضور")) {
      return [
        `### ملخص الحضور (${s.academicYear})`,
        `- **عدد الجلسات:** ${s.attendance.sessions}`,
        `- **إجمالي التسجيلات:** ${s.attendance.totalRecords}`,
        `- **نسبة الحضور العادلة (بدون الغياب المبرر):** **${s.attendance.presentRate}%**`,
        ``,
        `يمكنك استخدام هذه الفقرة مباشرة داخل تقريرك في صفحة **التقارير**.`,
      ].join("\n");
    }
    if (q.includes("تقييم")) {
      return [
        `### تقدم التقييمات (${s.academicYear})`,
        `- **معتمدة:** ${s.evaluations.approved}`,
        `- **مُرسلة للمراجعة:** ${s.evaluations.submitted}`,
        `- **متبقية:** ${s.evaluations.pending}`,
      ].join("\n");
    }
    if (q.includes("أولوي") || q.includes("مهام") || q.includes("متأخر") || q.includes("تنبيه")) {
      return [
        `### أهم الأولويات اليوم (${s.academicYear})`,
        `- **التنبيهات المفتوحة:** ${s.openAlerts} (منها ${s.highAlerts} عاجلة)`,
        `- **المهام المتأخرة:** ${s.tasks.overdue} · قيد العمل: ${s.tasks.inProgress} · لم تبدأ: ${s.tasks.todo}`,
        `- **التقييمات المتبقية:** ${s.evaluations.pending}`,
        `- **التقارير بانتظار الموافقة:** ${s.reports.review}`,
      ].join("\n");
    }
    return [
      `### ملخص موارد House of Ideas (${s.academicYear})`,
      `- **الأعضاء:** ${s.activeMembers} نشط، ${s.probationMembers} تحت التجربة، ${s.archivedMembers} مؤرشف`,
      `- **التوظيف:** ${s.recruitment.totalCandidates} مترشح · ${s.recruitment.pendingInterviews} مقابلة قادمة`,
      `- **الحضور:** ${s.attendance.presentRate}% في ${s.attendance.sessions} جلسات`,
      `- **التقييمات:** ${s.evaluations.approved} معتمدة · ${s.evaluations.pending} متبقية`,
      `- **التنبيهات:** ${s.openAlerts} مفتوحة · ${s.tasks.overdue} مهام متأخرة`,
    ].join("\n");
  }

  // Department specific count query
  for (const d of s.departmentBreakdown) {
    if (q.includes(d.name.toLowerCase()) || new RegExp(`\\b${d.code.toLowerCase()}\\b`).test(q)) {
      const gap = d.target - d.count;
      return `**${d.name} (${d.code})** currently has **${d.count}** active/probation members (target: ${d.target}${gap > 0 ? `, ${gap} open spot${gap === 1 ? "" : "s"}` : ", at capacity"}).`;
    }
  }

  if (q.includes("interview") || q.includes("recruit") || q.includes("candidate") || q.includes("campaign")) {
    return [
      `### Recruitment Summary (${s.academicYear})`,
      `- **Open campaigns:** ${s.recruitment.openCampaigns}`,
      `- **Total candidates:** ${s.recruitment.totalCandidates}`,
      `- **Scheduled interviews pending:** ${s.recruitment.pendingInterviews}`,
      `- **Flagged duplicate applications:** ${s.recruitment.duplicates}`,
      `- **Accepted:** ${s.recruitment.byStage.accepted ?? 0} · **Final review:** ${s.recruitment.byStage.final_review ?? 0} · **Shortlisted:** ${s.recruitment.byStage.shortlisted ?? 0}`,
      ``,
      `Recommended next step: ${s.recruitment.duplicates > 0 ? `review the ${s.recruitment.duplicates} duplicate application(s) first, then` : ""} schedule interviews for shortlisted candidates.`,
    ].join("\n");
  }

  if (q.includes("attendance") || q.includes("qr") || q.includes("scan") || q.includes("present")) {
    return [
      `### Attendance Draft Summary (${s.academicYear})`,
      `- **Sessions tracked:** ${s.attendance.sessions}`,
      `- **Total check-in records:** ${s.attendance.totalRecords}`,
      `- **Fair participation rate (excl. justified absences):** **${s.attendance.presentRate}%**`,
      ``,
      `Draft paragraph for your report:`,
      `> Across ${s.attendance.sessions} recorded club sessions, House of Ideas maintained a ${s.attendance.presentRate}% participation rate (excluding justified academic/medical absences). Attendance records remain linked to member profiles and evaluation context.`,
    ].join("\n");
  }

  if (q.includes("evaluat") || q.includes("review") || q.includes("score")) {
    return [
      `### Evaluation Progress (${s.academicYear})`,
      `- **Active evaluation campaigns:** ${s.evaluations.activeCampaigns}`,
      `- **Pending:** ${s.evaluations.pending}`,
      `- **Submitted (awaiting approval):** ${s.evaluations.submitted}`,
      `- **Approved:** ${s.evaluations.approved}`,
      ``,
      `Note: Evaluation suggestions never become final decisions automatically. HR review is required before approving.`,
    ].join("\n");
  }

  if (q.includes("report") || q.includes("rapport") || q.includes("draft")) {
    const deptLines = s.departmentBreakdown.map((d) => `| ${d.name} (${d.code}) | ${d.count} | ${d.target} |`).join("\n");
    return [
      `### Monthly HR Report Outline (${s.academicYear})`,
      `- **Reports status:** ${s.reports.draft} draft · ${s.reports.review} awaiting review · ${s.reports.approved} approved`,
      `- **Headcount:** ${s.activeMembers} active, ${s.probationMembers} probation, ${s.archivedMembers} archived/alumni`,
      `- **Attendance rate:** ${s.attendance.presentRate}% across ${s.attendance.sessions} sessions`,
      `- **Recruitment:** ${s.recruitment.totalCandidates} candidates (${s.recruitment.byStage.accepted ?? 0} accepted)`,
      ``,
      `| Department | Active | Target |`,
      `| --- | --- | --- |`,
      deptLines,
      ``,
      `You can copy this directly into **Rapport → New report** or insert live data blocks.`,
    ].join("\n");
  }

  if (q.includes("task") || q.includes("alert") || q.includes("todo") || q.includes("priorit") || q.includes("plan")) {
    return [
      `### Action Priorities Today (${s.academicYear})`,
      `- **Open alerts:** ${s.openAlerts} (${s.highAlerts} high severity)`,
      `- **Tasks:** ${s.tasks.todo} to do · ${s.tasks.inProgress} in progress · **${s.tasks.overdue} overdue**`,
      `- **Pending evaluations:** ${s.evaluations.pending}`,
      `- **Reports waiting for review:** ${s.reports.review}`,
      `- **Scheduled interviews:** ${s.recruitment.pendingInterviews}`,
    ].join("\n");
  }

  return [
    `### House of Ideas HR Snapshot (${s.academicYear})`,
    `- **Members:** ${s.activeMembers} active, ${s.probationMembers} on probation, ${s.archivedMembers} alumni/archived`,
    `- **Departments:** ${s.departmentBreakdown.map((d) => `${d.code}: ${d.count}`).join(" · ")}`,
    `- **Recruitment:** ${s.recruitment.totalCandidates} candidates · ${s.recruitment.pendingInterviews} upcoming interviews · ${s.recruitment.duplicates} duplicate(s)`,
    `- **Attendance:** ${s.attendance.presentRate}% rate across ${s.attendance.sessions} sessions`,
    `- **Evaluations:** ${s.evaluations.approved} approved · ${s.evaluations.submitted} submitted · ${s.evaluations.pending} pending`,
    `- **Alerts & tasks:** ${s.openAlerts} open alerts · ${s.tasks.overdue} overdue tasks`,
    ``,
    `Try asking about a specific department (e.g., *"How many members are in Marketing?"*), *"Summarize recruitment"*, *"Draft an attendance report"*, or *"Which evaluations are pending?"*`,
  ].join("\n");
}

export async function runAiAssistant(prompt: string): Promise<{
  answer: string;
  provider: string;
  model: string;
  fallbackUsed: boolean;
}> {
  const snapshot = buildLiveAiSnapshot();
  const cfg = getAiConfig();

  // Privacy guard: only aggregate counts & department totals are sent to external providers — NEVER personal member PII.
  const systemPrompt = [
    "You are the internal HR assistant for House of Ideas (University of Algiers 3), a student club.",
    "Answer concisely using ONLY the live aggregate data JSON below. Do not invent names or numbers.",
    "Keep final HR decisions under human control. Respond in clean Markdown.",
    `LIVE_SNAPSHOT_JSON: ${JSON.stringify(snapshot)}`,
  ].join("\n");

  if (cfg.externalEnabled) {
    try {
      if (cfg.provider === "gemini") {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.2, maxOutputTokens: 700 },
            }),
            signal: AbortSignal.timeout(12000),
          }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return { answer: text, provider: "gemini", model: cfg.model, fallbackUsed: false };
        }
      } else if (cfg.provider === "openai" || cfg.provider === "ollama") {
        const url = cfg.baseUrl
          ? `${cfg.baseUrl.replace(/\/$/, "")}/chat/completions`
          : cfg.provider === "ollama"
            ? "http://localhost:11434/v1/chat/completions"
            : "https://api.openai.com/v1/chat/completions";
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;
        const res = await fetch(url, {
          method: "POST",
          headers,
          body: JSON.stringify({
            model: cfg.model,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: prompt },
            ],
            temperature: 0.2,
          }),
          signal: AbortSignal.timeout(12000),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const text = data.choices?.[0]?.message?.content;
          if (text) return { answer: text, provider: cfg.provider, model: cfg.model, fallbackUsed: false };
        }
      }
    } catch {
      // Graceful fallback to local grounded mode on any provider failure or timeout
    }
  }

  return {
    answer: answerLocally(prompt, snapshot),
    provider: "local-grounded",
    model: "HOI Live Data Engine",
    fallbackUsed: cfg.externalEnabled,
  };
}
