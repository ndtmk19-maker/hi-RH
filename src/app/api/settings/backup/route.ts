import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { defineRoute } from "@/lib/api";
import { getDb, getDbPath } from "@/db/client";
import { logAudit } from "@/lib/domain";

/**
 * Generates a full consistent JSON backup snapshot of all HOI-HR records (excluding password hashes & session tokens).
 * Accessible exclusively to HR Administrators.
 */
export const GET = defineRoute(["admin"], async ({ user }) => {
  const db = getDb();
  const safeTables = [
    "academic_years",
    "departments",
    "subdivisions",
    "members",
    "member_timeline",
    "activities",
    "tasks",
    "recruitment_campaigns",
    "candidates",
    "interview_binomes",
    "interviews",
    "attendance_sessions",
    "attendance_records",
    "reports",
    "report_templates",
    "evaluation_campaigns",
    "evaluations",
    "alerts",
    "system_settings",
  ];

  const payload: Record<string, unknown> = {
    exportedAt: new Date().toISOString(),
    exportedBy: user.email,
    schemaVersion: "1.0.0",
    source: "House of Ideas HR Management System",
  };
  for (const t of safeTables) {
    payload[t] = db.prepare(`SELECT * FROM ${t}`).all();
  }

  // Also persist a timestamped copy inside data/backups/
  try {
    const backupDir = path.join(path.dirname(getDbPath()), "backups");
    fs.mkdirSync(backupDir, { recursive: true });
    const file = path.join(backupDir, `hoi-hr-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
    fs.writeFileSync(file, JSON.stringify(payload, null, 2), "utf8");
  } catch {
    // Non-fatal if read-only deployment filesystem
  }

  logAudit({ actor: user, action: "system.backup_exported", entityType: "system", summary: `Exported complete HOI-HR backup JSON.` });

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="HOI-HR-Backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
});
