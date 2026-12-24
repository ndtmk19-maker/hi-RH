"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Copy,
  ExternalLink,
  Plus,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/brand";
import { useI18n } from "@/components/i18n-provider";
import { CAMPAIGN_STATUS_LABELS, INTERVIEW_STATUS_LABELS } from "@/lib/i18n-labels";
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
  TabsBar,
  Textarea,
  apiFetch,
} from "@/components/ui";
import {
  CANDIDATE_STAGE_META,
  CANDIDATE_STAGES,
  DEFAULT_INTERVIEW_QUESTIONS,
  type CandidateStage,
} from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";

interface Campaign {
  id: string;
  slug: string;
  title: string;
  status: string;
  testMode: boolean;
  candidate_count: number;
}

interface Candidate {
  id: string;
  candidateCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  faculty: string | null;
  academicLevel: string | null;
  firstDeptCode: string;
  firstDeptColor: string;
  secondDeptCode: string | null;
  stage: CandidateStage;
  isDuplicate: boolean;
  convertedMemberId: string | null;
  latestScore: number | null;
  latestRec: string | null;
  motivation: string | null;
  screeningNotes: string | null;
}

interface Binome {
  id: string;
  code: string;
  hr_interviewer_name: string;
  partner_interviewer_name: string;
  partner_dept_code: string;
  partner_dept_color: string;
  status: string;
  interview_count: number;
}

interface Interview {
  id: string;
  candidate_id: string;
  candidate_code: string;
  candidate_name: string;
  dept_code: string;
  dept_color: string;
  binome_code: string | null;
  interviewer_primary_name: string;
  interviewer_secondary_name: string | null;
  scheduled_at: string | null;
  location_or_link: string | null;
  status: string;
  overall_score: number | null;
  recommendation: string | null;
  notes: string | null;
  scores: Record<string, number>;
}

export default function RecruitmentPage() {
  const { t, locale } = useI18n();
  const [tab, setTab] = useState<"pipeline" | "candidates" | "interviews" | "results">("pipeline");
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [activeCampaignId, setActiveCampaignId] = useState("");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [binomes, setBinomes] = useState<Binome[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [departments, setDepartments] = useState<Array<{ id: string; code: string; name: string }>>([]);
  const [q, setQ] = useState("");

  const [newCampOpen, setNewCampOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scoreModal, setScoreModal] = useState<Interview | null>(null);
  const [inspectCand, setInspectCand] = useState<Candidate | null>(null);

  const [campForm, setCampForm] = useState({ title: "", description: "", testMode: false });
  const [schedForm, setSchedForm] = useState({
    candidateId: "",
    binomeId: "",
    interviewerPrimaryName: "Amina Benali",
    interviewerSecondaryName: "",
    scheduledAt: "2026-12-24T14:00",
    locationOrLink: "Club Office",
  });
  const [scores, setScores] = useState<Record<string, number>>({
    motivation: 4,
    skills: 4,
    teamwork: 4,
    availability: 4,
  });
  const [scoreRec, setScoreRec] = useState<"strong_yes" | "yes" | "maybe" | "no">("yes");
  const [scoreNotes, setScoreNotes] = useState("");

  const load = async (campId?: string) => {
    try {
      const url = campId ? `/api/recruitment?campaignId=${encodeURIComponent(campId)}` : "/api/recruitment";
      const [rec, depts] = await Promise.all([
        apiFetch<{
          activeCampaignId: string;
          campaigns: Campaign[];
          candidates: Candidate[];
          binomes: Binome[];
          interviews: Interview[];
        }>(url),
        apiFetch<Array<{ id: string; code: string; name: string }>>("/api/departments"),
      ]);
      setCampaigns(rec.campaigns);
      setActiveCampaignId(rec.activeCampaignId);
      setCandidates(rec.candidates);
      setBinomes(rec.binomes);
      setInterviews(rec.interviews);
      setDepartments(depts);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load recruitment");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const activeCamp = campaigns.find((c) => c.id === activeCampaignId);

  const moveStage = async (id: string, stage: CandidateStage) => {
    try {
      await apiFetch("/api/recruitment/candidates", {
        method: "PATCH",
        body: JSON.stringify({ id, stage }),
      });
      setCandidates((prev) => prev.map((c) => (c.id === id ? { ...c, stage } : c)));
      toast.success(`Stage updated to ${CANDIDATE_STAGE_META[stage].label}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  const convertToMember = async (c: Candidate) => {
    try {
      const res = await apiFetch<{ memberId: string; memberCode: string }>(
        `/api/recruitment/candidates/${c.id}/convert`,
        { method: "POST" }
      );
      toast.success(`${c.fullName} onboarded as ${res.memberCode}!`);
      load(activeCampaignId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Onboarding failed");
    }
  };

  const createCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ id: string; slug: string }>("/api/recruitment/campaigns", {
        method: "POST",
        body: JSON.stringify(campForm),
      });
      toast.success(`Campaign created! Public link: /apply/${res.slug}`);
      setNewCampOpen(false);
      setCampForm({ title: "", description: "", testMode: false });
      load(res.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create campaign");
    }
  };

  const scheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/api/recruitment/interviews", {
        method: "POST",
        body: JSON.stringify({
          campaignId: activeCampaignId,
          ...schedForm,
          binomeId: schedForm.binomeId || null,
        }),
      });
      toast.success("Interview scheduled");
      setScheduleOpen(false);
      load(activeCampaignId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Scheduling failed");
    }
  };

  const submitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scoreModal) return;
    try {
      await apiFetch("/api/recruitment/interviews", {
        method: "PATCH",
        body: JSON.stringify({
          id: scoreModal.id,
          status: "completed",
          scores,
          recommendation: scoreRec,
          notes: scoreNotes,
        }),
      });
      toast.success("Interview scorecard saved");
      setScoreModal(null);
      load(activeCampaignId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save scorecard");
    }
  };

  const filteredCandidates = candidates.filter((c) => {
    if (!q.trim()) return true;
    const s = q.toLowerCase();
    return (
      c.fullName.toLowerCase().includes(s) ||
      c.candidateCode.toLowerCase().includes(s) ||
      c.email.toLowerCase().includes(s)
    );
  });

  const acceptedCandidates = candidates.filter((c) => c.stage === "accepted");
  const publicUrl = activeCamp ? `/apply/${activeCamp.slug}` : "";

  const pipelineCols: CandidateStage[] = [
    "received",
    "screening",
    "shortlisted",
    "interview_scheduled",
    "interview_completed",
    "final_review",
    "accepted",
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.recruitment.title}
        description={t.recruitment.desc}
        actions={
          <>
            {publicUrl && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard?.writeText(`${window.location.origin}${publicUrl}`);
                  toast.success("Public application link copied!");
                }}
              >
                <Copy className="size-3.5" /> {t.recruitment.copyLink}
              </Button>
            )}
            {publicUrl && (
              <a href={publicUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm">
                  <ExternalLink className="size-3.5" /> {t.recruitment.publicForm}
                </Button>
              </a>
            )}
            <Button variant="outline" size="sm" onClick={() => setScheduleOpen(true)}>
              <CalendarClock className="size-3.5" /> {t.recruitment.scheduleInterview}
            </Button>
            <Button size="sm" onClick={() => setNewCampOpen(true)}>
              <Plus className="size-3.5" /> {t.recruitment.newCampaign}
            </Button>
          </>
        }
      />

      {/* Campaign Selector Bar */}
      <Card className="flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            value={activeCampaignId}
            onChange={(e) => load(e.target.value)}
            className="w-auto min-w-[260px] font-semibold"
          >
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.candidate_count})
              </option>
            ))}
          </Select>
          {activeCamp && (
            <Badge variant={activeCamp.status === "open" ? "success" : "neutral"}>
              {CAMPAIGN_STATUS_LABELS[locale][activeCamp.status] || activeCamp.status}
            </Badge>
          )}
          {activeCamp?.testMode && <Badge variant="warning">{t.recruitment.testMode}</Badge>}
        </div>
        <TabsBar
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "pipeline", label: t.recruitment.tabPipeline },
            { value: "candidates", label: t.recruitment.tabCandidates, count: candidates.length },
            { value: "interviews", label: t.recruitment.tabInterviews, count: interviews.length },
            { value: "results", label: t.recruitment.tabResults, count: acceptedCandidates.length },
          ]}
        />
      </Card>

      {/* Pipeline Board */}
      {tab === "pipeline" && (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {pipelineCols.map((st) => {
            const list = candidates.filter((c) => c.stage === st);
            return (
              <div
                key={st}
                className="w-[248px] shrink-0 rounded-[18px] border border-border bg-card/80 p-3"
              >
                <div className="mb-2.5 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: CANDIDATE_STAGE_META[st].color }}
                    />
                    <span className="text-xs font-bold text-foreground">
                      {t.recruitment.stages[st] || CANDIDATE_STAGE_META[st].label}
                    </span>
                  </div>
                  <span className="num rounded-full bg-secondary px-1.5 py-0 text-[11px] font-bold">
                    {list.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {list.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => setInspectCand(c)}
                      className="cursor-pointer rounded-[14px] border border-border bg-card p-3 transition-colors hover:border-primary/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-heading">
                          {c.candidateCode}
                        </span>
                        <DeptChip code={c.firstDeptCode} colorHex={c.firstDeptColor} />
                      </div>
                      <p className="mt-1.5 text-xs font-bold text-foreground">{c.fullName}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {c.isDuplicate && (
                          <Badge variant="danger">
                            <AlertTriangle className="size-3" /> {t.recruitment.duplicate}
                          </Badge>
                        )}
                        {c.latestScore !== null && (
                          <Badge variant="success" dir="ltr">{c.latestScore}/5</Badge>
                        )}
                        {c.convertedMemberId && (
                          <Badge variant="info">{t.recruitment.onboarded}</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                  {list.length === 0 && (
                    <p className="rounded-xl border border-dashed border-border py-6 text-center text-[11px] text-muted-foreground">
                      None
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Candidates Table */}
      {tab === "candidates" && (
        <div className="space-y-3">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter candidates by name, code (e.g. IT.01), or email…"
            className="max-w-md"
          />
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-border bg-secondary/50 text-xs font-semibold text-muted-foreground">
                  <tr>
                  <th className="px-4 py-3 text-start">{locale === "ar" ? "المترشح" : "Candidate"}</th>
                  <th className="px-4 py-3 text-start">{locale === "ar" ? "الاختيارات" : "Choices"}</th>
                  <th className="px-4 py-3 text-start">{locale === "ar" ? "المرحلة" : "Stage"}</th>
                  <th className="px-4 py-3 text-start">{locale === "ar" ? "النقطة" : "Score"}</th>
                  <th className="px-4 py-3 text-start">{locale === "ar" ? "تنبيهات" : "Flags"}</th>
                  <th className="px-4 py-3 text-end">{t.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredCandidates.map((c) => (
                    <tr key={c.id} className="hover:bg-accent/35">
                      <td className="px-4 py-3">
                        <p className="font-bold text-foreground">{c.fullName}</p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {c.candidateCode} · {c.email}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <DeptChip code={c.firstDeptCode} colorHex={c.firstDeptColor} />
                          {c.secondDeptCode && (
                            <span className="text-[11px] text-muted-foreground">2nd: {c.secondDeptCode}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Select
                          value={c.stage}
                          onChange={(e) => moveStage(c.id, e.target.value as CandidateStage)}
                          className="h-8 w-auto min-w-[160px] text-xs"
                        >
                          {CANDIDATE_STAGES.map((st) => (
                            <option key={st} value={st}>{t.recruitment.stages[st] || CANDIDATE_STAGE_META[st].label}</option>
                          ))}
                        </Select>
                      </td>
                      <td className="px-4 py-3 num text-xs font-bold" dir="ltr">
                        {c.latestScore !== null ? `${c.latestScore} / 5` : "—"}
                      </td>
                      <td className="px-4 py-3">
                        {c.isDuplicate && <Badge variant="danger">{t.recruitment.duplicate}</Badge>}
                        {c.convertedMemberId && <Badge variant="success">{t.recruitment.onboarded}</Badge>}
                      </td>
                      <td className="px-4 py-3 text-end">
                        <Button size="sm" variant="outline" onClick={() => setInspectCand(c)}>
                          {t.recruitment.reviewBtn}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Interviews & Binomes */}
      {tab === "interviews" && (
        <div className="space-y-5">
          <div>
            <h2 className="mb-2.5 font-display text-base font-bold text-foreground">
              {t.recruitment.binomesTitle}
            </h2>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {binomes.map((b) => (
                <Card key={b.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-heading">{b.code}</span>
                    <DeptChip code={b.partner_dept_code} colorHex={b.partner_dept_color} />
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Users className="size-3.5 text-primary" /> {b.hr_interviewer_name}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">+ {b.partner_interviewer_name}</p>
                  <p className="mt-2 text-[11px] text-muted-foreground">{b.interview_count} interview(s)</p>
                </Card>
              ))}
            </div>
          </div>

          <Card className="overflow-hidden">
            <CardHeader title={t.recruitment.scheduleTitle} />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-start text-sm">
                <thead className="border-y border-border bg-secondary/50 text-xs font-semibold text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5 text-start">{locale === "ar" ? "المترشح" : "Candidate"}</th>
                    <th className="px-4 py-2.5 text-start">{locale === "ar" ? "الثنائي" : "Binome / Interviewers"}</th>
                    <th className="px-4 py-2.5 text-start">{locale === "ar" ? "الموعد والمكان" : "Date & room"}</th>
                    <th className="px-4 py-2.5 text-start">{locale === "ar" ? "الحالة / النقطة" : "Status / Score"}</th>
                    <th className="px-4 py-2.5 text-end">{t.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {interviews.map((iv) => (
                    <tr key={iv.id} className="hover:bg-accent/35">
                      <td className="px-4 py-3">
                        <p className="font-bold text-foreground">{iv.candidate_name}</p>
                        <p className="font-mono text-[11px] text-muted-foreground">{iv.candidate_code} · {iv.dept_code}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-semibold">{iv.binome_code || "Custom pair"}</p>
                        <p className="text-muted-foreground">
                          {iv.interviewer_primary_name}
                          {iv.interviewer_secondary_name ? ` + ${iv.interviewer_secondary_name}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium">{formatDateTime(iv.scheduled_at)}</p>
                        <p className="text-muted-foreground">{iv.location_or_link || "TBD"}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Badge variant={iv.status === "completed" ? "success" : "info"}>
                            {INTERVIEW_STATUS_LABELS[locale][iv.status] || iv.status}
                          </Badge>
                          {iv.overall_score !== null && <span className="num text-xs font-bold" dir="ltr">{iv.overall_score}/5</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-end">
                        <Button
                          size="sm"
                          variant={iv.status === "completed" ? "outline" : "primary"}
                          onClick={() => {
                            setScoreModal(iv);
                            setScores(
                              Object.keys(iv.scores || {}).length
                                ? iv.scores
                                : { motivation: 4, skills: 4, teamwork: 4, availability: 4 }
                            );
                            setScoreRec((iv.recommendation as typeof scoreRec) || "yes");
                            setScoreNotes(iv.notes || "");
                          }}
                        >
                          {iv.status === "completed" ? t.recruitment.viewScorecard : t.recruitment.scoreInterview}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Results & 1-Click Onboarding */}
      {tab === "results" && (
        <Card className="overflow-hidden">
          <CardHeader
            title={t.recruitment.resultsTitle}
            description={t.recruitment.resultsDesc}
          />
          <CardBody>
            {acceptedCandidates.length === 0 ? (
              <p className="text-sm text-muted-foreground">{locale === "ar" ? "لا يوجد مترشحون مقبولون بعد." : "No accepted candidates yet."}</p>
            ) : (
              <div className="divide-y divide-border">
                {acceptedCandidates.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-heading" dir="ltr">{c.candidateCode}</span>
                        <p className="font-bold text-foreground">{c.fullName}</p>
                        <DeptChip code={c.firstDeptCode} colorHex={c.firstDeptColor} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        <span dir="ltr">{c.email}</span> · {c.latestScore ?? "—"} / 5
                      </p>
                    </div>
                    {c.convertedMemberId ? (
                      <Link href={`/members/${c.convertedMemberId}`}>
                        <Button size="sm" variant="soft">
                          <CheckCircle2 className="size-3.5 text-success" /> {t.recruitment.viewMember}
                        </Button>
                      </Link>
                    ) : (
                      <Button size="sm" onClick={() => convertToMember(c)}>
                        <UserCheck className="size-3.5" /> {t.recruitment.onboardBtn}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      )}

      {/* Candidate Review Modal */}
      <Modal
        open={Boolean(inspectCand)}
        onClose={() => setInspectCand(null)}
        title={inspectCand ? `${inspectCand.candidateCode} · ${inspectCand.fullName}` : "Candidate"}
        wide
      >
        {inspectCand && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <DeptChip code={inspectCand.firstDeptCode} colorHex={inspectCand.firstDeptColor} />
              <Badge variant={inspectCand.isDuplicate ? "danger" : "info"}>
                {CANDIDATE_STAGE_META[inspectCand.stage].label}
              </Badge>
              {inspectCand.isDuplicate && <Badge variant="danger">Flagged duplicate</Badge>}
            </div>
            <div className="grid gap-2 text-xs sm:grid-cols-2">
              <p><strong className="text-muted-foreground">Email:</strong> {inspectCand.email}</p>
              <p><strong className="text-muted-foreground">Phone:</strong> {inspectCand.phone || "—"}</p>
              <p><strong className="text-muted-foreground">Faculty:</strong> {inspectCand.faculty || "—"}</p>
              <p><strong className="text-muted-foreground">Level:</strong> {inspectCand.academicLevel || "—"}</p>
            </div>
            {inspectCand.motivation && (
              <div className="rounded-[14px] bg-background p-3.5 text-xs leading-relaxed">
                <p className="mb-1 font-bold text-foreground">Motivation</p>
                <p className="text-muted-foreground">{inspectCand.motivation}</p>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <div className="flex flex-wrap gap-1.5">
                {(["shortlisted", "final_review", "accepted", "waitlisted", "rejected"] as CandidateStage[]).map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={inspectCand.stage === st ? "primary" : "outline"}
                    onClick={() => {
                      moveStage(inspectCand.id, st);
                      setInspectCand({ ...inspectCand, stage: st });
                    }}
                  >
                    {CANDIDATE_STAGE_META[st].label}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* New Campaign Modal */}
      <Modal open={newCampOpen} onClose={() => setNewCampOpen(false)} title="Create recruitment campaign">
        <form onSubmit={createCampaign} className="space-y-4">
          <Field label="Campaign title" required>
            <Input required value={campForm.title} onChange={(e) => setCampForm({ ...campForm, title: e.target.value })} placeholder="e.g. Spring 2027 Recruitment" />
          </Field>
          <Field label="Description">
            <Textarea value={campForm.description} onChange={(e) => setCampForm({ ...campForm, description: e.target.value })} />
          </Field>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input type="checkbox" checked={campForm.testMode} onChange={(e) => setCampForm({ ...campForm, testMode: e.target.checked })} />
            Keep in test mode before public launch
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setNewCampOpen(false)}>Cancel</Button>
            <Button type="submit">Create campaign</Button>
          </div>
        </form>
      </Modal>

      {/* Schedule Interview Modal */}
      <Modal open={scheduleOpen} onClose={() => setScheduleOpen(false)} title="Schedule candidate interview">
        <form onSubmit={scheduleInterview} className="space-y-3.5">
          <Field label="Candidate" required>
            <Select required value={schedForm.candidateId} onChange={(e) => setSchedForm({ ...schedForm, candidateId: e.target.value })}>
              <option value="">Select candidate…</option>
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>{c.candidateCode} — {c.fullName} ({c.firstDeptCode})</option>
              ))}
            </Select>
          </Field>
          <Field label="Interview binome (HR + partner)">
            <Select
              value={schedForm.binomeId}
              onChange={(e) => {
                const b = binomes.find((x) => x.id === e.target.value);
                setSchedForm({
                  ...schedForm,
                  binomeId: e.target.value,
                  interviewerPrimaryName: b?.hr_interviewer_name || schedForm.interviewerPrimaryName,
                  interviewerSecondaryName: b?.partner_interviewer_name || "",
                });
              }}
            >
              <option value="">Custom pair</option>
              {binomes.map((b) => (
                <option key={b.id} value={b.id}>{b.code} — {b.hr_interviewer_name} + {b.partner_interviewer_name}</option>
              ))}
            </Select>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Date & time" required>
              <Input type="datetime-local" required value={schedForm.scheduledAt} onChange={(e) => setSchedForm({ ...schedForm, scheduledAt: e.target.value })} />
            </Field>
            <Field label="Room or link">
              <Input value={schedForm.locationOrLink} onChange={(e) => setSchedForm({ ...schedForm, locationOrLink: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setScheduleOpen(false)}>Cancel</Button>
            <Button type="submit">Schedule</Button>
          </div>
        </form>
      </Modal>

      {/* Structured Interview Scorecard Modal */}
      <Modal
        open={Boolean(scoreModal)}
        onClose={() => setScoreModal(null)}
        title={scoreModal ? `Scorecard · ${scoreModal.candidate_code} ${scoreModal.candidate_name}` : "Scorecard"}
        wide
      >
        <form onSubmit={submitScore} className="space-y-4">
          <div className="rounded-[14px] bg-accent/50 p-3 text-xs text-muted-foreground">
            <p className="mb-1 font-bold text-foreground">Suggested interview questions</p>
            <ul className="list-disc space-y-0.5 pl-4">
              {DEFAULT_INTERVIEW_QUESTIONS.slice(0, 3).map((q) => <li key={q}>{q}</li>)}
            </ul>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["motivation", "skills", "teamwork", "availability"] as const).map((k) => (
              <Field key={k} label={`${k[0].toUpperCase()}${k.slice(1)} (1–5)`}>
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={scores[k] ?? 4}
                  onChange={(e) => setScores({ ...scores, [k]: Number(e.target.value) })}
                />
              </Field>
            ))}
          </div>
          <Field label="Recommendation">
            <Select value={scoreRec} onChange={(e) => setScoreRec(e.target.value as typeof scoreRec)}>
              <option value="strong_yes">Strong yes</option>
              <option value="yes">Yes</option>
              <option value="maybe">Maybe / Waitlist</option>
              <option value="no">No</option>
            </Select>
          </Field>
          <Field label="Interview notes">
            <Textarea value={scoreNotes} onChange={(e) => setScoreNotes(e.target.value)} placeholder="Summarize candidate strengths, concerns, and best team fit…" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setScoreModal(null)}>Cancel</Button>
            <Button type="submit">Save completed scorecard</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
