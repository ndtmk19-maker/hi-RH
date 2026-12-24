/**
 * Core domain constants for House of Ideas (University of Algiers 3) HR Management System.
 * Zero framework imports so it can be shared between DB, API services, and UI.
 */

export const CLUB = {
  name: "House of Ideas",
  shortName: "HOI",
  tagline: "Turning your ideas into projects",
  university: "University of Algiers 3",
  universityUrl: "https://www.univ-alger3.dz/en/",
  email: "hoi.univalger3@houseofideas.club",
  phone: "+213 660 54 98 73",
  website: "https://www.houseofideas.club/",
} as const;

export const USER_ROLES = ["admin", "manager", "member"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "HR Administrator",
  manager: "HR Manager",
  member: "HR Member",
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  admin: "Full system administration, user management, academic years, backups, and settings.",
  manager: "Supervise HR operations, approve reports and evaluations, and finalize recruitment.",
  member: "Manage members, tasks, attendance scans, draft reports, and record interviews.",
};

export const MEMBER_STATUSES = ["active", "probation", "inactive", "alumni", "archived"] as const;
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

export const MEMBER_STATUS_LABELS: Record<MemberStatus, string> = {
  active: "Active",
  probation: "Probation",
  inactive: "Inactive",
  alumni: "Alumni",
  archived: "Archived",
};

export const CANDIDATE_STAGES = [
  "received",
  "screening",
  "shortlisted",
  "interview_scheduled",
  "interview_completed",
  "final_review",
  "accepted",
  "waitlisted",
  "rejected",
] as const;
export type CandidateStage = (typeof CANDIDATE_STAGES)[number];

export const CANDIDATE_STAGE_META: Record<CandidateStage, { label: string; color: string; tone: string }> = {
  received: { label: "Received", color: "#64748b", tone: "bg-slate-100 text-slate-700 dark:bg-slate-800/70 dark:text-slate-200" },
  screening: { label: "Screening", color: "#7f11e0", tone: "bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300" },
  shortlisted: { label: "Shortlisted", color: "#4f46e5", tone: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300" },
  interview_scheduled: { label: "Interview scheduled", color: "#0284c7", tone: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300" },
  interview_completed: { label: "Interview completed", color: "#0d9488", tone: "bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300" },
  final_review: { label: "Final review", color: "#d97706", tone: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300" },
  accepted: { label: "Accepted", color: "#15803d", tone: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" },
  waitlisted: { label: "Waiting list", color: "#ca8a04", tone: "bg-yellow-100 text-yellow-800 dark:bg-yellow-950/60 dark:text-yellow-300" },
  rejected: { label: "Rejected", color: "#dc2626", tone: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300" },
};

export const TASK_CATEGORIES = ["planning", "recruitment", "rapport", "evaluation", "attendance", "general"] as const;
export type TaskCategory = (typeof TASK_CATEGORIES)[number];

export const TASK_PRIORITIES = ["high", "medium", "low"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_STATUSES = ["todo", "in_progress", "review", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const ACTIVITY_TYPES = [
  "meeting",
  "workshop",
  "training",
  "event",
  "department_meeting",
  "interview_day",
  "deadline",
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const ATTENDANCE_STATUSES = ["present", "late", "absent", "justified"] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const REPORT_TYPES = [
  "weekly",
  "monthly",
  "annual",
  "department",
  "attendance",
  "recruitment",
  "interview",
  "evaluation",
  "meeting",
  "activity",
  "custom",
] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

export const REPORT_STATUSES = ["draft", "review", "approved", "archived"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const EVAL_PERIOD_TYPES = ["monthly", "semester", "annual", "department", "activity", "custom"] as const;
export type EvalPeriodType = (typeof EVAL_PERIOD_TYPES)[number];

export const ALERT_SEVERITIES = ["high", "medium", "info"] as const;
export type AlertSeverity = (typeof ALERT_SEVERITIES)[number];

/**
 * Official House of Ideas 6 Departments and Subdivisions.
 * Preserved verbatim from houseofideas.club and the master specification.
 */
export interface SeedDepartment {
  code: string;
  name: string;
  colorHex: string;
  description: string;
  targetHeadcount: number;
  subdivisions: string[];
}

export const OFFICIAL_DEPARTMENTS: SeedDepartment[] = [
  {
    code: "HR",
    name: "Human Resources",
    colorHex: "#FFD524",
    description: "People operations, planning, recruitment campaigns, reporting, and member evaluations.",
    targetHeadcount: 14,
    subdivisions: ["Planning", "Recruitment", "Rapport", "Evaluation"],
  },
  {
    code: "IT",
    name: "Information Technologies",
    colorHex: "#B58CFF",
    description: "Software development, database administration, technical research, and digital tooling.",
    targetHeadcount: 18,
    subdivisions: ["Development", "Database", "Research and Creation"],
  },
  {
    code: "ER",
    name: "External Relations",
    colorHex: "#FFB347",
    description: "Partnerships, sponsorships, career opportunities, and company visits.",
    targetHeadcount: 15,
    subdivisions: [
      "Sponsorship and Partnership",
      "Career Development and Opportunities",
      "Company Visits and Explorations",
    ],
  },
  {
    code: "IA",
    name: "Internal Activities",
    colorHex: "#FF7AB6",
    description: "Internal community life, educational fun sessions, art organization, and trips.",
    targetHeadcount: 16,
    subdivisions: ["Edufan", "Organize Art", "Trail and Joy"],
  },
  {
    code: "SEC",
    name: "Secretariat",
    colorHex: "#E4D8FF",
    description: "Meeting minutes (PV), administrative demands, and institutional research.",
    targetHeadcount: 10,
    subdivisions: ["PV", "Research and Development", "Demands"],
  },
  {
    code: "MKT",
    name: "Marketing",
    colorHex: "#FF8A5B",
    description: "Visual production, graphic design, marketing R&D, and social media management.",
    targetHeadcount: 20,
    subdivisions: ["Production", "Designers", "Research and Development", "Social Media Managers"],
  },
];

export interface EvaluationCriterion {
  key: string;
  label: string;
  description: string;
  weight: number; // percentage, sum should equal 100
  maxScore: number;
}

export const DEFAULT_EVALUATION_CRITERIA: EvaluationCriterion[] = [
  { key: "attendance", label: "Attendance & Punctuality", description: "Consistent presence and timeliness (accounts for justified absences).", weight: 20, maxScore: 5 },
  { key: "commitment", label: "Commitment & Reliability", description: "Follow-through on assigned responsibilities and deadlines.", weight: 25, maxScore: 5 },
  { key: "participation", label: "Participation & Initiative", description: "Active engagement in meetings, workshops, and club activities.", weight: 20, maxScore: 5 },
  { key: "teamwork", label: "Teamwork & Communication", description: "Collaboration, responsiveness, and supportive conduct.", weight: 20, maxScore: 5 },
  { key: "skill_growth", label: "Task Quality & Skill Development", description: "Quality of deliverables and personal growth within the department.", weight: 15, maxScore: 5 },
];

export const DEFAULT_INTERVIEW_QUESTIONS = [
  "Tell us briefly about yourself and why you want to join House of Ideas.",
  "What interests you specifically about your first-choice department?",
  "Share an example of a team project or initiative you contributed to.",
  "How do you balance university coursework with club commitments?",
  "What is one skill you want to learn or improve this academic year?",
];
