"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Download,
  Plus,
  QrCode,
  Search,
  Upload,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/brand";
import { useI18n } from "@/components/i18n-provider";
import { labelSubdivision } from "@/lib/i18n-labels";
import {
  Badge,
  Button,
  Card,
  DeptChip,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Textarea,
  apiFetch,
} from "@/components/ui";
import { MEMBER_STATUS_LABELS, type MemberStatus } from "@/lib/constants";

interface MemberRow {
  id: string;
  memberCode: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  academicLevel: string | null;
  departmentId: string;
  deptCode: string;
  deptName: string;
  deptColor: string;
  subdivisionName: string | null;
  roleTitle: string;
  status: MemberStatus;
  joinedAt: string;
  attendanceRate: number | null;
}

interface DeptInfo {
  id: string;
  code: string;
  name: string;
  colorHex: string;
  subdivisions: Array<{ id: string; name: string }>;
}

export default function MembersPage() {
  const { t, locale } = useI18n();
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [departments, setDepartments] = useState<DeptInfo[]>([]);
  const [q, setQ] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [qrMember, setQrMember] = useState<MemberRow | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    faculty: "",
    academicLevel: "L2",
    departmentId: "",
    subdivisionId: "",
    roleTitle: "Member",
    status: "active" as "active" | "probation" | "inactive" | "alumni",
    availability: "",
    hrNotes: "",
  });

  const load = async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (deptFilter) sp.set("departmentId", deptFilter);
      if (statusFilter) sp.set("status", statusFilter);
      const [m, d] = await Promise.all([
        apiFetch<MemberRow[]>(`/api/members?${sp.toString()}`),
        apiFetch<DeptInfo[]>("/api/departments"),
      ]);
      setMembers(m);
      setDepartments(d);
      if (!form.departmentId && d[0]) {
        setForm((f) => ({ ...f, departmentId: d[0].id }));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load members");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(load, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, deptFilter, statusFilter]);

  const selectedDept = departments.find((d) => d.id === form.departmentId);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/members", {
        method: "POST",
        body: JSON.stringify({ ...form, subdivisionId: form.subdivisionId || null }),
      });
      toast.success("Member added with unique QR token");
      setCreateOpen(false);
      setForm({ ...form, fullName: "", email: "", phone: "", faculty: "", availability: "", hrNotes: "" });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add member");
    } finally {
      setSaving(false);
    }
  };

  const handleImport = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const input = e.currentTarget.elements.namedItem("file") as HTMLInputElement;
    const file = input?.files?.[0];
    if (!file) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await apiFetch<{ createdCount: number; skippedDuplicates: number; errors: string[] }>(
        "/api/members/import",
        { method: "POST", body: fd }
      );
      toast.success(
        `Imported ${res.createdCount} member(s)${res.skippedDuplicates ? `, skipped ${res.skippedDuplicates} duplicate(s)` : ""}.`
      );
      setImportOpen(false);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Import failed");
    } finally {
      setSaving(false);
    }
  };

  const statusVariant = (s: MemberStatus) =>
    s === "active" ? "success" : s === "probation" ? "info" : s === "inactive" ? "warning" : "neutral";

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.members.title}
        description={t.members.desc}
        actions={
          <>
            <a href="/api/members/export?format=xlsx">
              <Button variant="outline" size="sm">
                <Download className="size-3.5" /> Excel
              </Button>
            </a>
            <a href="/api/members/export?format=csv">
              <Button variant="outline" size="sm">
                <Download className="size-3.5" /> CSV
              </Button>
            </a>
            <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="size-3.5" /> {t.members.importBtn}
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="size-3.5" /> {t.members.addBtn}
            </Button>
          </>
        }
      />

      {/* Filter Bar */}
      <Card className="p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-2.5 start-3 size-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.members.searchPlaceholder}
              className="ps-9"
            />
          </div>
          <Select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="w-auto min-w-[180px]"
          >
            <option value="">{t.members.allDepts}</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {t.departments.names[d.code] || d.name}
              </option>
            ))}
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-auto min-w-[140px]"
          >
            <option value="">{t.members.allStatuses}</option>
            <option value="active">{t.members.statuses.active}</option>
            <option value="probation">{t.members.statuses.probation}</option>
            <option value="inactive">{t.members.statuses.inactive}</option>
          </Select>
          <span className="num px-2 text-xs font-semibold text-muted-foreground">
            {t.members.recordsCount(members.length)}
          </span>
        </div>
      </Card>

      {/* Table */}
      {loading ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">{t.loading}</Card>
      ) : members.length === 0 ? (
        <EmptyState
          icon={<Users className="size-6" />}
          title={t.members.noMatchTitle}
          description={t.members.noMatchDesc}
          action={
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="size-3.5" /> {t.members.addBtn}
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-start text-sm">
              <thead className="border-b border-border bg-secondary/50 text-xs font-semibold text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-start">{t.members.colMember}</th>
                  <th className="px-4 py-3 text-start">{t.members.colDept}</th>
                  <th className="px-4 py-3 text-start">{t.members.colRole}</th>
                  <th className="px-4 py-3 text-start">{t.members.colStatus}</th>
                  <th className="px-4 py-3 text-start">{t.members.colAttendance}</th>
                  <th className="px-4 py-3 text-start">{t.members.colContact}</th>
                  <th className="px-4 py-3 text-end">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {members.map((m) => (
                  <tr key={m.id} className="transition-colors hover:bg-accent/40">
                    <td className="px-4 py-3">
                      <Link href={`/members/${m.id}`} className="group block">
                        <p className="font-bold text-foreground group-hover:text-primary">
                          {m.fullName}
                        </p>
                        <p className="num font-mono text-[11px] text-muted-foreground" dir="ltr">
                          {m.memberCode}
                          {m.academicLevel ? ` · ${m.academicLevel}` : ""}
                        </p>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-0.5">
                        <DeptChip code={m.deptCode} colorHex={m.deptColor} />
                        {m.subdivisionName && (
                          <p className="text-[11px] text-muted-foreground">{labelSubdivision(m.subdivisionName, locale)}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-foreground">{m.roleTitle}</td>
                    <td className="px-4 py-3">
                      <Badge variant={statusVariant(m.status)}>
                        {t.members.statuses[m.status] || MEMBER_STATUS_LABELS[m.status] || m.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {m.attendanceRate !== null ? (
                        <span className="num text-xs font-bold text-foreground" dir="ltr">
                          {m.attendanceRate}%
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      <p className="truncate max-w-[180px]" dir="ltr">{m.email || <span className="text-warning">{t.members.missingEmail}</span>}</p>
                      <p dir="ltr">{m.phone || <span className="text-warning">{t.members.missingPhone}</span>}</p>
                    </td>
                    <td className="px-4 py-3 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setQrMember(m)}
                          title="QR"
                        >
                          <QrCode className="size-4" />
                        </Button>
                        <Link href={`/members/${m.id}`}>
                          <Button size="sm" variant="outline">
                            {t.members.profileBtn}
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Add Member Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add club member"
        description="Creates a managed record with a unique member ID and privacy-safe QR token."
        wide
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label="Full name" required>
              <Input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </Field>
            <Field label="Email">
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label="Phone">
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+213 ..." />
            </Field>
            <Field label="Academic level">
              <Select value={form.academicLevel} onChange={(e) => setForm({ ...form, academicLevel: e.target.value })}>
                {["L1", "L2", "L3", "M1", "M2", "Doctorate"].map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </Select>
            </Field>
            <Field label="Department" required>
              <Select
                required
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value, subdivisionId: "" })}
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                ))}
              </Select>
            </Field>
            <Field label="Subdivision / Team">
              <Select value={form.subdivisionId} onChange={(e) => setForm({ ...form, subdivisionId: e.target.value })}>
                <option value="">General</option>
                {selectedDept?.subdivisions.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Role in club">
              <Input value={form.roleTitle} onChange={(e) => setForm({ ...form, roleTitle: e.target.value })} />
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as typeof form.status })}>
                <option value="active">Active</option>
                <option value="probation">Probation</option>
                <option value="inactive">Inactive</option>
              </Select>
            </Field>
          </div>
          <Field label="HR notes (optional)">
            <Textarea value={form.hrNotes} onChange={(e) => setForm({ ...form, hrNotes: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Create member"}</Button>
          </div>
        </form>
      </Modal>

      {/* Spreadsheet Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import members from Excel or CSV"
        description="Expected columns: Full Name, Email, Phone, Department (HR/IT/ER/IA/SEC/MKT), Role, Level, Faculty. Duplicate emails are skipped automatically."
      >
        <form onSubmit={handleImport} className="space-y-4">
          <input
            name="file"
            type="file"
            accept=".xlsx,.csv"
            required
            className="block w-full rounded-[12px] border border-dashed border-input bg-background p-4 text-sm file:mr-4 file:rounded-full file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setImportOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Importing…" : "Upload & import"}</Button>
          </div>
        </form>
      </Modal>

      {/* Member QR Badge Modal */}
      <Modal
        open={Boolean(qrMember)}
        onClose={() => setQrMember(null)}
        title={qrMember ? `${qrMember.fullName} · QR Badge` : "QR Badge"}
        description="This QR code contains only an opaque random identifier — no personal contact data is exposed."
      >
        {qrMember && (
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="rounded-[20px] border border-border bg-white p-4">
              <img
                src={`/api/members/${qrMember.id}/qr`}
                alt={`QR badge for ${qrMember.fullName}`}
                className="size-56"
              />
            </div>
            <div>
              <p className="font-mono text-sm font-bold text-heading">{qrMember.memberCode}</p>
              <p className="text-xs text-muted-foreground">{qrMember.deptName} · {qrMember.roleTitle}</p>
            </div>
            <div className="flex gap-2">
              <a href={`/api/members/${qrMember.id}/qr`} download={`${qrMember.memberCode}-qr.png`}>
                <Button variant="outline" size="sm">
                  <Download className="size-3.5" /> Download PNG
                </Button>
              </a>
              <Button size="sm" onClick={() => window.print()}>Print badge</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
