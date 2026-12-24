import { z } from "zod";
import { defineRoute, ok, parseBody } from "@/lib/api";
import { acknowledgeAlert, computeOperationalAlerts } from "@/lib/alerts";
import { logAudit } from "@/lib/domain";
import { LOCALE_COOKIE, type Locale } from "@/lib/i18n";

export const GET = defineRoute(["admin", "manager", "member"], async ({ req }) => {
  const cookieLocale = req.cookies.get(LOCALE_COOKIE)?.value;
  const locale: Locale = cookieLocale === "ar" ? "ar" : "en";
  const severity = req.nextUrl.searchParams.get("severity");
  let alerts = computeOperationalAlerts(locale);
  if (severity && ["high", "medium", "info"].includes(severity)) {
    alerts = alerts.filter((a) => a.severity === severity);
  }
  return ok(alerts, 200, {
    counts: {
      total: alerts.length,
      high: alerts.filter((a) => a.severity === "high").length,
      medium: alerts.filter((a) => a.severity === "medium").length,
      info: alerts.filter((a) => a.severity === "info").length,
    },
  });
});

const ackSchema = z.object({
  kind: z.string().min(1),
  entityType: z.string().min(1),
  entityId: z.string().min(1),
  title: z.string().min(1),
  message: z.string().min(1),
  severity: z.enum(["high", "medium", "info"]),
  status: z.enum(["snoozed", "resolved"]),
  snoozeDays: z.number().int().min(1).max(30).optional(),
});

export const POST = defineRoute(["admin", "manager", "member"], async ({ req, user }) => {
  const body = await parseBody(req, ackSchema);
  const id = acknowledgeAlert({ ...body, userId: user.id });
  logAudit({
    actor: user,
    action: `alert.${body.status}`,
    entityType: body.entityType,
    entityId: body.entityId,
    summary: `${user.name} marked alert "${body.title}" as ${body.status}.`,
  });
  return ok({ id, status: body.status });
});
