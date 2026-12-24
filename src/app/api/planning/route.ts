import { z } from "zod";
import { created, defineRoute, ok, parseBody } from "@/lib/api";
import { getDb } from "@/db/client";
import { getActiveAcademicYearId, logAudit } from "@/lib/domain";
import { newId } from "@/lib/utils";
import { ACTIVITY_TYPES, TASK_CATEGORIES, TASK_PRIORITIES, TASK_STATUSES } from "@/lib/constants";

export const GET = defineRoute(["admin", "manager", "member"], async () => {
  const db = getDb();
  const activities = db
    .prepare(
      `SELECT a.*, d.code AS dept_code, d.name AS dept_name, d.color_hex AS dept_color,
              u.name AS organizer_name,
              (SELECT s.id FROM attendance_sessions s WHERE s.activity_id = a.id LIMIT 1) AS session_id
       FROM activities a
       LEFT JOIN departments d ON d.id = a.department_id
       LEFT JOIN users u ON u.id = a.organizer_user_id
       ORDER BY a.starts_at ASC`
    )
    .all();

  const tasks = db
    .prepare(
      `SELECT t.*, d.code AS dept_code, d.color_hex AS dept_color,
              u.name AS assignee_name, a.title AS activity_title
       FROM tasks t
       LEFT JOIN departments d ON d.id = t.department_id
       LEFT JOIN users u ON u.id = t.assignee_user_id
       LEFT JOIN activities a ON a.id = t.activity_id
       ORDER BY
         CASE t.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
         COALESCE(t.due_date, '9999-12-31') ASC`
    )
    .all();

  const users = db.prepare(`SELECT id, name, role FROM users WHERE is_active = 1 ORDER BY name`).all();

  return ok({ activities, tasks, users });
});

const createActivitySchema = z.object({
  kind: z.literal("activity"),
  title: z.string().trim().min(2).max(140),
  type: z.enum(ACTIVITY_TYPES).default("meeting"),
  description: z.string().trim().max(600).optional(),
  location: z.string().trim().max(120).optional(),
  startsAt: z.string().min(4),
  endsAt: z.string().optional().nullable(),
  departmentId: z.string().optional().nullable(),
  createAttendanceSession: z.boolean().optional(),
});

const createTaskSchema = z.object({
  kind: z.literal("task"),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(600).optional(),
  category: z.enum(TASK_CATEGORIES).default("general"),
  priority: z.enum(TASK_PRIORITIES).default("medium"),
  status: z.enum(TASK_STATUSES).default("todo"),
  dueDate: z.string().optional().nullable(),
  assigneeUserId: z.string().optional().nullable(),
  departmentId: z.string().optional().nullable(),
  activityId: z.string().optional().nullable(),
  recurrence: z.enum(["none", "weekly", "monthly"]).default("none"),
});

export const POST = defineRoute(["admin", "manager", "member"], async ({ req, user }) => {
  const body = await parseBody(req, z.discriminatedUnion("kind", [createActivitySchema, createTaskSchema]));
  const db = getDb();
  const yearId = getActiveAcademicYearId();

  if (body.kind === "activity") {
    const id = newId("act");
    db.prepare(
      `INSERT INTO activities (id, title, type, description, location, starts_at, ends_at, department_id, academic_year_id, organizer_user_id, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'planned')`
    ).run(
      id,
      body.title,
      body.type,
      body.description ?? null,
      body.location ?? null,
      body.startsAt,
      body.endsAt || null,
      body.departmentId || null,
      yearId,
      user.id
    );

    let sessionId: string | null = null;
    if (body.createAttendanceSession) {
      sessionId = newId("att");
      const sType = ["meeting", "workshop", "training", "event", "department_meeting"].includes(body.type)
        ? body.type
        : "meeting";
      db.prepare(
        `INSERT INTO attendance_sessions (id, activity_id, title, type, department_id, academic_year_id, session_date, is_active, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
      ).run(sessionId, id, body.title, sType, body.departmentId || null, yearId, body.startsAt.slice(0, 10), user.id);
    }

    logAudit({
      actor: user,
      action: "activity.created",
      entityType: "activity",
      entityId: id,
      summary: `Scheduled ${body.type.replace("_", " ")}: "${body.title}".`,
    });
    return created({ id, sessionId });
  }

  const id = newId("tsk");
  db.prepare(
    `INSERT INTO tasks (id, title, description, category, priority, status, due_date, assignee_user_id, department_id, activity_id, recurrence, academic_year_id, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    body.title,
    body.description ?? null,
    body.category,
    body.priority,
    body.status,
    body.dueDate || null,
    body.assigneeUserId || null,
    body.departmentId || null,
    body.activityId || null,
    body.recurrence,
    yearId,
    user.id
  );
  logAudit({
    actor: user,
    action: "task.created",
    entityType: "task",
    entityId: id,
    summary: `Created task "${body.title}".`,
  });
  return created({ id });
});
