"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/brand";
import { useI18n } from "@/components/i18n-provider";
import { CRITERIA_AR, EVAL_STATUS_LABELS } from "@/lib/i18n-labels";
import {
  Badge,
  Button,
  Card,
  DeptChip,
  Field,
  Input,
  Modal,
  Select,
  Textarea,
  apiFetch,
} from "@/components/ui";
import { DEFAULT_EVALUATION_CRITERIA, EVAL_PERIOD_TYPES, type EvalPeriodType, type EvaluationCriterion } from "@/lib/constants";

interface EvalCampaign {
  id: string;
  title: string;
  period_type: string;
  due_date: string | null;
  status: string;
  total_evals: number;
  approved_evals: number;
  criteria: EvaluationCriterion[];
}

interface EvalRow {
  id: string;
  member_id: string;
  member_code: string;
  full_name: string;
  role_title: string;
  dept_code: string;
  dept_color: string;
  weighted_score: number | null;
  status: "pending" | "submitted" | "approved";
  scores: Record<string, number>;
  justified_context: string | null;
  strengths: string | null;
  improvements: string | null;
  recommendations: string | null;
  liveAttendance: { present: number; late: number; absent: number; justified: number; rate: number | null };
}

export default function EvaluationPage() {
  const { t, locale } = useI18n();
  const [campaigns, setCampaigns] = useState<EvalCampaign[]>([]);
  const [activeId, setActiveId] = useState("");
  const [evals, setEvals] = useState<EvalRow[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<EvalRow | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [justCtx, setJustCtx] = useState("");
  const [strengths, setStrengths] = useState("");
  const [improvements, setImprovements] = useState("");
  const [recs, setRecs] = useState("");

  const [campForm, setCampForm] = useState({
    title: "",
    periodType: "semester" as EvalPeriodType,
    dueDate: "2027-01-31",
    description: "",
  });

  const load = async (cid?: string) => {
    try {
      const url = cid ? `/api/evaluations?campaignId=${encodeURIComponent(cid)}` : "/api/evaluations";
      const data = await apiFetch<{ activeCampaignId: string; campaigns: EvalCampaign[]; evaluations: EvalRow[] }>(url);
      setCampaigns(data.campaigns);
      setActiveId(data.activeCampaignId);
      setEvals(data.evaluations);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load evaluations");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const activeCamp = campaigns.find((c) => c.id === activeId);
  const criteria = activeCamp?.criteria || DEFAULT_EVALUATION_CRITERIA;

  const openEval = (ev: EvalRow) => {
    setEditing(ev);
    const initScores: Record<string, number> = {};
    criteria.forEach((c) => {
      initScores[c.key] = ev.scores[c.key] ?? 4;
    });
    setScores(initScores);
    setJustCtx(ev.justified_context || "");
    setStrengths(ev.strengths || "");
    setImprovements(ev.improvements || "");
    setRecs(ev.recommendations || "");
  };

  const saveEval = async (status: "submitted" | "approved") => {
    if (!editing) return;
    try {
      await apiFetch(`/api/evaluations/${editing.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          scores,
          justifiedContext: justCtx,
          strengths,
          improvements,
          recommendations: recs,
          status,
        }),
      });
      toast.success(status === "approved" ? "Evaluation approved & added to member history" : "Evaluation submitted");
      setEditing(null);
      load(activeId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save evaluation");
    }
  };

  const createCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ id: string }>("/api/evaluations", {
        method: "POST",
        body: JSON.stringify({ ...campForm, populateMembers: true }),
      });
      toast.success("Evaluation campaign launched and populated with active members");
      setCreateOpen(false);
      setCampForm({ ...campForm, title: "", description: "" });
      load(res.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create campaign");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.evaluation.title}
        description={t.evaluation.desc}
        actions={
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="size-3.5" /> {t.evaluation.newCycle}
          </Button>
        }
      />

      <Card className="flex flex-wrap items-center justify-between gap-3 p-3.5">
        <Select value={activeId} onChange={(e) => load(e.target.value)} className="w-auto min-w-[280px] font-semibold">
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title} ({c.approved_evals}/{c.total_evals})
            </option>
          ))}
        </Select>
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge variant="success">{evals.filter((e) => e.status === "approved").length} {t.evaluation.approved}</Badge>
          <Badge variant="info">{evals.filter((e) => e.status === "submitted").length} {t.evaluation.submitted}</Badge>
          <Badge variant="warning">{evals.filter((e) => e.status === "pending").length} {t.evaluation.pending}</Badge>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-start text-sm">
            <thead className="border-b border-border bg-secondary/50 text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-start">{t.evaluation.colMember}</th>
                <th className="px-4 py-3 text-start">{t.department}</th>
                <th className="px-4 py-3 text-start">{t.evaluation.colAttendance}</th>
                <th className="px-4 py-3 text-start">{t.evaluation.colScore}</th>
                <th className="px-4 py-3 text-start">{t.status}</th>
                <th className="px-4 py-3 text-end">{t.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {evals.map((ev) => (
                <tr key={ev.id} className="hover:bg-accent/35">
                  <td className="px-4 py-3">
                    <p className="font-bold text-foreground">{ev.full_name}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">{ev.member_code} · {ev.role_title}</p>
                  </td>
                  <td className="px-4 py-3">
                    <DeptChip code={ev.dept_code} colorHex={ev.dept_color} />
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {ev.liveAttendance.rate !== null ? (
                      <span className="num font-semibold text-foreground" dir="ltr">{ev.liveAttendance.rate}%</span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                    {ev.liveAttendance.justified > 0 && (
                      <span className="ms-1.5 text-[11px] text-info">({ev.liveAttendance.justified} {t.evaluation.justifiedNote})</span>
                    )}
                  </td>
                  <td className="px-4 py-3 num font-display font-extrabold text-heading" dir="ltr">
                    {ev.weighted_score !== null ? `${ev.weighted_score} / 100` : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={ev.status === "approved" ? "success" : ev.status === "submitted" ? "info" : "warning"}>
                      {EVAL_STATUS_LABELS[locale][ev.status] || ev.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-end">
                    <Button size="sm" variant={ev.status === "approved" ? "outline" : "primary"} onClick={() => openEval(ev)}>
                      {ev.status === "pending" ? t.evaluation.evaluateBtn : t.evaluation.reviewBtn}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Evaluation Form Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Evaluate ${editing.full_name}` : "Evaluate"}
        description="Weighted score updates automatically. All final evaluations require human review and approval."
        wide
      >
        {editing && (
          <div className="space-y-4">
            <div className="rounded-[14px] border border-primary/20 bg-accent/50 p-3 text-xs">
              <strong>Live attendance context:</strong>{" "}
              {editing.liveAttendance.present} present · {editing.liveAttendance.late} late ·{" "}
              {editing.liveAttendance.justified} justified (excluded from penalty) ·{" "}
              {editing.liveAttendance.absent} absent.
            </div>
            <div className="space-y-2.5">
              {criteria.map((c) => (
                <div key={c.key} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-foreground">
                      {locale === "ar" && CRITERIA_AR[c.key] ? CRITERIA_AR[c.key].label : c.label}{" "}
                      <span className="text-muted-foreground">({c.weight}%)</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {locale === "ar" && CRITERIA_AR[c.key] ? CRITERIA_AR[c.key].description : c.description}
                    </p>
                  </div>
                  <Input
                    type="number"
                    min={1}
                    max={c.maxScore}
                    value={scores[c.key] ?? 4}
                    onChange={(e) => setScores({ ...scores, [c.key]: Number(e.target.value) })}
                    className="w-20 text-center font-bold"
                  />
                </div>
              ))}
            </div>
            <Field label="Justified circumstances / context">
              <Input value={justCtx} onChange={(e) => setJustCtx(e.target.value)} placeholder="e.g. Exam week overlap or medical excuse" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Strengths"><Textarea value={strengths} onChange={(e) => setStrengths(e.target.value)} /></Field>
              <Field label="Areas to grow"><Textarea value={improvements} onChange={(e) => setImprovements(e.target.value)} /></Field>
            </div>
            <Field label="Recommendations"><Input value={recs} onChange={(e) => setRecs(e.target.value)} placeholder="e.g. Nominate to lead upcoming workshop" /></Field>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button variant="soft" onClick={() => saveEval("submitted")}>Save & submit</Button>
              <Button onClick={() => saveEval("approved")}><CheckCircle2 className="size-3.5" /> Approve</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Launch evaluation cycle">
        <form onSubmit={createCampaign} className="space-y-3.5">
          <Field label="Cycle title" required>
            <Input required value={campForm.title} onChange={(e) => setCampForm({ ...campForm, title: e.target.value })} placeholder="e.g. Spring 2027 Semester Evaluation" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Period type">
              <Select value={campForm.periodType} onChange={(e) => setCampForm({ ...campForm, periodType: e.target.value as EvalPeriodType })}>
                {EVAL_PERIOD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
            </Field>
            <Field label="Due date">
              <Input type="date" value={campForm.dueDate} onChange={(e) => setCampForm({ ...campForm, dueDate: e.target.value })} />
            </Field>
          </div>
          <Field label="Description">
            <Textarea value={campForm.description} onChange={(e) => setCampForm({ ...campForm, description: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Launch & populate members</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
