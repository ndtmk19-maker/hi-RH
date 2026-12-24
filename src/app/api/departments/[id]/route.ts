import { z } from "zod";
import { defineRoute, ok, parseBody } from "@/lib/api";
import { getDb } from "@/db/client";
import { NotFoundError } from "@/lib/errors";
import { logAudit } from "@/lib/domain";
import { newId } from "@/lib/utils";

const patchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  description: z.string().trim().max(300).nullable().optional(),
  targetHeadcount: z.number().int().min(1).max(200).optional(),
  addSubdivision: z.string().trim().min(2).max(80).optional(),
  removeSubdivisionId: z.string().optional(),
});

export const PATCH = defineRoute<{ id: string }>(["admin", "manager"], async ({ req, user, params }) => {
  const body = await parseBody(req, patchSchema);
  const db = getDb();
  const dept = db.prepare(`SELECT id, name FROM departments WHERE id = ?`).get(params.id) as
    | { id: string; name: string }
    | undefined;
  if (!dept) throw new NotFoundError("Department not found.");

  if (body.name !== undefined || body.colorHex !== undefined || body.description !== undefined || body.targetHeadcount !== undefined) {
    const sets: string[] = ["updated_at = datetime('now')"];
    const vals: (string | number | null)[] = [];
    if (body.name !== undefined) { sets.push("name = ?"); vals.push(body.name); }
    if (body.colorHex !== undefined) { sets.push("color_hex = ?"); vals.push(body.colorHex); }
    if (body.description !== undefined) { sets.push("description = ?"); vals.push(body.description); }
    if (body.targetHeadcount !== undefined) { sets.push("target_headcount = ?"); vals.push(body.targetHeadcount); }
    db.prepare(`UPDATE departments SET ${sets.join(", ")} WHERE id = ?`).run(...vals, params.id);
  }

  if (body.addSubdivision) {
    const maxS = Number(
      (db.prepare(`SELECT COALESCE(MAX(sort_order), 0) AS m FROM subdivisions WHERE department_id = ?`).get(params.id) as { m: number }).m
    );
    db.prepare(`INSERT OR IGNORE INTO subdivisions (id, department_id, name, sort_order) VALUES (?, ?, ?, ?)`).run(
      newId("sub"),
      params.id,
      body.addSubdivision,
      maxS + 1
    );
  }

  if (body.removeSubdivisionId) {
    db.prepare(`DELETE FROM subdivisions WHERE id = ? AND department_id = ?`).run(
      body.removeSubdivisionId,
      params.id
    );
  }

  logAudit({
    actor: user,
    action: "department.updated",
    entityType: "department",
    entityId: params.id,
    summary: `Updated department ${dept.name}.`,
  });

  return ok({ id: params.id, updated: true });
});
