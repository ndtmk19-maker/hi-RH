import React from "react";
import { requirePageUser } from "@/lib/auth";
import { getDb } from "@/db/client";
import { runSeed } from "@/db/seed";
import { computeOperationalAlerts } from "@/lib/alerts";
import { safeJsonParse } from "@/lib/utils";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function ProtectedAppLayout({ children }: { children: React.ReactNode }) {
  runSeed();
  const user = await requirePageUser();
  const db = getDb();
  const alerts = computeOperationalAlerts();
  const activeYear = db
    .prepare(`SELECT name FROM academic_years WHERE is_active = 1 ORDER BY starts_at DESC LIMIT 1`)
    .get() as { name: string } | undefined;
  const profileRow = db
    .prepare(`SELECT value_json FROM system_settings WHERE key = 'club_profile'`)
    .get() as { value_json: string } | undefined;
  const profile = safeJsonParse<{ testMode?: boolean }>(profileRow?.value_json, { testMode: true });

  return (
    <AppShell
      user={user}
      initialMeta={{
        alertCount: alerts.length,
        highAlertCount: alerts.filter((a) => a.severity === "high").length,
        activeYear: activeYear?.name || "2026-2027",
        testMode: Boolean(profile.testMode),
      }}
    >
      {children}
    </AppShell>
  );
}
