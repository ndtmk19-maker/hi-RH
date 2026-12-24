import { z } from "zod";
import { defineRoute, ok, parseBody } from "@/lib/api";
import { getDb } from "@/db/client";
import { NotFoundError } from "@/lib/errors";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/lib/constants";
import { logAudit } from "@/lib/domain";

const patchSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  dueDate: z.string().nullable().optional(),
  assigneeUserId: z.string().nullable().optional(),
});

export const PATCH = defineRoute<{ id: string }>(["admin", "manager", "member"], async ({ req, user, params }) => {
  const body = await parseBody(req, patchSchema);
  const db = getDb();
  const prev = db.prepare(`SELECT id, title FROM tasks WHERE id = ?`).get(params.id) as { id: string; title: string } | undefined;
  if (!prev) throw new NotFoundError("Task not found.");

  const sets: string[] = ["updated_at = datetime('now')"];
  const vals: (string | null)[] = [];
  if (body.title !== undefined) { sets.push("title = ?"); vals.push(body.title); }
  if (body.status !== undefined) { sets.push("status = ?"); vals.push(body.status); }
  if (body.priority !== undefined) { sets.push("priority = ?"); vals.push(body.priority); }
  if (body.dueDate !== undefined) { sets.push("due_date = ?"); vals.push(body.dueDate); }
  if (body.assigneeUserId !== undefined) { sets.push("assignee_user_id = ?"); vals.push(body.assigneeUserId); }

  db.prepare(`UPDATE tasks SET ${sets.join(", ")} WHERE id = ?`).run(...vals, params.id);
  logAudit({ actor: user, action: "task.updated", entityType: "task", entityId: params.id, summary: `Updated task "${prev.title}"${body.status ? ` → ${body.status}` : ""}.` });
  return ok({ id: params.id, updated: true });
});

export const DELETE = defineRoute<{ id: string }>(["admin", "manager", "member"], async ({ user, params }) => {
  const db = getDb();
  const prev = db.prepare(`SELECT title FROM tasks WHERE id = ?`).get(params.id) as { title: string } | undefined;
  if (!prev) throw new NotFoundError("Task not found.");
  db.prepare(`DELETE FROM tasks WHERE id = ?`).run(params.id);
  logAudit({ actor: user, action: "task.deleted", entityType: "task", entityId: params.id, summary: `Deleted task "${prev.title}".` });
  return ok({ id: params.id, deleted: true });
});
