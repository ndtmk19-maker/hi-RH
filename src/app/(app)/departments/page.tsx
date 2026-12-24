"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/brand";
import { useI18n } from "@/components/i18n-provider";
import { labelDeptDesc, labelSubdivision } from "@/lib/i18n-labels";
import { Badge, Button, Card, CardBody, Field, Input, Modal, apiFetch } from "@/components/ui";
import { pct } from "@/lib/utils";

interface Department {
  id: string;
  code: string;
  name: string;
  colorHex: string;
  description: string | null;
  targetHeadcount: number;
  activeCount: number;
  probationCount: number;
  inactiveCount: number;
  attendanceRate: number | null;
  subdivisions: Array<{ id: string; name: string; memberCount: number }>;
}

export default function DepartmentsPage() {
  const { t, locale } = useI18n();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [editing, setEditing] = useState<Department | null>(null);
  const [newSub, setNewSub] = useState("");
  const [target, setTarget] = useState(15);

  const load = async () => {
    try {
      const data = await apiFetch<Department[]>("/api/departments");
      setDepartments(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load departments");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpdate = async () => {
    if (!editing) return;
    try {
      await apiFetch(`/api/departments/${editing.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          targetHeadcount: Number(target),
          ...(newSub.trim() ? { addSubdivision: newSub.trim() } : {}),
        }),
      });
      toast.success("Department updated");
      setEditing(null);
      setNewSub("");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.departments.title}
        description={t.departments.desc}
        watermark={locale === "ar" ? undefined : "Structure"}
      />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {departments.map((d) => {
          const fill = Math.min(100, pct(d.activeCount, d.targetHeadcount));
          return (
            <Card key={d.id} className="flex flex-col overflow-hidden">
              <div className="h-1.5 w-full" style={{ backgroundColor: d.colorHex }} />
              <CardBody className="flex flex-1 flex-col gap-4 pt-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="size-3 rounded-full ring-1 ring-black/15"
                        style={{ backgroundColor: d.colorHex }}
                      />
                      <span className="font-mono text-xs font-bold text-muted-foreground" dir="ltr">{d.code}</span>
                    </div>
                    <h2 className="mt-1 font-display text-lg font-extrabold text-foreground">
                      {t.departments.names[d.code] || d.name}
                    </h2>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditing(d);
                      setTarget(d.targetHeadcount);
                      setNewSub("");
                    }}
                  >
                    {t.edit}
                  </Button>
                </div>

                {d.description && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {labelDeptDesc(d.code, d.description, locale)}
                  </p>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-muted-foreground">{t.departments.staffingVsTarget}</span>
                    <span className="num font-bold text-foreground" dir="ltr">
                      {d.activeCount} / {d.targetHeadcount}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${fill}%`, backgroundColor: d.colorHex }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {d.probationCount > 0 && <Badge variant="info">{d.probationCount} {t.departments.probation}</Badge>}
                    {d.attendanceRate !== null && (
                      <Badge variant="success">{t.departments.attendance} {d.attendanceRate}%</Badge>
                    )}
                  </div>
                </div>

                <div className="mt-auto border-t border-border pt-3">
                  <p className="mb-2 text-[11px] font-semibold text-muted-foreground">
                    {t.departments.subdivisions} ({d.subdivisions.length})
                  </p>
                  <ul className="space-y-1.5">
                    {d.subdivisions.map((s) => (
                      <li key={s.id} className="flex items-center justify-between rounded-xl bg-background px-2.5 py-1.5 text-xs">
                        <span className="font-medium text-foreground">{labelSubdivision(s.name, locale)}</span>
                        <span className="num text-muted-foreground">{s.memberCount}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={`/members?departmentId=${d.id}`}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                  >
                    <Users className="size-3.5" /> {t.departments.viewMembers(d.code)}
                  </Link>
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `${t.edit} ${t.departments.names[editing.code] || editing.name}` : t.edit}
        description={locale === "ar" ? "تعديل العدد المستهدف أو إضافة فريق فرعي جديد." : "Update staffing target or add a new subdivision team."}
      >
        <div className="space-y-4">
          <Field label={locale === "ar" ? "العدد المستهدف للأعضاء" : "Target headcount"}>
            <Input type="number" min={1} max={200} value={target} onChange={(e) => setTarget(Number(e.target.value))} />
          </Field>
          <Field label={locale === "ar" ? "إضافة فريق فرعي (اختياري)" : "Add subdivision / team (optional)"}>
            <Input value={newSub} onChange={(e) => setNewSub(e.target.value)} placeholder={locale === "ar" ? "مثال: التواصل المجتمعي" : "e.g. Community Outreach"} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditing(null)}>{t.cancel}</Button>
            <Button onClick={handleUpdate}><Plus className="size-3.5" /> {t.saveChanges}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
