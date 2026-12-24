"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, FileText, Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/brand";
import { useI18n } from "@/components/i18n-provider";
import { REPORT_STATUS_LABELS, REPORT_TYPE_LABELS } from "@/lib/i18n-labels";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DeptChip,
  Field,
  Input,
  Modal,
  Select,
  apiFetch,
} from "@/components/ui";
import { REPORT_TYPES, type ReportType } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";

interface ReportSummary {
  id: string;
  title: string;
  report_type: string;
  period_label: string | null;
  status: string;
  version: number;
  updated_at: string;
  dept_code: string | null;
  dept_color: string | null;
  author_name: string | null;
  reviewer_name: string | null;
  year_name: string;
}

interface Template {
  id: string;
  name: string;
  reportType: string;
  description: string | null;
}

export default function RapportPage() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [departments, setDepartments] = useState<Array<{ id: string; name: string }>>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    reportType: "monthly" as ReportType,
    periodLabel: "December 2026",
    departmentId: "",
    templateId: "",
  });

  const load = async () => {
    try {
      const [rep, depts] = await Promise.all([
        apiFetch<{ reports: ReportSummary[]; templates: Template[] }>("/api/reports"),
        apiFetch<Array<{ id: string; name: string }>>("/api/departments"),
      ]);
      setReports(rep.reports);
      setTemplates(rep.templates);
      setDepartments(depts);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load reports");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ id: string }>("/api/reports", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          departmentId: form.departmentId || null,
          templateId: form.templateId || null,
        }),
      });
      toast.success("Report created");
      router.push(`/rapport/${res.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create report");
    }
  };

  const statusBadge = (s: string) =>
    s === "approved" ? "success" : s === "review" ? "warning" : s === "archived" ? "neutral" : "info";

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.rapport.title}
        description={t.rapport.desc}
        actions={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="size-3.5" /> {t.rapport.newReport}
          </Button>
        }
      />

      {/* Quick Templates */}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {templates.map((tItem) => (
          <Card key={tItem.id} className="flex flex-col p-4">
            <Badge variant="dashed" className="w-fit">{REPORT_TYPE_LABELS[locale][tItem.reportType] || tItem.reportType}</Badge>
            <h3 className="mt-2 font-display text-sm font-bold text-foreground">{tItem.name}</h3>
            <p className="mt-1 flex-1 text-xs text-muted-foreground">{tItem.description}</p>
            <button
              type="button"
              onClick={() => {
                setForm({
                  ...form,
                  title: `${tItem.name} — ${new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" })}`,
                  reportType: tItem.reportType as ReportType,
                  templateId: tItem.id,
                });
                setCreateOpen(true);
              }}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
            >
              {t.rapport.useTemplate} <ArrowRight className="size-3 rtl:rotate-180" />
            </button>
          </Card>
        ))}
      </div>

      {/* Reports List */}
      <Card className="overflow-hidden">
        <CardHeader title={t.rapport.allReports} description={`${reports.length}`} />
        <CardBody className="p-0">
          <div className="divide-y divide-border">
            {reports.map((r) => (
              <Link
                key={r.id}
                href={`/rapport/${r.id}`}
                className="flex flex-wrap items-center gap-4 px-5 py-4 transition-colors hover:bg-accent/40"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                  <FileText className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-foreground">{r.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {REPORT_TYPE_LABELS[locale][r.report_type] || r.report_type} · {r.period_label || r.year_name} · v{r.version} · {r.author_name || "HR"} · {formatDateTime(r.updated_at)}
                  </p>
                </div>
                {r.dept_code && r.dept_color && <DeptChip code={r.dept_code} colorHex={r.dept_color} />}
                <Badge variant={statusBadge(r.status)}>{REPORT_STATUS_LABELS[locale][r.status] || r.status}</Badge>
              </Link>
            ))}
          </div>
        </CardBody>
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create HR report">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Field label="Report title" required>
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. January 2027 Monthly HR Report" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Type">
              <Select value={form.reportType} onChange={(e) => setForm({ ...form, reportType: e.target.value as ReportType })}>
                {REPORT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
            </Field>
            <Field label="Period label">
              <Input value={form.periodLabel} onChange={(e) => setForm({ ...form, periodLabel: e.target.value })} />
            </Field>
          </div>
          <Field label="Department (optional)">
            <Select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
              <option value="">Club-wide</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </Field>
          <Field label="Start from template">
            <Select value={form.templateId} onChange={(e) => setForm({ ...form, templateId: e.target.value })}>
              <option value="">Blank report</option>
              {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Open editor</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
