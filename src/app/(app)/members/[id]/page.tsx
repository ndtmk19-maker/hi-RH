"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  Download,
  RotateCcw,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/brand";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DeptChip,
  Field,
  Select,
  Textarea,
  apiFetch,
} from "@/components/ui";
import { formatDateTime, formatShortDate } from "@/lib/utils";

interface MemberDetail {
  id: string;
  memberCode: string;
  qrToken: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  faculty: string | null;
  academicLevel: string | null;
  departmentId: string;
  deptCode: string;
  deptName: string;
  deptColor: string;
  subdivisionName: string | null;
  roleTitle: string;
  status: string;
  joinedAt: string;
  skills: string[];
  availability: string | null;
  hrNotes: string | null;
  academicYear: string;
  isArchived: boolean;
  attendanceSummary: { total: number; present: number; late: number; absent: number; justified: number; rate: number | null };
  attendanceHistory: Array<{ id: string; session_id: string; session_title: string; session_date: string; status: string; method: string; justification: string | null }>;
  evaluations: Array<{ id: string; campaign_title: string; weighted_score: number | null; status: string; strengths: string | null; recommendations: string | null }>;
  timeline: Array<{ id: string; title: string; description: string | null; actor_name: string | null; created_at: string }>;
  sourceCandidate: { candidate_code: string; campaign_title: string; motivation: string | null } | null;
}

export default function MemberDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [member, setMember] = useState<MemberDetail | null>(null);
  const [departments, setDepartments] = useState<Array<{ id: string; name: string; code: string }>>([]);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("active");
  const [departmentId, setDepartmentId] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [m, d] = await Promise.all([
        apiFetch<MemberDetail>(`/api/members/${params.id}`),
        apiFetch<Array<{ id: string; name: string; code: string }>>("/api/departments"),
      ]);
      setMember(m);
      setDepartments(d);
      setNotes(m.hrNotes || "");
      setStatus(m.status);
      setDepartmentId(m.departmentId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load member");
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiFetch(`/api/members/${params.id}`, {
        method: "PATCH",
        body: JSON.stringify({ hrNotes: notes, status, departmentId }),
      });
      toast.success("Member record updated");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleArchive = async () => {
    if (!member) return;
    try {
      await apiFetch(`/api/members/${params.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isArchived: !member.isArchived, status: !member.isArchived ? "archived" : "active" }),
      });
      toast.success(member.isArchived ? "Member restored" : "Member archived");
      if (!member.isArchived) router.push("/members");
      else load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    }
  };

  if (!member) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">Loading member profile…</Card>;
  }

  return (
    <div className="space-y-5">
      <div className="no-print">
        <Link href="/members" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
          <ArrowLeft className="size-3.5" /> Back to directory
        </Link>
      </div>

      <PageHeader
        title={member.fullName}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold">{member.memberCode}</span>
            <DeptChip code={member.deptCode} name={member.deptName} colorHex={member.deptColor} showName />
            {member.subdivisionName && <span>· {member.subdivisionName}</span>}
            <span>· {member.roleTitle}</span>
          </span>
        }
        actions={
          <div className="no-print flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={toggleArchive}>
              {member.isArchived ? <RotateCcw className="size-3.5" /> : <Archive className="size-3.5" />}
              {member.isArchived ? "Restore" : "Archive"}
            </Button>
            <Button size="sm" onClick={handleSave} disabled={saving}>
              <Save className="size-3.5" /> {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Left: Core Info + Editable HR Fields */}
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Member record & controls" />
            <CardBody className="space-y-4">
              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <div><p className="text-xs text-muted-foreground">Email</p><p className="font-medium">{member.email || "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">Phone</p><p className="font-medium">{member.phone || "—"}</p></div>
                <div><p className="text-xs text-muted-foreground">Faculty / Level</p><p className="font-medium">{member.faculty || "—"} {member.academicLevel ? `· ${member.academicLevel}` : ""}</p></div>
                <div><p className="text-xs text-muted-foreground">Joined · Year</p><p className="font-medium">{formatShortDate(member.joinedAt)} · {member.academicYear}</p></div>
                <div className="sm:col-span-2"><p className="text-xs text-muted-foreground">Availability</p><p className="font-medium">{member.availability || "Not recorded"}</p></div>
                {member.skills.length > 0 && (
                  <div className="sm:col-span-2 flex flex-wrap gap-1.5 pt-1">
                    {member.skills.map((s) => <Badge key={s} variant="neutral">{s}</Badge>)}
                  </div>
                )}
              </div>

              <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
                <Field label="Department assignment">
                  <Select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
                    {departments.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
                  </Select>
                </Field>
                <Field label="Membership status">
                  <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="active">Active</option>
                    <option value="probation">Probation</option>
                    <option value="inactive">Inactive</option>
                    <option value="alumni">Alumni</option>
                  </Select>
                </Field>
              </div>
              <Field label="Confidential HR notes">
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Internal observations, leadership potential, justified circumstances…" />
              </Field>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Attendance history"
              description={`Fair rate (excl. justified): ${member.attendanceSummary.rate !== null ? `${member.attendanceSummary.rate}%` : "—"} · ${member.attendanceSummary.present} present, ${member.attendanceSummary.late} late, ${member.attendanceSummary.justified} justified, ${member.attendanceSummary.absent} absent`}
            />
            <CardBody>
              {member.attendanceHistory.length === 0 ? (
                <p className="text-sm text-muted-foreground">No attendance sessions recorded for this member yet.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {member.attendanceHistory.map((h) => (
                    <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                      <div>
                        <Link href={`/attendance/${h.session_id}`} className="font-semibold hover:text-primary">{h.session_title}</Link>
                        <p className="text-xs text-muted-foreground">
                          {formatShortDate(h.session_date)} · {h.method.replace("_", " ")}
                          {h.justification ? ` · ${h.justification}` : ""}
                        </p>
                      </div>
                      <Badge variant={h.status === "present" ? "success" : h.status === "late" ? "warning" : h.status === "justified" ? "info" : "danger"}>
                        {h.status}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Evaluation history" />
            <CardBody>
              {member.evaluations.length === 0 ? (
                <p className="text-sm text-muted-foreground">No evaluations recorded yet.</p>
              ) : (
                <ul className="space-y-3">
                  {member.evaluations.map((ev) => (
                    <li key={ev.id} className="rounded-[14px] border border-border p-3.5 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold">{ev.campaign_title}</p>
                        <div className="flex items-center gap-2">
                          {ev.weighted_score !== null && <span className="num font-display font-extrabold text-heading">{ev.weighted_score}/100</span>}
                          <Badge variant={ev.status === "approved" ? "success" : ev.status === "submitted" ? "info" : "warning"}>{ev.status}</Badge>
                        </div>
                      </div>
                      {ev.strengths && <p className="mt-1.5 text-xs text-muted-foreground"><strong className="text-foreground">Strengths:</strong> {ev.strengths}</p>}
                      {ev.recommendations && <p className="mt-0.5 text-xs text-muted-foreground"><strong className="text-foreground">Recommendations:</strong> {ev.recommendations}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Right: QR Badge + Timeline */}
        <div className="space-y-5">
          <Card className="p-5 text-center">
            <p className="font-display text-sm font-bold">Member QR badge</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Opaque identifier · no personal data inside QR</p>
            <div className="mx-auto my-4 inline-block rounded-[18px] border border-border bg-white p-3">
              <img src={`/api/members/${member.id}/qr`} alt="Member QR code" className="size-44" />
            </div>
            <p className="font-mono text-xs font-bold text-heading">{member.memberCode}</p>
            <div className="no-print mt-3 flex justify-center gap-2">
              <a href={`/api/members/${member.id}/qr`} download={`${member.memberCode}-qr.png`}>
                <Button variant="outline" size="sm"><Download className="size-3.5" /> PNG</Button>
              </a>
              <Button size="sm" onClick={() => window.print()}>Print</Button>
            </div>
          </Card>

          {member.sourceCandidate && (
            <Card className="p-5">
              <p className="font-display text-sm font-bold">Recruitment origin</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Onboarded from <strong className="text-foreground">{member.sourceCandidate.candidate_code}</strong> ({member.sourceCandidate.campaign_title})
              </p>
              {member.sourceCandidate.motivation && (
                <p className="mt-2 rounded-xl bg-background p-2.5 text-xs italic text-muted-foreground">
                  &ldquo;{member.sourceCandidate.motivation}&rdquo;
                </p>
              )}
            </Card>
          )}

          <Card>
            <CardHeader title="Membership timeline" />
            <CardBody>
              <ul className="space-y-3">
                {member.timeline.map((t) => (
                  <li key={t.id} className="border-l-2 border-primary/40 pl-3 text-xs">
                    <p className="font-bold text-foreground">{t.title}</p>
                    {t.description && <p className="text-muted-foreground">{t.description}</p>}
                    <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                      {t.actor_name || "System"} · {formatDateTime(t.created_at)}
                    </p>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
