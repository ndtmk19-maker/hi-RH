import { z } from "zod";
import { defineRoute, ok, parseBody } from "@/lib/api";
import { getDb, withTransaction } from "@/db/client";
import { hashPassword } from "@/lib/auth";
import { logAudit } from "@/lib/domain";
import { getInitials, newId, safeJsonParse } from "@/lib/utils";
import { USER_ROLES } from "@/lib/constants";

export const GET = defineRoute(["admin", "manager", "member"], async ({ user }) => {
  const db = getDb();
  const profileRow = db.prepare(`SELECT value_json FROM system_settings WHERE key = 'club_profile'`).get() as { value_json: string } | undefined;
  const thresholdsRow = db.prepare(`SELECT value_json FROM system_settings WHERE key = 'alert_thresholds'`).get() as { value_json: string } | undefined;
  const academicYears = db.prepare(`SELECT * FROM academic_years ORDER BY starts_at DESC`).all();
  const users = user.role === "admin"
    ? db.prepare(`SELECT id, email, name, role, job_title, phone, avatar_initials, is_active, last_login_at, created_at FROM users ORDER BY role, name`).all()
    : [];
  const auditLogs = user.role !== "member"
    ? db.prepare(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 40`).all()
    : [];

  return ok({
    profile: safeJsonParse(profileRow?.value_json, { testMode: true }),
    thresholds: safeJsonParse(thresholdsRow?.value_json, { interviewGraceDays: 3, evaluationReminderDays: 5, attendanceMinRate: 70 }),
    academicYears,
    users,
    auditLogs,
  });
});

const settingsActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_profile"),
    testMode: z.boolean(),
    email: z.string().trim().email().optional(),
    phone: z.string().trim().max(40).optional(),
  }),
  z.object({
    action: z.literal("create_user"),
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email(),
    password: z.string().min(8, "Password must be at least 8 characters."),
    role: z.enum(USER_ROLES),
    jobTitle: z.string().trim().max(100).optional(),
  }),
  z.object({
    action: z.literal("toggle_user"),
    userId: z.string().min(1),
    isActive: z.boolean(),
  }),
  z.object({
    action: z.literal("transition_year"),
    newYearName: z.string().trim().min(4).max(30),
    startsAt: z.string().min(4),
    endsAt: z.string().min(4),
    notes: z.string().trim().max(300).optional(),
  }),
]);

export const POST = defineRoute(["admin"], async ({ req, user }) => {
  const body = await parseBody(req, settingsActionSchema);
  const db = getDb();

  if (body.action === "update_profile") {
    const prev = db.prepare(`SELECT value_json FROM system_settings WHERE key = 'club_profile'`).get() as { value_json: string } | undefined;
    const next = {
      ...safeJsonParse<Record<string, unknown>>(prev?.value_json, {}),
      testMode: body.testMode,
      ...(body.email ? { email: body.email } : {}),
      ...(body.phone ? { phone: body.phone } : {}),
    };
    db.prepare(`INSERT OR REPLACE INTO system_settings (key, value_json, updated_by, updated_at) VALUES ('club_profile', ?, ?, datetime('now'))`).run(
      JSON.stringify(next),
      user.id
    );
    logAudit({ actor: user, action: "settings.updated", entityType: "system_settings", entityId: "club_profile", summary: `Updated club settings (testMode=${body.testMode}).` });
    return ok(next);
  }

  if (body.action === "create_user") {
    const id = newId("usr");
    db.prepare(
      `INSERT INTO users (id, email, name, password_hash, role, job_title, avatar_initials, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
    ).run(id, body.email.toLowerCase(), body.name, hashPassword(body.password), body.role, body.jobTitle ?? null, getInitials(body.name));
    logAudit({ actor: user, action: "user.created", entityType: "user", entityId: id, summary: `Created authorized HR account for ${body.name} (${body.role}).` });
    return ok({ id }, 201);
  }

  if (body.action === "toggle_user") {
    db.prepare(`UPDATE users SET is_active = ?, updated_at = datetime('now') WHERE id = ?`).run(body.isActive ? 1 : 0, body.userId);
    if (!body.isActive) {
      db.prepare(`DELETE FROM sessions WHERE user_id = ?`).run(body.userId);
    }
    logAudit({ actor: user, action: "user.status_changed", entityType: "user", entityId: body.userId, summary: `${body.isActive ? "Enabled" : "Disabled"} HR account.` });
    return ok({ updated: true });
  }

  // Academic year archive & rollover transition
  const newYearId = withTransaction((tx) => {
    tx.prepare(`UPDATE academic_years SET is_active = 0, is_archived = 1, archived_at = ? WHERE is_active = 1`).run(
      new Date().toISOString()
    );
    const id = newId("ay");
    tx.prepare(
      `INSERT INTO academic_years (id, name, starts_at, ends_at, is_active, is_archived, notes)
       VALUES (?, ?, ?, ?, 1, 0, ?)`
    ).run(id, body.newYearName, body.startsAt, body.endsAt, body.notes ?? "New academic year mandate started.");
    return id;
  });
  logAudit({ actor: user, action: "academic_year.transitioned", entityType: "academic_year", entityId: newYearId, summary: `Archived previous year and activated ${body.newYearName}.` });
  return ok({ id: newYearId }, 201);
});
