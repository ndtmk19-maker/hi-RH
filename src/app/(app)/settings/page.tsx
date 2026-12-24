"use client";

import React, { useEffect, useState } from "react";
import { CalendarPlus, Download, ShieldCheck, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/brand";
import { useI18n } from "@/components/i18n-provider";
import { labelAudit } from "@/lib/i18n-labels";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Input,
  Modal,
  Select,
  apiFetch,
} from "@/components/ui";
import { ROLE_LABELS, type UserRole } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";

interface SettingsPayload {
  profile: { testMode?: boolean; email?: string; phone?: string };
  academicYears: Array<{ id: string; name: string; starts_at: string; ends_at: string; is_active: number }>;
  users: Array<{ id: string; email: string; name: string; role: UserRole; job_title: string | null; is_active: number; last_login_at: string | null }>;
  auditLogs: Array<{ id: string; actor_name: string; action: string; summary: string; created_at: string }>;
}

export default function SettingsPage() {
  const { t, locale } = useI18n();
  const [data, setData] = useState<SettingsPayload | null>(null);
  const [testMode, setTestMode] = useState(true);
  const [userOpen, setUserOpen] = useState(false);
  const [yearOpen, setYearOpen] = useState(false);
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "member" as UserRole, jobTitle: "" });
  const [newYear, setNewYear] = useState({ newYearName: "2027-2028", startsAt: "2027-09-15", endsAt: "2028-07-15", notes: "" });

  const load = async () => {
    try {
      const res = await apiFetch<SettingsPayload>("/api/settings");
      setData(res);
      setTestMode(Boolean(res.profile?.testMode));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load settings");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleTestMode = async () => {
    try {
      await apiFetch("/api/settings", {
        method: "POST",
        body: JSON.stringify({ action: "update_profile", testMode: !testMode }),
      });
      setTestMode(!testMode);
      toast.success(!testMode ? "Test mode enabled" : "Test mode disabled");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Admin permission required");
    }
  };

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/api/settings", {
        method: "POST",
        body: JSON.stringify({ action: "create_user", ...newUser }),
      });
      toast.success("Authorized HR account created");
      setUserOpen(false);
      setNewUser({ name: "", email: "", password: "", role: "member", jobTitle: "" });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create user");
    }
  };

  const transitionYear = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/api/settings", {
        method: "POST",
        body: JSON.stringify({ action: "transition_year", ...newYear }),
      });
      toast.success(`Transitioned to academic year ${newYear.newYearName}`);
      setYearOpen(false);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Transition failed");
    }
  };

  if (!data) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">Loading settings…</Card>;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.settings.title}
        description={t.settings.desc}
        watermark={locale === "ar" ? undefined : "Settings"}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title={t.settings.modeTitle} description={t.settings.modeDesc} />
          <CardBody className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-[14px] border border-border p-3.5">
              <div>
                <p className="text-sm font-bold text-foreground">{t.settings.testModeTitle}</p>
                <p className="text-xs text-muted-foreground">{t.settings.testModeDesc}</p>
              </div>
              <Button size="sm" variant={testMode ? "gold" : "outline"} onClick={toggleTestMode}>
                {testMode ? t.settings.on : t.settings.off}
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-border p-3.5">
              <div>
                <p className="text-sm font-bold text-foreground">{t.settings.backupTitle}</p>
                <p className="text-xs text-muted-foreground">{t.settings.backupDesc}</p>
              </div>
              <a href="/api/settings/backup">
                <Button size="sm" variant="soft">
                  <Download className="size-3.5" /> {t.settings.exportBackup}
                </Button>
              </a>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={t.settings.yearTitle}
            description={t.settings.yearDesc}
            action={
              <Button size="sm" variant="outline" onClick={() => setYearOpen(true)}>
                <CalendarPlus className="size-3.5" /> {t.settings.newYear}
              </Button>
            }
          />
          <CardBody className="space-y-2.5">
            {data.academicYears.map((y) => (
              <div key={y.id} className="flex items-center justify-between rounded-xl bg-background px-3.5 py-2.5 text-sm">
                <div>
                  <p className="font-bold" dir="ltr">{y.name}</p>
                  <p className="text-xs text-muted-foreground" dir="ltr">{y.starts_at} → {y.ends_at}</p>
                </div>
                <Badge variant={y.is_active ? "success" : "neutral"}>{y.is_active ? t.archives.active : t.archives.archived}</Badge>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      {data.users.length > 0 && (
        <Card>
          <CardHeader
            title={t.settings.usersTitle}
            description={t.settings.usersDesc}
            action={
              <Button size="sm" onClick={() => setUserOpen(true)}>
                <UserPlus className="size-3.5" /> {t.settings.addUser}
              </Button>
            }
          />
          <CardBody className="overflow-x-auto p-0">
            <table className="w-full min-w-[640px] text-start text-sm">
              <thead className="border-y border-border bg-secondary/50 text-xs font-semibold text-muted-foreground">
                <tr>
                  <th className="px-5 py-2.5 text-start">{t.members.colMember}</th>
                  <th className="px-5 py-2.5 text-start">{t.role}</th>
                  <th className="px-5 py-2.5 text-start">{t.status}</th>
                  <th className="px-5 py-2.5 text-start">—</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3">
                      <p className="font-bold">{u.name}</p>
                      <p className="text-xs text-muted-foreground" dir="ltr">{u.email}</p>
                    </td>
                    <td className="px-5 py-3"><Badge variant="info"><ShieldCheck className="size-3" /> {t.roles[u.role] || ROLE_LABELS[u.role]}</Badge></td>
                    <td className="px-5 py-3"><Badge variant={u.is_active ? "success" : "danger"}>{u.is_active ? t.archives.active : t.attendance.closed}</Badge></td>
                    <td className="px-5 py-3 text-xs text-muted-foreground">{u.last_login_at ? formatDateTime(u.last_login_at) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardBody>
        </Card>
      )}

      {data.auditLogs.length > 0 && (
        <Card>
          <CardHeader title={t.settings.auditTitle} description={t.settings.auditDesc} />
          <CardBody className="max-h-[340px] overflow-y-auto p-0">
            <ul className="divide-y divide-border">
              {data.auditLogs.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-foreground">{labelAudit(l.action, l.summary, locale)}</p>
                    <p className="text-muted-foreground">{l.actor_name} · <span className="font-mono" dir="ltr">{l.action}</span></p>
                  </div>
                  <span className="text-muted-foreground">{formatDateTime(l.created_at)}</span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      )}

      <Modal open={userOpen} onClose={() => setUserOpen(false)} title="Create authorized HR user">
        <form onSubmit={createUser} className="space-y-3.5">
          <Field label="Full name" required><Input required value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} /></Field>
          <Field label="Email" required><Input type="email" required value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} /></Field>
          <Field label="Temporary password" required><Input type="password" minLength={8} required value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Role">
              <Select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value as UserRole })}>
                <option value="member">HR Member</option>
                <option value="manager">HR Manager</option>
                <option value="admin">HR Administrator</option>
              </Select>
            </Field>
            <Field label="Title"><Input value={newUser.jobTitle} onChange={(e) => setNewUser({ ...newUser, jobTitle: e.target.value })} placeholder="e.g. Recruitment Officer" /></Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setUserOpen(false)}>Cancel</Button>
            <Button type="submit">Create user</Button>
          </div>
        </form>
      </Modal>

      <Modal open={yearOpen} onClose={() => setYearOpen(false)} title="Start new academic year" description="The current active year will be archived automatically with all history preserved.">
        <form onSubmit={transitionYear} className="space-y-3.5">
          <Field label="New academic year label" required><Input required value={newYear.newYearName} onChange={(e) => setNewYear({ ...newYear, newYearName: e.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Start date" required><Input type="date" required value={newYear.startsAt} onChange={(e) => setNewYear({ ...newYear, startsAt: e.target.value })} /></Field>
            <Field label="End date" required><Input type="date" required value={newYear.endsAt} onChange={(e) => setNewYear({ ...newYear, endsAt: e.target.value })} /></Field>
          </div>
          <Field label="Transition notes"><Input value={newYear.notes} onChange={(e) => setNewYear({ ...newYear, notes: e.target.value })} placeholder="e.g. Handover from 2026-2027 HR team" /></Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setYearOpen(false)}>Cancel</Button>
            <Button type="submit">Archive current & activate</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
