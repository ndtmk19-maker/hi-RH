"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BellOff, CheckCircle2, Clock } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/brand";
import { useI18n } from "@/components/i18n-provider";
import { Badge, Button, Card, EmptyState, TabsBar, apiFetch } from "@/components/ui";
import type { DerivedAlertItem } from "@/lib/alerts";

export default function AlertsPage() {
  const { t, locale } = useI18n();
  const [alerts, setAlerts] = useState<DerivedAlertItem[]>([]);
  const [filter, setFilter] = useState<"all" | "high" | "medium" | "info">("all");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<DerivedAlertItem[]>("/api/alerts");
      setAlerts(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load alerts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [locale]);

  const act = async (a: DerivedAlertItem, status: "snoozed" | "resolved") => {
    try {
      await apiFetch("/api/alerts", {
        method: "POST",
        body: JSON.stringify({
          kind: a.kind,
          entityType: a.entityType,
          entityId: a.entityId,
          title: a.title,
          message: a.message,
          severity: a.severity,
          status,
          snoozeDays: 3,
        }),
      });
      toast.success(status === "resolved" ? "Alert resolved" : "Snoozed for 3 days");
      setAlerts((prev) => prev.filter((x) => x.id !== a.id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    }
  };

  const shown = filter === "all" ? alerts : alerts.filter((a) => a.severity === filter);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.alerts.title}
        description={t.alerts.desc}
        watermark={locale === "ar" ? undefined : "Alerts"}
      />

      <TabsBar
        value={filter}
        onChange={setFilter}
        tabs={[
          { value: "all", label: t.alerts.allOpen, count: alerts.length },
          { value: "high", label: t.alerts.high, count: alerts.filter((a) => a.severity === "high").length },
          { value: "medium", label: t.alerts.medium, count: alerts.filter((a) => a.severity === "medium").length },
          { value: "info", label: t.alerts.info, count: alerts.filter((a) => a.severity === "info").length },
        ]}
      />

      {loading ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">{t.alerts.checking}</Card>
      ) : shown.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="size-6" />}
          title={t.allClear}
          description={t.alerts.emptyDesc}
        />
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {shown.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      a.severity === "high" ? "danger" : a.severity === "medium" ? "warning" : "info"
                    }
                  >
                    {t.alerts.severityLabels[a.severity]}
                  </Badge>
                  <p className="font-display text-sm font-bold text-foreground">{a.title}</p>
                </div>
                <p className="text-sm text-muted-foreground">{a.message}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link href={a.targetUrl}>
                  <Button size="sm" variant="soft">
                    {t.open} <ArrowUpRight className="size-3.5 rtl:rotate-90" />
                  </Button>
                </Link>
                <Button size="sm" variant="outline" onClick={() => act(a, "snoozed")}>
                  <Clock className="size-3.5" /> {t.alerts.snooze}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => act(a, "resolved")}>
                  <BellOff className="size-3.5" /> {t.alerts.resolve}
                </Button>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
