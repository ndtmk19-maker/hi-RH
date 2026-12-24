"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Archive, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/brand";
import { useI18n } from "@/components/i18n-provider";
import { Badge, Button, Card, CardBody, CardHeader, DeptChip, EmptyState, apiFetch } from "@/components/ui";
import { formatShortDate } from "@/lib/utils";

interface ArchivedMember {
  id: string;
  memberCode: string;
  fullName: string;
  deptCode: string;
  deptColor: string;
  roleTitle: string;
  status: string;
  academicYear: string;
  joinedAt: string;
}

interface AcademicYear {
  id: string;
  name: string;
  starts_at: string;
  ends_at: string;
  is_active: number;
  is_archived: number;
  notes: string | null;
}

export default function ArchivesPage() {
  const { t, locale } = useI18n();
  const [members, setMembers] = useState<ArchivedMember[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);

  const load = async () => {
    try {
      const [m, s] = await Promise.all([
        apiFetch<ArchivedMember[]>("/api/members?archived=true"),
        apiFetch<{ academicYears: AcademicYear[] }>("/api/settings"),
      ]);
      setMembers(m);
      setYears(s.academicYears);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
  }, []);

  const restore = async (id: string) => {
    try {
      await apiFetch(`/api/members/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ isArchived: false, status: "active" }),
      });
      toast.success("Member restored to active directory");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not restore");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.archives.title}
        description={t.archives.desc}
        watermark={locale === "ar" ? undefined : "Archives"}
      />

      <Card>
        <CardHeader title={t.archives.yearsTitle} description={t.archives.yearsDesc} />
        <CardBody className="grid gap-3 md:grid-cols-2">
          {years.map((y) => (
            <div key={y.id} className="rounded-[14px] border border-border bg-background p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-base font-extrabold text-foreground" dir="ltr">{y.name}</p>
                <Badge variant={y.is_active ? "success" : "neutral"}>
                  {y.is_active ? t.archives.active : t.archives.archived}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground" dir="ltr">
                {formatShortDate(y.starts_at)} → {formatShortDate(y.ends_at)}
              </p>
              {y.notes && <p className="mt-1.5 text-xs text-foreground/80">{y.notes}</p>}
            </div>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={t.archives.membersTitle} description={t.archives.membersDesc} />
        <CardBody>
          {members.length === 0 ? (
            <EmptyState
              icon={<Archive className="size-6" />}
              title={t.archives.emptyTitle}
              description={t.archives.emptyDesc}
            />
          ) : (
            <div className="divide-y divide-border">
              {members.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <Link href={`/members/${m.id}`} className="font-bold text-foreground hover:text-primary">
                      {m.fullName}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono" dir="ltr">{m.memberCode}</span> · {m.roleTitle} · {m.academicYear}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <DeptChip code={m.deptCode} colorHex={m.deptColor} />
                    <Badge variant="neutral">{t.members.statuses[m.status] || m.status}</Badge>
                    <Button size="sm" variant="outline" onClick={() => restore(m.id)}>
                      <RotateCcw className="size-3.5" /> {t.restore}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
