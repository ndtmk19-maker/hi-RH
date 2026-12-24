import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  ChevronRight,
  CircleCheck,
  FileText,
  QrCode,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { getDb } from "@/db/client";
import { computeOperationalAlerts } from "@/lib/alerts";
import { buildLiveAiSnapshot } from "@/lib/ai";
import { CANDIDATE_STAGE_META, type CandidateStage } from "@/lib/constants";
import { DICT } from "@/lib/i18n";
import { ACTIVITY_TYPE_LABELS, labelAudit } from "@/lib/i18n-labels";
import { getServerLocale } from "@/lib/i18n-server";
import { PageHeader } from "@/components/brand";
import { Badge, Button, Card, CardBody, CardHeader, DeptChip } from "@/components/ui";
import { cn, formatDateTime, formatShortDate, pct } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const locale = await getServerLocale();
  const t = DICT[locale];
  const db = getDb();
  const snap = buildLiveAiSnapshot();
  const alerts = computeOperationalAlerts(locale);

  const upcomingInterviews = db
    .prepare(
      `SELECT i.id, i.scheduled_at, i.location_or_link, c.candidate_code, c.full_name,
              d.code AS dept_code, d.color_hex AS dept_color, b.code AS binome_code
       FROM interviews i
       JOIN candidates c ON c.id = i.candidate_id
       JOIN departments d ON d.id = c.first_choice_dept_id
       LEFT JOIN interview_binomes b ON b.id = i.binome_id
       WHERE i.status = 'scheduled'
       ORDER BY i.scheduled_at ASC
       LIMIT 5`
    )
    .all() as Array<{
    id: string;
    scheduled_at: string;
    location_or_link: string | null;
    candidate_code: string;
    full_name: string;
    dept_code: string;
    dept_color: string;
    binome_code: string | null;
  }>;

  const upcomingActivities = db
    .prepare(
      `SELECT a.id, a.title, a.type, a.starts_at, a.location,
              (SELECT s.id FROM attendance_sessions s WHERE s.activity_id = a.id LIMIT 1) AS session_id
       FROM activities a
       WHERE a.status IN ('planned','ongoing')
       ORDER BY a.starts_at ASC
       LIMIT 4`
    )
    .all() as Array<{
    id: string;
    title: string;
    type: string;
    starts_at: string;
    location: string | null;
    session_id: string | null;
  }>;

  const recentAudit = db
    .prepare(
      `SELECT id, actor_name, action, summary, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 6`
    )
    .all() as Array<{ id: string; actor_name: string; action: string; summary: string; created_at: string }>;

  const depts = db
    .prepare(
      `SELECT d.id, d.code, d.name, d.color_hex, d.target_headcount,
              COUNT(CASE WHEN m.id IS NOT NULL AND m.is_archived = 0 AND m.status IN ('active','probation') THEN 1 END) AS member_count
       FROM departments d
       LEFT JOIN members m ON m.department_id = d.id
       GROUP BY d.id
       ORDER BY d.sort_order`
    )
    .all() as Array<{
    id: string;
    code: string;
    name: string;
    color_hex: string;
    target_headcount: number;
    member_count: number;
  }>;

  const barColor: Record<string, string> = {
    high: "bg-danger",
    medium: "bg-warning",
    info: "bg-primary",
  };
  const countColor: Record<string, string> = {
    high: "text-danger",
    medium: "text-warning",
    info: "text-heading",
  };

  const stageOrder: CandidateStage[] = [
    "received",
    "screening",
    "shortlisted",
    "interview_scheduled",
    "interview_completed",
    "final_review",
    "accepted",
    "waitlisted",
    "rejected",
  ];
  const totalCandidates = snap.recruitment.totalCandidates;
  const topAlerts = alerts.slice(0, 6);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.overview.title}
        description={t.overview.subtitleSuffix(
          snap.activeMembers + snap.probationMembers,
          depts.length,
          snap.academicYear
        )}
        watermark={locale === "ar" ? undefined : "Overview"}
      />

      {/* Row 1 */}
      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title={t.overview.todoTitle}
            description={topAlerts.length ? t.overview.todoDescActive : t.overview.todoDescEmpty}
            action={
              alerts.length > 0 ? (
                <Link
                  href="/alerts"
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-primary hover:bg-accent"
                >
                  {t.overview.openInbox} <ArrowRight className="size-3.5 rtl:rotate-180" />
                </Link>
              ) : undefined
            }
          />
          <CardBody>
            {topAlerts.length === 0 ? (
              <div className="flex min-h-40 items-center gap-4 py-3">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
                  <CircleCheck className="size-6" />
                </span>
                <div>
                  <p className="font-display text-lg font-extrabold text-heading">{t.allClear}</p>
                  <p className="text-sm text-muted-foreground">{t.overview.allClearDesc}</p>
                </div>
              </div>
            ) : (
              <ul className="-mx-2 divide-y divide-border">
                {topAlerts.map((a) => (
                  <li key={a.id}>
                    <Link
                      href={a.targetUrl}
                      className="group flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-accent/60"
                    >
                      <span
                        className={cn("h-8 w-1 shrink-0 rounded-full", barColor[a.severity])}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-foreground">{a.title}</p>
                        <p className="truncate text-xs text-muted-foreground" dir={locale === "ar" ? "rtl" : "ltr"}>{a.message}</p>
                      </div>
                      <Badge
                        variant={a.severity === "high" ? "danger" : a.severity === "medium" ? "warning" : "info"}
                        className={cn("shrink-0", countColor[a.severity])}
                      >
                        {t.alerts.severityLabels[a.severity]}
                      </Badge>
                      <ChevronRight className={cn("size-4 shrink-0 text-muted-foreground transition-transform", locale === "ar" ? "rotate-180 group-hover:-translate-x-0.5" : "group-hover:translate-x-0.5")} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title={t.overview.quickOpsTitle} description={t.overview.quickOpsDesc} />
          <CardBody className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Link href="/attendance">
                <Button variant="primary" className="w-full justify-start">
                  <QrCode className="size-4" /> {t.overview.scanQr}
                </Button>
              </Link>
              <Link href="/members?new=1">
                <Button variant="outline" className="w-full justify-start">
                  <Users className="size-4" /> {t.overview.addMember}
                </Button>
              </Link>
              <Link href="/recruitment">
                <Button variant="outline" className="w-full justify-start">
                  <UserPlus className="size-4" /> {t.overview.recruitmentBtn}
                </Button>
              </Link>
              <Link href="/rapport">
                <Button variant="outline" className="w-full justify-start">
                  <FileText className="size-4" /> {t.overview.newReport}
                </Button>
              </Link>
            </div>

            <div className="divide-y divide-border rounded-[14px] border border-border bg-background/60 px-3.5">
              <div className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-muted-foreground">{t.overview.attendanceRate}</span>
                <span className="num font-bold text-heading" dir="ltr">{snap.attendance.presentRate}%</span>
              </div>
              <div className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-muted-foreground">{t.overview.pendingEvaluations}</span>
                <span className="num font-bold text-foreground">{snap.evaluations.pending}</span>
              </div>
              <div className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-muted-foreground">{t.overview.reportsInReview}</span>
                <span className="num font-bold text-foreground">{snap.reports.review}</span>
              </div>
              <div className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-muted-foreground">{t.overview.upcomingInterviews}</span>
                <span className="num font-bold text-foreground">{snap.recruitment.pendingInterviews}</span>
              </div>
            </div>

            <Link
              href="/ai"
              className="flex items-center gap-2.5 rounded-[14px] border border-primary/25 bg-accent/60 px-3.5 py-2.5 text-xs font-semibold text-heading transition-colors hover:bg-accent"
            >
              <Sparkles className="size-4 shrink-0 text-primary" />
              <span className="flex-1">{t.overview.aiBanner}</span>
              <ArrowRight className="size-3.5 shrink-0 rtl:rotate-180" />
            </Link>
          </CardBody>
        </Card>
      </div>

      {/* Row 2 — Pipeline Strip */}
      <Card>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 p-5">
          <p className="flex items-baseline gap-2">
            <span className="num font-display text-3xl font-extrabold leading-none text-heading">
              {totalCandidates}
            </span>
            <span className="text-sm font-medium text-muted-foreground">{t.overview.candidates}</span>
          </p>

          <div
            className="flex h-3 min-w-40 flex-1 gap-0.5 overflow-hidden rounded-full bg-secondary"
            role="img"
            aria-label="Recruitment pipeline breakdown"
          >
            {totalCandidates > 0 &&
              stageOrder.map((st) => {
                const count = snap.recruitment.byStage[st] ?? 0;
                if (!count) return null;
                return (
                  <div
                    key={st}
                    style={{
                      width: `${(count / totalCandidates) * 100}%`,
                      backgroundColor: CANDIDATE_STAGE_META[st].color,
                    }}
                    title={`${t.recruitment.stages[st] || st}: ${count}`}
                    className="h-full min-w-1.5 first:rounded-s-full last:rounded-e-full"
                  />
                );
              })}
          </div>

          <p className="text-xs text-muted-foreground">
            <b className="num text-foreground">{snap.recruitment.byStage.accepted ?? 0}</b> {t.overview.accepted} ·{" "}
            <b className="num text-foreground">{snap.recruitment.byStage.final_review ?? 0}</b> {t.overview.finalReview} ·{" "}
            <b className="num text-foreground">{snap.recruitment.byStage.interview_scheduled ?? 0}</b> {t.overview.scheduled}
          </p>

          <Link
            href="/recruitment"
            className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-primary hover:bg-accent"
          >
            {t.overview.openPipeline} <ArrowRight className="size-3.5 rtl:rotate-180" />
          </Link>
        </div>
      </Card>

      {/* Row 3 */}
      <div className="grid gap-5 xl:grid-cols-3">
        <Card>
          <CardHeader
            title={t.overview.departmentsTitle}
            description={t.overview.departmentsDesc}
            action={
              <Link href="/departments" className="text-xs font-semibold text-primary hover:underline">
                {t.overview.manage}
              </Link>
            }
          />
          <CardBody className="space-y-3">
            {depts.map((d) => {
              const fill = Math.min(100, pct(d.member_count, d.target_headcount));
              return (
                <div key={d.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <DeptChip code={d.code} name={t.departments.names[d.code] || d.name} colorHex={d.color_hex} showName />
                    <span className="num font-semibold text-foreground" dir="ltr">
                      {d.member_count}
                      <span className="text-muted-foreground"> / {d.target_headcount}</span>
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full transition-all" style={{ width: `${fill}%`, backgroundColor: d.color_hex }} />
                  </div>
                </div>
              );
            })}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={t.overview.upcomingTitle}
            description={t.overview.upcomingDesc}
            action={
              <Link href="/planning" className="text-xs font-semibold text-primary hover:underline">
                {t.overview.calendar}
              </Link>
            }
          />
          <CardBody className="space-y-3">
            {upcomingInterviews.length === 0 && upcomingActivities.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t.overview.noUpcoming}</p>
            ) : (
              <>
                {upcomingInterviews.map((iv) => (
                  <Link
                    key={iv.id}
                    href="/recruitment?tab=interviews"
                    className="flex items-center gap-3 rounded-xl border border-border px-3 py-2 text-xs transition-colors hover:bg-accent/60"
                  >
                    <CalendarClock className="size-4 shrink-0 text-primary" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-foreground">
                        <span dir="ltr">{iv.candidate_code}</span> · {iv.full_name}
                      </p>
                      <p className="truncate text-muted-foreground">
                        {formatDateTime(iv.scheduled_at)}
                        {iv.binome_code ? ` · ${t.overview.binome} ${iv.binome_code}` : ""}
                      </p>
                    </div>
                    <DeptChip code={iv.dept_code} colorHex={iv.dept_color} />
                  </Link>
                ))}
                {upcomingActivities.slice(0, 3).map((act) => (
                  <Link
                    key={act.id}
                    href={act.session_id ? `/attendance/${act.session_id}` : "/planning"}
                    className="flex items-center justify-between gap-2 rounded-xl bg-background px-3 py-2 text-xs transition-colors hover:bg-accent/60"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">{act.title}</p>
                      <p className="truncate text-muted-foreground">
                        {formatShortDate(act.starts_at)}
                        {act.location ? ` · ${act.location}` : ""}
                      </p>
                    </div>
                    <Badge variant="neutral">{ACTIVITY_TYPE_LABELS[locale][act.type] || act.type.replace("_", " ")}</Badge>
                  </Link>
                ))}
              </>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={t.overview.recentActivityTitle}
            description={t.overview.recentActivityDesc}
            action={
              <Link href="/settings" className="text-xs font-semibold text-primary hover:underline">
                {t.overview.auditLog}
              </Link>
            }
          />
          <CardBody>
            <ul className="space-y-3">
              {recentAudit.map((log) => (
                <li key={log.id} className="flex gap-2.5 text-xs">
                  <span className="mt-1 size-2 shrink-0 rounded-full bg-primary/70" />
                  <div className="min-w-0 flex-1">
                    <p className="leading-snug text-foreground">{labelAudit(log.action, log.summary, locale)}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {log.actor_name} · {formatDateTime(log.created_at)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
