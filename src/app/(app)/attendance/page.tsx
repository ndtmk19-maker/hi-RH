"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus, QrCode } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/brand";
import { useI18n } from "@/components/i18n-provider";
import { ACTIVITY_TYPE_LABELS } from "@/lib/i18n-labels";
import {
  Badge,
  Button,
  Card,
  CardBody,
  DeptChip,
  Field,
  Input,
  Modal,
  Select,
  apiFetch,
} from "@/components/ui";
import { formatShortDate } from "@/lib/utils";

interface Session {
  id: string;
  title: string;
  type: string;
  session_date: string;
  is_active: number;
  dept_code: string | null;
  dept_color: string | null;
  present_count: number;
  late_count: number;
  justified_count: number;
  absent_count: number;
  total_recorded: number;
}

export default function AttendancePage() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [totalActive, setTotalActive] = useState(0);
  const [departments, setDepartments] = useState<Array<{ id: string; name: string }>>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    type: "meeting",
    departmentId: "",
    sessionDate: new Date().toISOString().slice(0, 10),
    notes: "",
  });

  const load = async () => {
    try {
      const [att, depts] = await Promise.all([
        apiFetch<{ sessions: Session[]; totalActiveMembers: number }>("/api/attendance"),
        apiFetch<Array<{ id: string; name: string }>>("/api/departments"),
      ]);
      setSessions(att.sessions);
      setTotalActive(att.totalActiveMembers);
      setDepartments(depts);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load attendance sessions");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createSession = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ id: string }>("/api/attendance", {
        method: "POST",
        body: JSON.stringify({ ...form, departmentId: form.departmentId || null }),
      });
      toast.success("Attendance session opened");
      setOpen(false);
      router.push(`/attendance/${res.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create session");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.attendance.title}
        description={t.attendance.desc}
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="size-3.5" /> {t.attendance.openSession}
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {sessions.map((s) => (
          <Card key={s.id} className="flex flex-col p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={s.is_active ? "success" : "neutral"}>
                    {s.is_active ? t.attendance.openForScans : t.attendance.closed}
                  </Badge>
                  <Badge variant="info">{ACTIVITY_TYPE_LABELS[locale][s.type] || s.type.replace("_", " ")}</Badge>
                  {s.dept_code && s.dept_color && <DeptChip code={s.dept_code} colorHex={s.dept_color} />}
                </div>
                <h2 className="mt-2 font-display text-lg font-bold text-foreground">{s.title}</h2>
                <p className="text-xs text-muted-foreground">{formatShortDate(s.session_date)}</p>
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                <QrCode className="size-5" />
              </span>
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2 rounded-[14px] bg-background p-3 text-center text-xs">
              <div><p className="num font-display text-base font-extrabold text-success">{s.present_count}</p><p className="text-muted-foreground">{t.attendance.present}</p></div>
              <div><p className="num font-display text-base font-extrabold text-warning">{s.late_count}</p><p className="text-muted-foreground">{t.attendance.late}</p></div>
              <div><p className="num font-display text-base font-extrabold text-info">{s.justified_count}</p><p className="text-muted-foreground">{t.attendance.justified}</p></div>
              <div><p className="num font-display text-base font-extrabold text-danger">{s.absent_count}</p><p className="text-muted-foreground">{t.attendance.absent}</p></div>
            </div>

            <CardBody className="mt-4 flex items-center justify-between px-0 pb-0">
              <span className="num text-xs text-muted-foreground">
                {s.total_recorded}{!s.dept_code ? ` / ${totalActive}` : ""}
              </span>
              <Link href={`/attendance/${s.id}`}>
                <Button size="sm" variant={s.is_active ? "primary" : "outline"}>
                  {s.is_active ? t.attendance.scanQr : t.attendance.viewLog} <ArrowRight className="size-3.5 rtl:rotate-180" />
                </Button>
              </Link>
            </CardBody>
          </Card>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Open attendance session">
        <form onSubmit={createSession} className="space-y-3.5">
          <Field label="Session title" required>
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. January General Assembly" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Type">
              <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="meeting">Meeting</option>
                <option value="workshop">Workshop</option>
                <option value="training">Training</option>
                <option value="event">Event</option>
                <option value="department_meeting">Department meeting</option>
              </Select>
            </Field>
            <Field label="Date" required>
              <Input type="date" required value={form.sessionDate} onChange={(e) => setForm({ ...form, sessionDate: e.target.value })} />
            </Field>
          </div>
          <Field label="Scope / department">
            <Select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
              <option value="">All club members</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Create & open scanner</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
