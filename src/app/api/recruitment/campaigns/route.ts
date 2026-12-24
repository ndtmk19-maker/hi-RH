import { z } from "zod";
import { created, defineRoute, ok, parseBody } from "@/lib/api";
import { getDb } from "@/db/client";
import { getActiveAcademicYearId, logAudit } from "@/lib/domain";
import { newId, slugify } from "@/lib/utils";

const createCampaignSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(500).optional(),
  opensAt: z.string().optional(),
  closesAt: z.string().optional(),
  status: z.enum(["draft", "open", "closed", "archived"]).default("open"),
  testMode: z.boolean().default(false),
});

export const POST = defineRoute(["admin", "manager"], async ({ req, user }) => {
  const body = await parseBody(req, createCampaignSchema);
  const db = getDb();
  const id = newId("cmp");
  const baseSlug = slugify(body.title) || "recruitment";
  const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
  const yearId = getActiveAcademicYearId();

  db.prepare(
    `INSERT INTO recruitment_campaigns (id, slug, title, description, academic_year_id, opens_at, closes_at, status, test_mode, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, slug, body.title, body.description ?? null, yearId, body.opensAt ?? null, body.closesAt ?? null, body.status, body.testMode ? 1 : 0, user.id);

  logAudit({ actor: user, action: "recruitment.campaign_created", entityType: "recruitment_campaign", entityId: id, summary: `Created recruitment campaign "${body.title}".` });
  return created({ id, slug });
});

const patchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["draft", "open", "closed", "archived"]).optional(),
  testMode: z.boolean().optional(),
});

export const PATCH = defineRoute(["admin", "manager"], async ({ req, user }) => {
  const body = await parseBody(req, patchSchema);
  const db = getDb();
  const sets: string[] = ["updated_at = datetime('now')"];
  const vals: (string | number)[] = [];
  if (body.status) { sets.push("status = ?"); vals.push(body.status); }
  if (body.testMode !== undefined) { sets.push("test_mode = ?"); vals.push(body.testMode ? 1 : 0); }
  db.prepare(`UPDATE recruitment_campaigns SET ${sets.join(", ")} WHERE id = ?`).run(...vals, body.id);
  logAudit({ actor: user, action: "recruitment.campaign_updated", entityType: "recruitment_campaign", entityId: body.id, summary: `Updated recruitment campaign settings.` });
  return ok({ id: body.id, updated: true });
});
