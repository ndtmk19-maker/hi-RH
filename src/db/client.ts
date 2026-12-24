import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

/**
 * Unified SQLite database engine powered by Node.js 24 built-in `node:sqlite`.
 * Zero native addon compilation needed; WAL mode + strict foreign keys enabled.
 */

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS academic_years (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 0,
  is_archived INTEGER NOT NULL DEFAULT 0,
  archived_at TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'member')) DEFAULT 'member',
  job_title TEXT,
  phone TEXT,
  avatar_initials TEXT NOT NULL DEFAULT 'HR',
  is_active INTEGER NOT NULL DEFAULT 1,
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS departments (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  color_hex TEXT NOT NULL,
  description TEXT,
  target_headcount INTEGER NOT NULL DEFAULT 15,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS subdivisions (
  id TEXT PRIMARY KEY,
  department_id TEXT NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (department_id, name)
);
CREATE INDEX IF NOT EXISTS idx_subdivisions_dept ON subdivisions(department_id);

CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  member_code TEXT NOT NULL UNIQUE,
  qr_token TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT COLLATE NOCASE,
  phone TEXT,
  faculty TEXT,
  specialty TEXT,
  academic_level TEXT,
  department_id TEXT NOT NULL REFERENCES departments(id),
  subdivision_id TEXT REFERENCES subdivisions(id) ON DELETE SET NULL,
  role_title TEXT NOT NULL DEFAULT 'Member',
  status TEXT NOT NULL CHECK (status IN ('active', 'probation', 'inactive', 'alumni', 'archived')) DEFAULT 'active',
  joined_at TEXT NOT NULL,
  left_at TEXT,
  skills_json TEXT NOT NULL DEFAULT '[]',
  availability TEXT,
  hr_notes TEXT,
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id),
  source_candidate_id TEXT,
  is_archived INTEGER NOT NULL DEFAULT 0,
  archived_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_members_active_email ON members(lower(email)) WHERE email IS NOT NULL AND email != '' AND is_archived = 0;
CREATE INDEX IF NOT EXISTS idx_members_dept ON members(department_id);
CREATE INDEX IF NOT EXISTS idx_members_status ON members(status, is_archived);
CREATE INDEX IF NOT EXISTS idx_members_year ON members(academic_year_id);

CREATE TABLE IF NOT EXISTS member_timeline (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  meta_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_member_timeline_member ON member_timeline(member_id, created_at DESC);

CREATE TABLE IF NOT EXISTS member_documents (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  storage_path TEXT NOT NULL,
  uploaded_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('meeting','workshop','training','event','department_meeting','interview_day','deadline')) DEFAULT 'meeting',
  description TEXT,
  location TEXT,
  starts_at TEXT NOT NULL,
  ends_at TEXT,
  department_id TEXT REFERENCES departments(id) ON DELETE SET NULL,
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id),
  organizer_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  status TEXT NOT NULL CHECK (status IN ('planned','ongoing','completed','cancelled')) DEFAULT 'planned',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_activities_starts ON activities(starts_at);
CREATE INDEX IF NOT EXISTS idx_activities_year ON activities(academic_year_id);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL CHECK (category IN ('planning','recruitment','rapport','evaluation','attendance','general')) DEFAULT 'general',
  priority TEXT NOT NULL CHECK (priority IN ('high','medium','low')) DEFAULT 'medium',
  status TEXT NOT NULL CHECK (status IN ('todo','in_progress','review','done')) DEFAULT 'todo',
  due_date TEXT,
  assignee_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  department_id TEXT REFERENCES departments(id) ON DELETE SET NULL,
  activity_id TEXT REFERENCES activities(id) ON DELETE SET NULL,
  recurrence TEXT NOT NULL CHECK (recurrence IN ('none','weekly','monthly')) DEFAULT 'none',
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id),
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_tasks_status_due ON tasks(status, due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks(assignee_user_id);

CREATE TABLE IF NOT EXISTS recruitment_campaigns (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id),
  opens_at TEXT,
  closes_at TEXT,
  status TEXT NOT NULL CHECK (status IN ('draft','open','closed','archived')) DEFAULT 'draft',
  target_departments_json TEXT NOT NULL DEFAULT '[]',
  form_fields_json TEXT NOT NULL DEFAULT '[]',
  test_mode INTEGER NOT NULL DEFAULT 1,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS candidates (
  id TEXT PRIMARY KEY,
  candidate_code TEXT NOT NULL,
  campaign_id TEXT NOT NULL REFERENCES recruitment_campaigns(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE,
  phone TEXT,
  faculty TEXT,
  specialty TEXT,
  academic_level TEXT,
  first_choice_dept_id TEXT NOT NULL REFERENCES departments(id),
  second_choice_dept_id TEXT REFERENCES departments(id) ON DELETE SET NULL,
  motivation TEXT,
  skills_json TEXT NOT NULL DEFAULT '[]',
  availability TEXT,
  answers_json TEXT NOT NULL DEFAULT '{}',
  stage TEXT NOT NULL CHECK (stage IN ('received','screening','shortlisted','interview_scheduled','interview_completed','final_review','accepted','waitlisted','rejected')) DEFAULT 'received',
  risk_score INTEGER,
  screening_notes TEXT,
  final_decision_dept_id TEXT REFERENCES departments(id) ON DELETE SET NULL,
  final_decision_sub_id TEXT REFERENCES subdivisions(id) ON DELETE SET NULL,
  decision_notes TEXT,
  decided_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  decided_at TEXT,
  converted_member_id TEXT REFERENCES members(id) ON DELETE SET NULL,
  is_duplicate INTEGER NOT NULL DEFAULT 0,
  duplicate_of_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (campaign_id, candidate_code)
);
CREATE INDEX IF NOT EXISTS idx_candidates_campaign_stage ON candidates(campaign_id, stage);
CREATE INDEX IF NOT EXISTS idx_candidates_email ON candidates(campaign_id, lower(email));

CREATE TABLE IF NOT EXISTS interview_binomes (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES recruitment_campaigns(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  hr_interviewer_name TEXT NOT NULL,
  hr_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  partner_interviewer_name TEXT NOT NULL,
  partner_dept_id TEXT NOT NULL REFERENCES departments(id),
  cover_name TEXT,
  status TEXT NOT NULL CHECK (status IN ('draft','active','paused')) DEFAULT 'draft',
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (campaign_id, code)
);

CREATE TABLE IF NOT EXISTS interviews (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES recruitment_campaigns(id) ON DELETE CASCADE,
  candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  binome_id TEXT REFERENCES interview_binomes(id) ON DELETE SET NULL,
  interviewer_primary_name TEXT NOT NULL,
  interviewer_secondary_name TEXT,
  scheduled_at TEXT,
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  location_or_link TEXT,
  status TEXT NOT NULL CHECK (status IN ('scheduled','completed','cancelled','no_show')) DEFAULT 'scheduled',
  scores_json TEXT NOT NULL DEFAULT '{}',
  overall_score REAL,
  recommendation TEXT CHECK (recommendation IN ('strong_yes','yes','maybe','no')),
  notes TEXT,
  recorded_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_interviews_candidate ON interviews(candidate_id);
CREATE INDEX IF NOT EXISTS idx_interviews_scheduled ON interviews(scheduled_at);

CREATE TABLE IF NOT EXISTS attendance_sessions (
  id TEXT PRIMARY KEY,
  activity_id TEXT REFERENCES activities(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('meeting','workshop','training','event','department_meeting')) DEFAULT 'meeting',
  department_id TEXT REFERENCES departments(id) ON DELETE SET NULL,
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id),
  session_date TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  notes TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_attendance_sessions_date ON attendance_sessions(session_date DESC);

CREATE TABLE IF NOT EXISTS attendance_records (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES attendance_sessions(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('present','late','absent','justified')) DEFAULT 'present',
  method TEXT NOT NULL CHECK (method IN ('qr_scan','manual','bulk')) DEFAULT 'manual',
  justification TEXT,
  scanned_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  recorded_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (session_id, member_id)
);
CREATE INDEX IF NOT EXISTS idx_attendance_records_session ON attendance_records(session_id);
CREATE INDEX IF NOT EXISTS idx_attendance_records_member ON attendance_records(member_id);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  report_type TEXT NOT NULL CHECK (report_type IN ('weekly','monthly','annual','department','attendance','recruitment','interview','evaluation','meeting','activity','custom')) DEFAULT 'monthly',
  department_id TEXT REFERENCES departments(id) ON DELETE SET NULL,
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id),
  period_label TEXT,
  status TEXT NOT NULL CHECK (status IN ('draft','review','approved','archived')) DEFAULT 'draft',
  blocks_json TEXT NOT NULL DEFAULT '[]',
  author_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  reviewer_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  approved_at TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status, academic_year_id);

CREATE TABLE IF NOT EXISTS report_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  report_type TEXT NOT NULL,
  description TEXT,
  blocks_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS evaluation_campaigns (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  period_type TEXT NOT NULL CHECK (period_type IN ('monthly','semester','annual','department','activity','custom')) DEFAULT 'semester',
  academic_year_id TEXT NOT NULL REFERENCES academic_years(id),
  department_id TEXT REFERENCES departments(id) ON DELETE SET NULL,
  due_date TEXT,
  status TEXT NOT NULL CHECK (status IN ('draft','active','closed','archived')) DEFAULT 'draft',
  criteria_json TEXT NOT NULL DEFAULT '[]',
  description TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS evaluations (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES evaluation_campaigns(id) ON DELETE CASCADE,
  member_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  evaluator_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  scores_json TEXT NOT NULL DEFAULT '{}',
  weighted_score REAL,
  attendance_rate_snapshot REAL,
  justified_context TEXT,
  strengths TEXT,
  improvements TEXT,
  recommendations TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending','submitted','approved')) DEFAULT 'pending',
  reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (campaign_id, member_id)
);
CREATE INDEX IF NOT EXISTS idx_evaluations_campaign ON evaluations(campaign_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_member ON evaluations(member_id);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  severity TEXT NOT NULL CHECK (severity IN ('high','medium','info')) DEFAULT 'info',
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  target_url TEXT,
  entity_type TEXT,
  entity_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('open','snoozed','resolved')) DEFAULT 'open',
  snoozed_until TEXT,
  resolved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  resolved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_alerts_status_sev ON alerts(status, severity);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  actor_name TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  summary TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

declare global {
  // eslint-disable-next-line no-var
  var __hoiHrDb: DatabaseSync | undefined;
  // eslint-disable-next-line no-var
  var __hoiHrDbPath: string | undefined;
}

export function getDbPath(): string {
  if (process.env.DATABASE_PATH) {
    return path.isAbsolute(process.env.DATABASE_PATH)
      ? process.env.DATABASE_PATH
      : path.resolve(process.cwd(), process.env.DATABASE_PATH);
  }
  // On serverless hosts like Vercel, the app bundle directory is read-only; /tmp is writable.
  if (process.env.VERCEL === "1") {
    return "/tmp/hoi-hr.db";
  }
  return path.resolve(process.cwd(), "data", "hoi-hr.db");
}

export function getDb(): DatabaseSync {
  const targetPath = getDbPath();
  if (global.__hoiHrDb && global.__hoiHrDbPath === targetPath) {
    return global.__hoiHrDb;
  }
  const dir = path.dirname(targetPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const db = new DatabaseSync(targetPath);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec(SCHEMA_SQL);
  global.__hoiHrDb = db;
  global.__hoiHrDbPath = targetPath;
  return db;
}

export function resetDbHandle(): void {
  if (global.__hoiHrDb) {
    try {
      global.__hoiHrDb.close();
    } catch {
      // ignore close errors
    }
    global.__hoiHrDb = undefined;
    global.__hoiHrDbPath = undefined;
  }
}

export function withTransaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn(db);
    db.exec("COMMIT");
    return result;
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore rollback errors
    }
    throw err;
  }
}

export function isUniqueConstraintError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return /UNIQUE constraint failed/i.test(err.message);
}
