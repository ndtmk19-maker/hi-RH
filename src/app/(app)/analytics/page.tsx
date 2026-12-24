"use client";

import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/brand";
import { useI18n } from "@/components/i18n-provider";
import { Card, CardBody, CardHeader, apiFetch } from "@/components/ui";
import { CANDIDATE_STAGE_META, type CandidateStage } from "@/lib/constants";

interface Snapshot {
  academicYear: string;
  activeMembers: number;
  probationMembers: number;
  archivedMembers: number;
  departmentBreakdown: Array<{ code: string; name: string; count: number; target: number }>;
  recruitment: { totalCandidates: number; byStage: Record<string, number>; pendingInterviews: number };
  attendance: { sessions: number; totalRecords: number; presentRate: number };
  evaluations: { pending: number; submitted: number; approved: number };
}

export default function AnalyticsPage() {
  const { t, locale } = useI18n();
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [depts, setDepts] = useState<Array<{ code: string; colorHex: string }>>([]);

  useEffect(() => {
    Promise.all([
      apiFetch<Snapshot>("/api/analytics"),
      apiFetch<Array<{ code: string; colorHex: string }>>("/api/departments"),
    ])
      .then(([s, d]) => {
        setSnap(s);
        setDepts(d);
      })
      .catch(() => {});
  }, []);

  if (!snap) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">Loading live analytics…</Card>;
  }

  const colorMap = new Map(depts.map((d) => [d.code, d.colorHex]));
  const pipelineData = Object.entries(snap.recruitment.byStage).map(([stage, count]) => ({
    name: CANDIDATE_STAGE_META[stage as CandidateStage]?.label || stage,
    count,
    color: CANDIDATE_STAGE_META[stage as CandidateStage]?.color || "#7F11E0",
  }));

  const evalData = [
    { name: "Approved", value: snap.evaluations.approved, color: "#0f766e" },
    { name: "Submitted", value: snap.evaluations.submitted, color: "#6d0dc2" },
    { name: "Pending", value: snap.evaluations.pending, color: "#f29a09" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.analytics.title}
        description={`${t.analytics.descPrefix} (${snap.academicYear}).`}
        watermark={locale === "ar" ? undefined : "Analytics"}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-semibold text-muted-foreground">{t.analytics.activeMembers}</p>
          <p className="num mt-1 font-display text-3xl font-extrabold text-heading">
            {snap.activeMembers + snap.probationMembers}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {snap.activeMembers} · {snap.probationMembers} · {snap.archivedMembers}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold text-muted-foreground">{t.analytics.fairAttendance}</p>
          <p className="num mt-1 font-display text-3xl font-extrabold text-heading" dir="ltr">
            {snap.attendance.presentRate}%
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {snap.attendance.sessions} · {snap.attendance.totalRecords}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold text-muted-foreground">{t.analytics.candidates}</p>
          <p className="num mt-1 font-display text-3xl font-extrabold text-heading">
            {snap.recruitment.totalCandidates}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {snap.recruitment.byStage.accepted ?? 0} {t.overview.accepted} · {snap.recruitment.pendingInterviews} {t.overview.scheduled}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold text-muted-foreground">{t.analytics.evalCompletion}</p>
          <p className="num mt-1 font-display text-3xl font-extrabold text-heading" dir="ltr">
            {snap.evaluations.approved + snap.evaluations.submitted}/
            {snap.evaluations.approved + snap.evaluations.submitted + snap.evaluations.pending}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {snap.evaluations.approved} {t.evaluation.approved} · {snap.evaluations.pending} {t.evaluation.pending}
          </p>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title={t.analytics.deptChartTitle} description={t.analytics.deptChartDesc} />
          <CardBody className="h-[300px]" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={snap.departmentBreakdown}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    color: "var(--foreground)",
                    borderRadius: "12px",
                  }}
                />
                <Legend formatter={(value) => <span style={{ color: "var(--foreground)", fontSize: 12 }}>{value}</span>} />
                <Bar dataKey="count" name={t.analytics.current} fill="#7F11E0" radius={[6, 6, 0, 0]}>
                  {snap.departmentBreakdown.map((d) => (
                    <Cell key={d.code} fill={colorMap.get(d.code) || "#7F11E0"} />
                  ))}
                </Bar>
                <Bar dataKey="target" name={t.analytics.target} fill="#8b90a6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={t.analytics.pipelineChartTitle} description={t.analytics.pipelineChartDesc} />
          <CardBody className="h-[300px]" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineData} layout="vertical" margin={{ left: 24 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="name" width={125} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    color: "var(--foreground)",
                    borderRadius: "12px",
                  }}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {pipelineData.map((p) => (
                    <Cell key={p.name} fill={p.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Evaluation workflow status" />
        <CardBody className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={evalData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={64}>
                {evalData.map((e) => (
                  <Cell key={e.name} fill={e.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardBody>
      </Card>
    </div>
  );
}
