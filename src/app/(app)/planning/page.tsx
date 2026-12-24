"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, CheckCircle2, Circle, Clock, Plus, QrCode, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/brand";
import { useI18n } from "@/components/i18n-provider";
import {
  ACTIVITY_TYPE_LABELS,
  RECURRENCE_LABELS,
  TASK_CATEGORY_LABELS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
} from "@/lib/i18n-labels";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DeptChip,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  TabsBar,
  Textarea,
  apiFetch,
} from "@/components/ui";
import {
  ACTIVITY_TYPES,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type ActivityType,
  type TaskCategory,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/constants";
import { formatDateTime, formatShortDate } from "@/lib/utils";

interface Activity {
  id: string;
  title: string;
  type: ActivityType;
  description: string | null;
  location: string | null;
  starts_at: string;
  dept_code: string | null;
  dept_color: string | null;
  organizer_name: string | null;
  status: string;
  session_id: string | null;
}

interface Task {
  id: string;
  title: string;
  description: string | null;
  category: TaskCategory;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  assignee_name: string | null;
  dept_code: string | null;
  dept_color: string | null;
  recurrence: string;
}

export default function PlanningPage() {
  const { t, locale } = useI18n();
  const [tab, setTab] = useState<"tasks" | "board" | "calendar">("tasks");
  const [activities, setActivities] = useState<Activity[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<Array<{ id: string; name: string }>>([]);
  const [departments, setDepartments] = useState<Array<{ id: string; code: string; name: string }>>([]);
  const [modalMode, setModalMode] = useState<"task" | "activity" | null>(null);
  const [saving, setSaving] = useState(false);

  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    category: "general" as TaskCategory,
    priority: "medium" as TaskPriority,
    dueDate: "",
    assigneeUserId: "",
    departmentId: "",
    recurrence: "none" as "none" | "weekly" | "monthly",
  });

  const [actForm, setActForm] = useState({
    title: "",
    type: "meeting" as ActivityType,
    location: "",
    startsAt: "2026-12-27T14:00",
    departmentId: "",
    description: "",
    createAttendanceSession: true,
  });

  const load = async () => {
    try {
      const [p, d] = await Promise.all([
        apiFetch<{ activities: Activity[]; tasks: Task[]; users: Array<{ id: string; name: string }> }>("/api/planning"),
        apiFetch<Array<{ id: string; code: string; name: string }>>("/api/departments"),
      ]);
      setActivities(p.activities);
      setTasks(p.tasks);
      setUsers(p.users);
      setDepartments(d);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load planning");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/planning", {
        method: "POST",
        body: JSON.stringify({
          kind: "task",
          ...taskForm,
          assigneeUserId: taskForm.assigneeUserId || null,
          departmentId: taskForm.departmentId || null,
          dueDate: taskForm.dueDate || null,
        }),
      });
      toast.success("Task added");
      setModalMode(null);
      setTaskForm({ ...taskForm, title: "", description: "", dueDate: "" });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create task");
    } finally {
      setSaving(false);
    }
  };

  const createActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/planning", {
        method: "POST",
        body: JSON.stringify({
          kind: "activity",
          ...actForm,
          departmentId: actForm.departmentId || null,
        }),
      });
      toast.success(
        actForm.createAttendanceSession
          ? "Activity scheduled with linked QR attendance session"
          : "Activity scheduled"
      );
      setModalMode(null);
      setActForm({ ...actForm, title: "", location: "", description: "" });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not schedule activity");
    } finally {
      setSaving(false);
    }
  };

  const updateTaskStatus = async (id: string, status: TaskStatus) => {
    try {
      await apiFetch(`/api/planning/tasks/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  const deleteTask = async (id: string) => {
    try {
      await apiFetch(`/api/planning/tasks/${id}`, { method: "DELETE" });
      setTasks((prev) => prev.filter((t) => t.id !== id));
      toast.success("Task removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.planning.title}
        description={t.planning.desc}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalMode("activity")}>
              <CalendarDays className="size-3.5" /> {t.planning.scheduleActivity}
            </Button>
            <Button size="sm" onClick={() => setModalMode("task")}>
              <Plus className="size-3.5" /> {t.planning.newTask}
            </Button>
          </>
        }
      />

      <TabsBar
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "tasks", label: t.planning.tabTasks, count: tasks.filter((t) => t.status !== "done").length },
          { value: "board", label: t.planning.tabBoard },
          { value: "calendar", label: t.planning.tabCalendar, count: activities.length },
        ]}
      />

      {tab === "tasks" && (
        <Card className="overflow-hidden">
          {tasks.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="size-6" />}
              title="No tasks yet"
              description="Create your first HR task to coordinate upcoming activities."
              className="m-5"
            />
          ) : (
            <div className="divide-y divide-border">
              {tasks.map((t) => {
                const overdue = t.status !== "done" && t.due_date && t.due_date < today;
                return (
                  <div key={t.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 hover:bg-accent/35">
                    <button
                      type="button"
                      onClick={() => updateTaskStatus(t.id, t.status === "done" ? "todo" : "done")}
                      className="shrink-0 text-primary cursor-pointer"
                      aria-label="Toggle task done"
                    >
                      {t.status === "done" ? (
                        <CheckCircle2 className="size-5 text-success" />
                      ) : (
                        <Circle className="size-5 text-muted-foreground" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-bold ${t.status === "done" ? "line-through text-muted-foreground" : "text-foreground"}`}>
                        {t.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {TASK_CATEGORY_LABELS[locale][t.category] || t.category}
                        {t.assignee_name ? ` · ${t.assignee_name}` : ` · ${locale === "ar" ? "غير مسند" : "Unassigned"}`}
                        {t.recurrence !== "none" ? ` · ${RECURRENCE_LABELS[locale][t.recurrence] || t.recurrence}` : ""}
                      </p>
                    </div>
                    {t.dept_code && t.dept_color && <DeptChip code={t.dept_code} colorHex={t.dept_color} />}
                    <Badge variant={t.priority === "high" ? "danger" : t.priority === "medium" ? "warning" : "neutral"}>
                      {TASK_PRIORITY_LABELS[locale][t.priority] || t.priority}
                    </Badge>
                    {t.due_date && (
                      <span className={`num inline-flex items-center gap-1 text-xs font-semibold ${overdue ? "text-danger" : "text-muted-foreground"}`} dir="ltr">
                        <Clock className="size-3.5" />
                        {formatShortDate(t.due_date)}
                      </span>
                    )}
                    <Select
                      value={t.status}
                      onChange={(e) => updateTaskStatus(t.id, e.target.value as TaskStatus)}
                      className="h-8 w-auto min-w-[126px] text-xs"
                    >
                      {TASK_STATUSES.map((s) => (
                        <option key={s} value={s}>{TASK_STATUS_LABELS[locale][s] || s}</option>
                      ))}
                    </Select>
                    <button
                      type="button"
                      onClick={() => deleteTask(t.id)}
                      className="rounded-full p-1.5 text-muted-foreground hover:bg-danger-soft hover:text-danger cursor-pointer"
                      aria-label="Delete task"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {tab === "board" && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {TASK_STATUSES.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col);
            return (
              <Card key={col} className="p-3.5">
                <div className="mb-3 flex items-center justify-between px-1">
                  <p className="font-display text-sm font-bold text-foreground">
                    {TASK_STATUS_LABELS[locale][col] || col}
                  </p>
                  <span className="num rounded-full bg-secondary px-2 py-0.5 text-xs font-bold">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((t) => (
                    <div key={t.id} className="rounded-[14px] border border-border bg-background p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={t.priority === "high" ? "danger" : t.priority === "medium" ? "warning" : "neutral"}>
                          {TASK_PRIORITY_LABELS[locale][t.priority] || t.priority}
                        </Badge>
                        {t.dept_code && t.dept_color && <DeptChip code={t.dept_code} colorHex={t.dept_color} />}
                      </div>
                      <p className="text-xs font-bold leading-snug text-foreground">{t.title}</p>
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>{t.assignee_name || (locale === "ar" ? "غير مسند" : "Unassigned")}</span>
                        <span dir="ltr">{t.due_date ? formatShortDate(t.due_date) : ""}</span>
                      </div>
                      <Select
                        value={t.status}
                        onChange={(e) => updateTaskStatus(t.id, e.target.value as TaskStatus)}
                        className="h-7 text-[11px]"
                      >
                        {TASK_STATUSES.map((s) => (
                          <option key={s} value={s}>{TASK_STATUS_LABELS[locale][s] || s}</option>
                        ))}
                      </Select>
                    </div>
                  ))}
                  {colTasks.length === 0 && (
                    <p className="rounded-[12px] border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                      {locale === "ar" ? "فارغ" : "Empty"}
                    </p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === "calendar" && (
        <div className="grid gap-4 md:grid-cols-2">
          {activities.map((a) => (
            <Card key={a.id} className="flex flex-col">
              <CardHeader
                title={a.title}
                description={`${formatDateTime(a.starts_at)}${a.location ? ` · ${a.location}` : ""}`}
                action={<Badge variant={a.status === "completed" ? "success" : "info"}>{ACTIVITY_TYPE_LABELS[locale][a.type] || a.type.replace("_", " ")}</Badge>}
              />
              <CardBody className="flex flex-1 flex-col gap-3">
                {a.description && <p className="text-xs text-muted-foreground">{a.description}</p>}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex items-center gap-2">
                    {a.dept_code && a.dept_color && <DeptChip code={a.dept_code} colorHex={a.dept_color} />}
                    <span className="text-[11px] text-muted-foreground">
                      {a.organizer_name ? `Organizer: ${a.organizer_name}` : ""}
                    </span>
                  </div>
                  {a.session_id && (
                    <Link href={`/attendance/${a.session_id}`}>
                      <Button size="sm" variant="soft">
                        <QrCode className="size-3.5" /> Attendance session
                      </Button>
                    </Link>
                  )}
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      {/* New Task Modal */}
      <Modal open={modalMode === "task"} onClose={() => setModalMode(null)} title="Create HR task">
        <form onSubmit={createTask} className="space-y-3.5">
          <Field label="Title" required>
            <Input required value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Category">
              <Select value={taskForm.category} onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value as TaskCategory })}>
                {TASK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Priority">
              <Select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as TaskPriority })}>
                {TASK_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </Select>
            </Field>
            <Field label="Due date">
              <Input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
            </Field>
            <Field label="Assignee">
              <Select value={taskForm.assigneeUserId} onChange={(e) => setTaskForm({ ...taskForm, assigneeUserId: e.target.value })}>
                <option value="">Unassigned</option>
                {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </Select>
            </Field>
            <Field label="Department (optional)">
              <Select value={taskForm.departmentId} onChange={(e) => setTaskForm({ ...taskForm, departmentId: e.target.value })}>
                <option value="">All club</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>
            <Field label="Recurrence">
              <Select value={taskForm.recurrence} onChange={(e) => setTaskForm({ ...taskForm, recurrence: e.target.value as "none" | "weekly" | "monthly" })}>
                <option value="none">One-time</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </Select>
            </Field>
          </div>
          <Field label="Notes">
            <Textarea value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalMode(null)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Add task"}</Button>
          </div>
        </form>
      </Modal>

      {/* Schedule Activity Modal */}
      <Modal open={modalMode === "activity"} onClose={() => setModalMode(null)} title="Schedule activity">
        <form onSubmit={createActivity} className="space-y-3.5">
          <Field label="Title" required>
            <Input required value={actForm.title} onChange={(e) => setActForm({ ...actForm, title: e.target.value })} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Type">
              <Select value={actForm.type} onChange={(e) => setActForm({ ...actForm, type: e.target.value as ActivityType })}>
                {ACTIVITY_TYPES.map((t) => <option key={t} value={t}>{t.replace("_", " ")}</option>)}
              </Select>
            </Field>
            <Field label="Date & time" required>
              <Input type="datetime-local" required value={actForm.startsAt} onChange={(e) => setActForm({ ...actForm, startsAt: e.target.value })} />
            </Field>
            <Field label="Location">
              <Input value={actForm.location} onChange={(e) => setActForm({ ...actForm, location: e.target.value })} placeholder="e.g. Club Office" />
            </Field>
            <Field label="Department">
              <Select value={actForm.departmentId} onChange={(e) => setActForm({ ...actForm, departmentId: e.target.value })}>
                <option value="">All club</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Description">
            <Textarea value={actForm.description} onChange={(e) => setActForm({ ...actForm, description: e.target.value })} />
          </Field>
          <label className="flex items-center gap-2 rounded-xl bg-accent/60 px-3 py-2 text-xs font-semibold text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={actForm.createAttendanceSession}
              onChange={(e) => setActForm({ ...actForm, createAttendanceSession: e.target.checked })}
            />
            Automatically open a linked QR attendance session
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalMode(null)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Schedule"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
