import { defineRoute, ok } from "@/lib/api";
import { getDb } from "@/db/client";
import { computeOperationalAlerts } from "@/lib/alerts";
import { safeJsonParse } from "@/lib/utils";

export const GET = defineRoute(["admin", "manager", "member"], async () => {
  const db = getDb();
  const alerts = computeOperationalAlerts();
  const activeYear = db
    .prepare(`SELECT name FROM academic_years WHERE is_active = 1 ORDER BY starts_at DESC LIMIT 1`)
    .get() as { name: string } | undefined;
  const profileRow = db
    .prepare(`SELECT value_json FROM system_settings WHERE key = 'club_profile'`)
    .get() as { value_json: string } | undefined;
  const profile = safeJsonParse<{ testMode?: boolean }>(profileRow?.value_json, { testMode: true });

  return ok({
    alertCount: alerts.length,
    highAlertCount: alerts.filter((a) => a.severity === "high").length,
    activeYear: activeYear?.name || "2026-2027",
    testMode: Boolean(profile.testMode),
  });
});
