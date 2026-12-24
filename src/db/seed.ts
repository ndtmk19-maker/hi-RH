import { getDb, resetDbHandle } from "@/db/client";
import { hashPassword } from "@/lib/auth";
import {
  DEFAULT_EVALUATION_CRITERIA,
  OFFICIAL_DEPARTMENTS,
} from "@/lib/constants";
import { generateQrToken, newId } from "@/lib/utils";

/**
 * Seeds the HOI-HR database with House of Ideas official structure + clearly labelled demo data.
 * Safe to re-run (idempotent: skips if already seeded unless --force is passed).
 */
export function runSeed(options: { force?: boolean } = {}) {
  const db = getDb();

  if (options.force) {
    const tables = [
      "alerts",
      "audit_logs",
      "evaluations",
      "evaluation_campaigns",
      "reports",
      "report_templates",
      "attendance_records",
      "attendance_sessions",
      "interviews",
      "interview_binomes",
      "candidates",
      "recruitment_campaigns",
      "tasks",
      "activities",
      "member_documents",
      "member_timeline",
      "members",
      "subdivisions",
      "departments",
      "sessions",
      "users",
      "academic_years",
      "system_settings",
    ];
    db.exec("PRAGMA foreign_keys = OFF;");
    for (const t of tables) db.exec(`DELETE FROM ${t};`);
    db.exec("PRAGMA foreign_keys = ON;");
  }

  const existingDepts = db.prepare(`SELECT COUNT(*) AS cnt FROM departments`).get() as { cnt: number };
  if (existingDepts.cnt > 0 && !options.force) {
    console.log("[seed] Database already seeded. Skipping.");
    return { skipped: true };
  }

  // 1. Academic Years
  const yearPrevId = "ay_2025_2026";
  const yearCurrId = "ay_2026_2027";
  const insertYear = db.prepare(
    `INSERT OR IGNORE INTO academic_years (id, name, starts_at, ends_at, is_active, is_archived, archived_at, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertYear.run(
    yearPrevId,
    "2025-2026",
    "2025-09-15",
    "2026-07-15",
    0,
    1,
    "2026-07-20T18:00:00.000Z",
    "Previous academic year archived for organizational continuity."
  );
  insertYear.run(
    yearCurrId,
    "2026-2027",
    "2026-09-15",
    "2027-07-15",
    1,
    0,
    null,
    "Active House of Ideas mandate at University of Algiers 3."
  );

  // 2. Authorized HR Users (ONLY HR staff get accounts; ordinary club members do NOT have logins)
  const adminId = "usr_hr_admin";
  const managerId = "usr_hr_manager";
  const memberUserId = "usr_hr_member";
  const insertUser = db.prepare(
    `INSERT OR IGNORE INTO users (id, email, name, password_hash, role, job_title, phone, avatar_initials, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
  );
  insertUser.run(adminId, "admin@houseofideas.club", "Amina Benali", hashPassword("HOI-Admin-2026!"), "admin", "Head of Human Resources", "+213 550 11 22 33", "AB");
  insertUser.run(managerId, "manager@houseofideas.club", "Yacine Khelifi", hashPassword("HOI-Manager-2026!"), "manager", "Recruitment & Evaluation Lead", "+213 550 44 55 66", "YK");
  insertUser.run(memberUserId, "hr@houseofideas.club", "Meriem Boudiaf", hashPassword("HOI-Member-2026!"), "member", "HR Planning & Rapport Officer", "+213 550 77 88 99", "MB");

  // 3. Official 6 Departments & 20 Subdivisions
  const deptIds = new Map<string, string>();
  const subIds = new Map<string, string[]>();
  const insertDept = db.prepare(
    `INSERT OR IGNORE INTO departments (id, code, name, color_hex, description, target_headcount, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const insertSub = db.prepare(
    `INSERT OR IGNORE INTO subdivisions (id, department_id, name, description, sort_order)
     VALUES (?, ?, ?, ?, ?)`
  );

  OFFICIAL_DEPARTMENTS.forEach((d, idx) => {
    const dId = `dept_${d.code.toLowerCase()}`;
    deptIds.set(d.code, dId);
    insertDept.run(dId, d.code, d.name, d.colorHex, d.description, d.targetHeadcount, idx + 1);
    const list: string[] = [];
    d.subdivisions.forEach((sName, sIdx) => {
      const sId = `sub_${d.code.toLowerCase()}_${sIdx + 1}`;
      insertSub.run(sId, dId, sName, `${sName} team inside ${d.name}.`, sIdx + 1);
      list.push(sId);
    });
    subIds.set(d.code, list);
  });

  // 4. Club Members (Demo dataset — 36 realistic records across all 6 departments)
  const demoMembers: Array<{
    name: string;
    email: string;
    phone: string;
    faculty: string;
    specialty: string;
    level: string;
    dept: string;
    subIdx: number;
    role: string;
    status: "active" | "probation" | "inactive" | "alumni";
    joined: string;
    skills: string[];
    avail: string;
    yearId?: string;
  }> = [
    // HR (6)
    { name: "Amina Benali", email: "amina.benali@etu.univ-alger3.dz", phone: "+213 551 10 01 01", faculty: "Economics & Management", specialty: "HR Management", level: "M1", dept: "HR", subIdx: 0, role: "Department Head", status: "active", joined: "2024-10-05", skills: ["Leadership", "Planning", "Interviews"], avail: "Weekdays 14:00-18:00" },
    { name: "Yacine Khelifi", email: "yacine.khelifi@etu.univ-alger3.dz", phone: "+213 551 10 01 02", faculty: "Economics & Management", specialty: "Organization", level: "L3", dept: "HR", subIdx: 1, role: "Recruitment Lead", status: "active", joined: "2024-10-12", skills: ["Recruitment", "Communication", "Excel"], avail: "Sun/Tue/Thu" },
    { name: "Meriem Boudiaf", email: "meriem.boudiaf@etu.univ-alger3.dz", phone: "+213 551 10 01 03", faculty: "Political Science", specialty: "Public Admin", level: "M1", dept: "HR", subIdx: 2, role: "Rapport Officer", status: "active", joined: "2025-10-02", skills: ["Writing", "Documentation", "Notion"], avail: "Afternoons" },
    { name: "Sofiane Hamidi", email: "sofiane.hamidi@etu.univ-alger3.dz", phone: "+213 551 10 01 04", faculty: "Economics & Management", specialty: "Management", level: "L2", dept: "HR", subIdx: 3, role: "Evaluation Officer", status: "active", joined: "2025-10-15", skills: ["Analytics", "Feedback", "Teamwork"], avail: "Tue/Wed/Sat" },
    { name: "Lina Cherifi", email: "lina.cherifi@etu.univ-alger3.dz", phone: "+213 551 10 01 05", faculty: "Communication Sciences", specialty: "PR", level: "L2", dept: "HR", subIdx: 1, role: "Member", status: "probation", joined: "2026-10-05", skills: ["Interviewing", "Scheduling"], avail: "Weekdays" },
    { name: "Karim Mansouri", email: "karim.mansouri@etu.univ-alger3.dz", phone: "", faculty: "Economics & Management", specialty: "Finance", level: "L3", dept: "HR", subIdx: 0, role: "Member", status: "active", joined: "2025-10-20", skills: ["Planning", "Logistics"], avail: "Mon/Thu" },
    // IT (7)
    { name: "Rayan Toumi", email: "rayan.toumi@etu.univ-alger3.dz", phone: "+213 552 20 02 01", faculty: "IT & Digital", specialty: "Software Engineering", level: "M1", dept: "IT", subIdx: 0, role: "Department Head", status: "active", joined: "2024-09-28", skills: ["TypeScript", "React", "Node.js"], avail: "Evenings & Sat" },
    { name: "Ines Belkacem", email: "ines.belkacem@etu.univ-alger3.dz", phone: "+213 552 20 02 02", faculty: "IT & Digital", specialty: "Data Systems", level: "L3", dept: "IT", subIdx: 1, role: "Database Lead", status: "active", joined: "2024-10-15", skills: ["SQL", "PostgreSQL", "Python"], avail: "Sun/Wed/Sat" },
    { name: "Adel Zerrouki", email: "adel.zerrouki@etu.univ-alger3.dz", phone: "+213 552 20 02 03", faculty: "IT & Digital", specialty: "AI & Research", level: "M2", dept: "IT", subIdx: 2, role: "Member", status: "active", joined: "2025-10-01", skills: ["Python", "LLMs", "Research"], avail: "Thu/Sat" },
    { name: "Nour El Houda Saidi", email: "nour.saidi@etu.univ-alger3.dz", phone: "+213 552 20 02 04", faculty: "IT & Digital", specialty: "Web Dev", level: "L2", dept: "IT", subIdx: 0, role: "Member", status: "active", joined: "2025-10-18", skills: ["Next.js", "Tailwind", "UI"], avail: "Weekdays 15:00+" },
    { name: "Mehdi Aissaoui", email: "mehdi.aissaoui@etu.univ-alger3.dz", phone: "+213 552 20 02 05", faculty: "IT & Digital", specialty: "Databases", level: "L3", dept: "IT", subIdx: 1, role: "Member", status: "active", joined: "2025-11-04", skills: ["SQLite", "ETL", "Docker"], avail: "Tue/Thu" },
    { name: "Hana Rahmani", email: "hana.rahmani@etu.univ-alger3.dz", phone: "+213 552 20 02 06", faculty: "IT & Digital", specialty: "CS", level: "L1", dept: "IT", subIdx: 0, role: "Member", status: "probation", joined: "2026-10-08", skills: ["HTML", "CSS", "JavaScript"], avail: "Weekends" },
    { name: "Billel Djebbar", email: "billel.djebbar@etu.univ-alger3.dz", phone: "+213 552 20 02 07", faculty: "IT & Digital", specialty: "Systems", level: "M2", dept: "IT", subIdx: 2, role: "Former Lead", status: "alumni", joined: "2023-10-01", skills: ["Architecture", "Mentoring"], avail: "Advisory", yearId: yearPrevId },
    // ER (6)
    { name: "Salma Medjber", email: "salma.medjber@etu.univ-alger3.dz", phone: "+213 553 30 03 01", faculty: "Commerce", specialty: "International Business", level: "M1", dept: "ER", subIdx: 0, role: "Department Head", status: "active", joined: "2024-10-01", skills: ["Sponsorship", "Negotiation", "French/English"], avail: "Sun-Thu" },
    { name: "Oussama Brahimi", email: "oussama.brahimi@etu.univ-alger3.dz", phone: "+213 553 30 03 02", faculty: "Economics & Management", specialty: "Entrepreneurship", level: "L3", dept: "ER", subIdx: 1, role: "Career Dev Lead", status: "active", joined: "2025-10-03", skills: ["Networking", "Public Speaking"], avail: "Mon/Wed" },
    { name: "Chaima Larbi", email: "chaima.larbi@etu.univ-alger3.dz", phone: "+213 553 30 03 03", faculty: "Commerce", specialty: "Marketing", level: "L3", dept: "ER", subIdx: 2, role: "Visits Coordinator", status: "active", joined: "2025-10-11", skills: ["Logistics", "Corporate Relations"], avail: "Tue/Thu" },
    { name: "Walid Ferrad", email: "walid.ferrad@etu.univ-alger3.dz", phone: "+213 553 30 03 04", faculty: "Commerce", specialty: "Management", level: "L2", dept: "ER", subIdx: 0, role: "Member", status: "active", joined: "2025-11-01", skills: ["Pitching", "Presentations"], avail: "Afternoons" },
    { name: "Rania Benamara", email: "", phone: "+213 553 30 03 05", faculty: "Economics & Management", specialty: "Finance", level: "L2", dept: "ER", subIdx: 0, role: "Member", status: "active", joined: "2026-02-12", skills: ["Sponsor Deck", "Outreach"], avail: "Wed/Sat" },
    { name: "Tarek Haddad", email: "tarek.haddad@etu.univ-alger3.dz", phone: "+213 553 30 03 06", faculty: "Political Science", specialty: "IR", level: "M1", dept: "ER", subIdx: 2, role: "Member", status: "inactive", joined: "2024-11-02", skills: ["Emailing", "Coordination"], avail: "Limited" },
    // IA (6)
    { name: "Yasmine Ouali", email: "yasmine.ouali@etu.univ-alger3.dz", phone: "+213 554 40 04 01", faculty: "Communication Sciences", specialty: "Events", level: "M1", dept: "IA", subIdx: 0, role: "Department Head", status: "active", joined: "2024-10-08", skills: ["Facilitation", "Event Design", "Stage"], avail: "Sun/Tue/Sat" },
    { name: "Anis Bouaziz", email: "anis.bouaziz@etu.univ-alger3.dz", phone: "+213 554 40 04 02", faculty: "Architecture & Arts", specialty: "Scenography", level: "L3", dept: "IA", subIdx: 1, role: "Organize Art Lead", status: "active", joined: "2025-10-04", skills: ["Decoration", "Art Direction"], avail: "Thu/Fri/Sat" },
    { name: "Kenza Talbi", email: "kenza.talbi@etu.univ-alger3.dz", phone: "+213 554 40 04 03", faculty: "Economics & Management", specialty: "Management", level: "L2", dept: "IA", subIdx: 2, role: "Trail & Joy Lead", status: "active", joined: "2025-10-16", skills: ["Team Building", "Hiking Logistics"], avail: "Weekends" },
    { name: "Hamza Meziane", email: "hamza.meziane@etu.univ-alger3.dz", phone: "+213 554 40 04 04", faculty: "Commerce", specialty: "Accounting", level: "L2", dept: "IA", subIdx: 0, role: "Member", status: "active", joined: "2025-11-09", skills: ["Games", "Moderation"], avail: "Sun/Wed" },
    { name: "Dounia Amrani", email: "dounia.amrani@etu.univ-alger3.dz", phone: "+213 554 40 04 05", faculty: "Communication Sciences", specialty: "Media", level: "L1", dept: "IA", subIdx: 1, role: "Member", status: "probation", joined: "2026-10-10", skills: ["Crafts", "Photography"], avail: "Afternoons" },
    { name: "Nassim Ferhat", email: "nassim.ferhat@etu.univ-alger3.dz", phone: "+213 554 40 04 06", faculty: "Economics & Management", specialty: "Finance", level: "L3", dept: "IA", subIdx: 2, role: "Member", status: "active", joined: "2025-10-22", skills: ["Safety", "Budgeting"], avail: "Weekends" },
    // SEC (5)
    { name: "Sara Benyamina", email: "sara.benyamina@etu.univ-alger3.dz", phone: "+213 555 50 05 01", faculty: "Political Science", specialty: "Law & Policy", level: "M1", dept: "SEC", subIdx: 0, role: "Department Head", status: "active", joined: "2024-09-30", skills: ["PV Minutes", "Administration", "Arabic/French"], avail: "Sun-Thu" },
    { name: "Imad Khodja", email: "imad.khodja@etu.univ-alger3.dz", phone: "+213 555 50 05 02", faculty: "Economics & Management", specialty: "Public Finance", level: "L3", dept: "SEC", subIdx: 2, role: "Demands Officer", status: "active", joined: "2025-10-05", skills: ["Official Letters", "Tracking"], avail: "Mornings" },
    { name: "Aya Guendouz", email: "aya.guendouz@etu.univ-alger3.dz", phone: "+213 555 50 05 03", faculty: "Communication Sciences", specialty: "Information", level: "L2", dept: "SEC", subIdx: 1, role: "Member", status: "active", joined: "2025-10-25", skills: ["Research", "Archiving"], avail: "Tue/Wed" },
    { name: "Youcef Slimani", email: "youcef.slimani@etu.univ-alger3.dz", phone: "+213 555 50 05 04", faculty: "Political Science", specialty: "Admin", level: "L2", dept: "SEC", subIdx: 0, role: "Member", status: "active", joined: "2025-11-12", skills: ["Note Taking", "Word"], avail: "Mon/Thu" },
    { name: "Malak Benali", email: "malak.benali@etu.univ-alger3.dz", phone: "+213 555 50 05 05", faculty: "Commerce", specialty: "Management", level: "L1", dept: "SEC", subIdx: 2, role: "Member", status: "probation", joined: "2026-10-14", skills: ["Organization"], avail: "Afternoons" },
    // MKT (6)
    { name: "Ilyes Boukhelifa", email: "ilyes.boukhelifa@etu.univ-alger3.dz", phone: "+213 556 60 06 01", faculty: "Communication Sciences", specialty: "Digital Media", level: "M1", dept: "MKT", subIdx: 0, role: "Department Head", status: "active", joined: "2024-10-03", skills: ["Video Editing", "Camera", "Direction"], avail: "Tue-Sat" },
    { name: "Cerine Boudjemaa", email: "cerine.boudjemaa@etu.univ-alger3.dz", phone: "+213 556 60 06 02", faculty: "Architecture & Arts", specialty: "Graphic Design", level: "L3", dept: "MKT", subIdx: 1, role: "Design Lead", status: "active", joined: "2024-10-14", skills: ["Figma", "Illustrator", "Branding"], avail: "Sun/Mon/Thu" },
    { name: "Zakaria Belaid", email: "zakaria.belaid@etu.univ-alger3.dz", phone: "+213 556 60 06 03", faculty: "Commerce", specialty: "E-Commerce", level: "L3", dept: "MKT", subIdx: 2, role: "Member", status: "active", joined: "2025-10-07", skills: ["Content Strategy", "SEO"], avail: "Wed/Sat" },
    { name: "Manel Chergui", email: "manel.chergui@etu.univ-alger3.dz", phone: "+213 556 60 06 04", faculty: "Communication Sciences", specialty: "PR & Social", level: "L2", dept: "MKT", subIdx: 3, role: "Social Media Lead", status: "active", joined: "2025-10-19", skills: ["Instagram", "TikTok", "Copywriting"], avail: "Daily" },
    { name: "Rami Sebai", email: "rami.sebai@etu.univ-alger3.dz", phone: "+213 556 60 06 05", faculty: "Communication Sciences", specialty: "Audiovisual", level: "L2", dept: "MKT", subIdx: 0, role: "Member", status: "active", joined: "2025-11-02", skills: ["Premiere Pro", "After Effects"], avail: "Evenings" },
    { name: "Lydia Aouad", email: "lydia.aouad@etu.univ-alger3.dz", phone: "+213 556 60 06 06", faculty: "Commerce", specialty: "Marketing", level: "L1", dept: "MKT", subIdx: 3, role: "Member", status: "probation", joined: "2026-10-12", skills: ["Canva", "Reels"], avail: "Weekends" },
  ];

  const insertMember = db.prepare(
    `INSERT INTO members (
      id, member_code, qr_token, full_name, email, phone, faculty, specialty, academic_level,
      department_id, subdivision_id, role_title, status, joined_at, skills_json, availability,
      hr_notes, academic_year_id, is_archived
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insertTimeline = db.prepare(
    `INSERT INTO member_timeline (id, member_id, event_type, title, description, actor_user_id)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  const memberIds: string[] = [];
  demoMembers.forEach((m, idx) => {
    const id = `mem_${String(idx + 1).padStart(3, "0")}`;
    memberIds.push(id);
    const code = `HOI-2026-${String(idx + 1).padStart(3, "0")}`;
    const deptId = deptIds.get(m.dept)!;
    const subId = subIds.get(m.dept)![m.subIdx] ?? null;
    insertMember.run(
      id,
      code,
      generateQrToken(),
      m.name,
      m.email || null,
      m.phone || null,
      m.faculty,
      m.specialty,
      m.level,
      deptId,
      subId,
      m.role,
      m.status,
      m.joined,
      JSON.stringify(m.skills),
      m.avail,
      m.status === "probation" ? "New recruit — check-in review scheduled at end of month." : null,
      m.yearId || yearCurrId,
      m.status === "alumni" ? 1 : 0
    );
    insertTimeline.run(
      newId("mtl"),
      id,
      "joined",
      `Joined ${m.dept} department`,
      `Registered as ${m.role} on ${m.joined}.`,
      adminId
    );
  });

  // 5. Recruitment Campaign, Candidates (16 incl. 2 duplicates!), Binomes, Interviews
  const campId = "cmp_fall_2026";
  db.prepare(
    `INSERT INTO recruitment_campaigns (
      id, slug, title, description, academic_year_id, opens_at, closes_at, status,
      target_departments_json, test_mode, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, 1, ?)`
  ).run(
    campId,
    "fall-2026",
    "Fall 2026 Recruitment Campaign",
    "Annual House of Ideas recruitment across all six departments at University of Algiers 3. Test mode is enabled for demo safety.",
    yearCurrId,
    "2026-12-01",
    "2027-01-15",
    JSON.stringify(Array.from(deptIds.values())),
    adminId
  );

  // Interview Binomes (VIC-Recruitment-inspired HR + Partner Department pairing!)
  const insertBinome = db.prepare(
    `INSERT INTO interview_binomes (id, campaign_id, code, hr_interviewer_name, hr_user_id, partner_interviewer_name, partner_dept_id, status, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)`
  );
  insertBinome.run("bin_01", campId, "B01", "Amina Benali", adminId, "Rayan Toumi", deptIds.get("IT")!, "IT & technical applicants");
  insertBinome.run("bin_02", campId, "B02", "Yacine Khelifi", managerId, "Ilyes Boukhelifa", deptIds.get("MKT")!, "Marketing & design applicants");
  insertBinome.run("bin_03", campId, "B03", "Meriem Boudiaf", memberUserId, "Salma Medjber", deptIds.get("ER")!, "External relations & Secretariat");
  insertBinome.run("bin_04", campId, "B04", "Sofiane Hamidi", null, "Yasmine Ouali", deptIds.get("IA")!, "Internal activities & HR");

  const candData: Array<{
    code: string;
    name: string;
    email: string;
    phone: string;
    faculty: string;
    level: string;
    c1: string;
    c2?: string;
    stage: string;
    risk?: number;
    dupOf?: string;
    motivation: string;
    skills: string[];
  }> = [
    { code: "IT.01", name: "Adam Benhaddad", email: "adam.benhaddad@etu.univ-alger3.dz", phone: "+213 661 11 22 01", faculty: "IT & Digital", level: "L2", c1: "IT", c2: "MKT", stage: "accepted", risk: 8, motivation: "Passionate about building web apps that help students collaborate.", skills: ["React", "TypeScript", "Git"] },
    { code: "IT.02", name: "Sirine Bouzid", email: "sirine.bouzid@etu.univ-alger3.dz", phone: "+213 661 11 22 02", faculty: "IT & Digital", level: "L3", c1: "IT", c2: "SEC", stage: "interview_completed", risk: 12, motivation: "Want to lead database workshops and mentor L1 students.", skills: ["PostgreSQL", "Python"] },
    { code: "IT.03", name: "Fares Mahdjoub", email: "fares.mahdjoub@etu.univ-alger3.dz", phone: "+213 661 11 22 03", faculty: "IT & Digital", level: "L1", c1: "IT", stage: "interview_scheduled", risk: 18, motivation: "Curious about software engineering and club hackathons.", skills: ["C", "Python"] },
    { code: "IT.04", name: "Adam Benhaddad", email: "adam.benhaddad@etu.univ-alger3.dz", phone: "+213 661 11 22 01", faculty: "IT & Digital", level: "L2", c1: "IT", stage: "screening", risk: 75, dupOf: "cnd_01", motivation: "Resubmitting my application to ensure it was received.", skills: ["React"] },
    { code: "MKT.01", name: "Camelia Kaci", email: "camelia.kaci@etu.univ-alger3.dz", phone: "+213 662 22 33 01", faculty: "Architecture & Arts", level: "L3", c1: "MKT", c2: "IA", stage: "accepted", risk: 5, motivation: "Visual storytelling and clean brand identity systems are my passion.", skills: ["Figma", "Photoshop", "Illustrator"] },
    { code: "MKT.02", name: "Nabil Gharbi", email: "nabil.gharbi@etu.univ-alger3.dz", phone: "+213 662 22 33 02", faculty: "Communication Sciences", level: "L2", c1: "MKT", stage: "final_review", risk: 14, motivation: "I shoot event recap reels and love working in fast teams.", skills: ["Video", "CapCut", "Lighting"] },
    { code: "MKT.03", name: "Lilia Bensalem", email: "lilia.bensalem@etu.univ-alger3.dz", phone: "+213 662 22 33 03", faculty: "Commerce", level: "L1", c1: "MKT", c2: "ER", stage: "shortlisted", risk: 20, motivation: "Interested in social media growth and campaign copywriting.", skills: ["Copywriting", "Instagram"] },
    { code: "MKT.04", name: "Redouane Saadi", email: "redouane.saadi@etu.univ-alger3.dz", phone: "+213 662 22 33 04", faculty: "Communication Sciences", level: "L2", c1: "MKT", stage: "received", risk: 22, motivation: "Want to contribute to HOI digital production team.", skills: ["Canva", "Photography"] },
    { code: "ER.01", name: "Wiam Derradji", email: "wiam.derradji@etu.univ-alger3.dz", phone: "+213 663 33 44 01", faculty: "Commerce", level: "M1", c1: "ER", c2: "HR", stage: "interview_completed", risk: 9, motivation: "Experience organizing university career fairs and partner outreach.", skills: ["Negotiation", "Sponsoring", "Public Speaking"] },
    { code: "ER.02", name: "Ayoub Guerfi", email: "ayoub.guerfi@etu.univ-alger3.dz", phone: "+213 663 33 44 02", faculty: "Economics & Management", level: "L3", c1: "ER", stage: "shortlisted", risk: 19, motivation: "Would love to organize company visits in Algiers.", skills: ["Communication", "Cold Email"] },
    { code: "IA.01", name: "Yousra Hadji", email: "yousra.hadji@etu.univ-alger3.dz", phone: "+213 664 44 55 01", faculty: "Communication Sciences", level: "L2", c1: "IA", c2: "MKT", stage: "interview_scheduled", risk: 11, motivation: "I enjoy designing icebreakers and creative student workshops.", skills: ["Hosting", "Art", "Facilitation"] },
    { code: "IA.02", name: "Sami Bouhidel", email: "sami.bouhidel@etu.univ-alger3.dz", phone: "+213 664 44 55 02", faculty: "Economics & Management", level: "L1", c1: "IA", stage: "waitlisted", risk: 30, motivation: "Outdoor trips and community events motivate me.", skills: ["Logistics", "Teamwork"] },
    { code: "SEC.01", name: "Nada Ziani", email: "nada.ziani@etu.univ-alger3.dz", phone: "+213 665 55 66 01", faculty: "Political Science", level: "L3", c1: "SEC", c2: "HR", stage: "interview_completed", risk: 10, motivation: "Structured writing and keeping teams organized are my strengths.", skills: ["PV Writing", "French", "Arabic"] },
    { code: "SEC.02", name: "Mourad Ait Ali", email: "mourad.aitali@etu.univ-alger3.dz", phone: "+213 665 55 66 02", faculty: "Political Science", level: "L2", c1: "SEC", stage: "received", risk: 25, motivation: "Interested in administrative coordination and demands follow-up.", skills: ["Word", "Organization"] },
    { code: "HR.01", name: "Nesrine Mekki", email: "nesrine.mekki@etu.univ-alger3.dz", phone: "+213 666 66 77 01", faculty: "Economics & Management", level: "M1", c1: "HR", c2: "SEC", stage: "final_review", risk: 7, motivation: "I want to help build fair evaluation processes and support club members.", skills: ["Listening", "Planning", "HR"] },
    { code: "HR.02", name: "Islem Bouchaib", email: "islem.bouchaib@etu.univ-alger3.dz", phone: "+213 666 66 77 02", faculty: "Economics & Management", level: "L2", c1: "HR", stage: "rejected", risk: 42, motivation: "Looking to join a club this semester.", skills: ["Teamwork"] },
  ];

  const insertCand = db.prepare(
    `INSERT INTO candidates (
      id, candidate_code, campaign_id, full_name, email, phone, faculty, specialty, academic_level,
      first_choice_dept_id, second_choice_dept_id, motivation, skills_json, availability, stage,
      risk_score, final_decision_dept_id, is_duplicate, duplicate_of_id, decided_by, decided_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  candData.forEach((c, i) => {
    const id = `cnd_${String(i + 1).padStart(2, "0")}`;
    const decided = ["accepted", "rejected", "waitlisted"].includes(c.stage);
    insertCand.run(
      id,
      c.code,
      campId,
      c.name,
      c.email,
      c.phone,
      c.faculty,
      c.faculty,
      c.level,
      deptIds.get(c.c1)!,
      c.c2 ? deptIds.get(c.c2)! : null,
      c.motivation,
      JSON.stringify(c.skills),
      "Weekdays afternoon & Saturday",
      c.stage,
      c.risk ?? null,
      c.stage === "accepted" ? deptIds.get(c.c1)! : null,
      c.dupOf ? 1 : 0,
      c.dupOf ?? null,
      decided ? managerId : null,
      decided ? "2026-12-18T14:00:00.000Z" : null
    );
  });

  // Interviews
  const insertInt = db.prepare(
    `INSERT INTO interviews (
      id, campaign_id, candidate_id, binome_id, interviewer_primary_name, interviewer_secondary_name,
      scheduled_at, duration_minutes, location_or_link, status, scores_json, overall_score, recommendation, notes, recorded_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertInt.run("int_01", campId, "cnd_01", "bin_01", "Amina Benali", "Rayan Toumi", "2026-12-16T14:00:00.000Z", 30, "Room B12 · Univ Algiers 3", "completed", JSON.stringify({ motivation: 5, skills: 5, teamwork: 4, availability: 5 }), 4.8, "strong_yes", "Strong portfolio and clear motivation to contribute.", adminId);
  insertInt.run("int_02", campId, "cnd_02", "bin_01", "Amina Benali", "Rayan Toumi", "2026-12-17T15:00:00.000Z", 30, "Room B12 · Univ Algiers 3", "completed", JSON.stringify({ motivation: 4, skills: 5, teamwork: 4, availability: 4 }), 4.3, "yes", "Solid SQL background; eager to mentor newcomers.", adminId);
  insertInt.run("int_03", campId, "cnd_03", "bin_01", "Amina Benali", "Rayan Toumi", "2026-12-22T14:30:00.000Z", 30, "Google Meet", "scheduled", "{}", null, null, "Bring laptop for brief problem discussion.", adminId);
  insertInt.run("int_04", campId, "cnd_05", "bin_02", "Yacine Khelifi", "Ilyes Boukhelifa", "2026-12-17T10:30:00.000Z", 30, "Club Office", "completed", JSON.stringify({ motivation: 5, skills: 5, teamwork: 5, availability: 4 }), 4.8, "strong_yes", "Standout graphic design portfolio matching HOI identity.", managerId);
  insertInt.run("int_05", campId, "cnd_09", "bin_03", "Meriem Boudiaf", "Salma Medjber", "2026-12-18T11:00:00.000Z", 30, "Club Office", "completed", JSON.stringify({ motivation: 5, skills: 4, teamwork: 5, availability: 4 }), 4.5, "strong_yes", "Fluent communicator with sponsor outreach experience.", memberUserId);
  insertInt.run("int_06", campId, "cnd_11", "bin_04", "Sofiane Hamidi", "Yasmine Ouali", "2026-12-23T13:00:00.000Z", 30, "Amphitheater Hall", "scheduled", "{}", null, null, "Ask about past Edufan event ideas.", managerId);

  // 6. Activities & Tasks (Planning Module)
  const insertAct = db.prepare(
    `INSERT INTO activities (id, title, type, description, location, starts_at, ends_at, department_id, academic_year_id, organizer_user_id, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertAct.run("act_01", "December HR Coordination Meeting", "meeting", "Review Fall recruitment interviews, attendance gaps, and semester evaluations.", "HOI Club Room", "2026-12-21T13:30:00.000Z", "2026-12-21T15:00:00.000Z", deptIds.get("HR")!, yearCurrId, adminId, "planned");
  insertAct.run("act_02", "Fall 2026 Interview Day #2", "interview_day", "Second round of binome interviews for shortlisted IT, MKT, and IA candidates.", "Block B Rooms 11-14", "2026-12-22T09:30:00.000Z", "2026-12-22T16:30:00.000Z", null, yearCurrId, managerId, "planned");
  insertAct.run("act_03", "Project Management & Leadership Workshop", "workshop", "Open internal skill-building workshop led by alumni and HR.", "Main Amphitheater", "2026-12-26T10:00:00.000Z", "2026-12-26T13:00:00.000Z", null, yearCurrId, adminId, "planned");
  insertAct.run("act_04", "Monthly All-Hands General Assembly", "event", "Full club assembly covering department progress and winter plan.", "Central Auditorium", "2026-12-12T10:00:00.000Z", "2026-12-12T12:30:00.000Z", null, yearCurrId, adminId, "completed");
  insertAct.run("act_05", "IT Development Sprint Sync", "department_meeting", "Review internal club portal milestones and database migration plan.", "IT Lab 3", "2026-12-14T15:00:00.000Z", "2026-12-14T16:30:00.000Z", deptIds.get("IT")!, yearCurrId, memberUserId, "completed");
  insertAct.run("act_06", "Semester Evaluation Deadline", "deadline", "All department leads must submit draft scores and justified absence context.", "Online", "2026-12-28T23:59:00.000Z", null, deptIds.get("HR")!, yearCurrId, managerId, "planned");
  insertAct.run("act_07", "Brand & Content Creation Lab", "training", "Hands-on session on visual consistency and social media calendars.", "Studio Room 2", "2026-12-08T14:00:00.000Z", "2026-12-08T16:30:00.000Z", deptIds.get("MKT")!, yearCurrId, memberUserId, "completed");

  const insertTask = db.prepare(
    `INSERT INTO tasks (id, title, description, category, priority, status, due_date, assignee_user_id, department_id, activity_id, recurrence, academic_year_id, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertTask.run("tsk_01", "Resolve duplicate IT.04 application", "Confirm with Adam Benhaddad which submission to keep and mark IT.04 rejected.", "recruitment", "high", "todo", "2026-12-19", managerId, deptIds.get("IT")!, null, "none", yearCurrId, adminId);
  insertTask.run("tsk_02", "Schedule interviews for MKT.03 and ER.02", "Assign binome slots before December 23.", "recruitment", "high", "in_progress", "2026-12-21", managerId, null, "act_02", "none", yearCurrId, adminId);
  insertTask.run("tsk_03", "Collect missing contact details for 2 members", "Update phone for Karim Mansouri and email for Rania Benamara.", "general", "medium", "todo", "2026-12-23", memberUserId, null, null, "none", yearCurrId, adminId);
  insertTask.run("tsk_04", "Approve December Monthly HR Report", "Review executive summary, live attendance table, and export PDF.", "rapport", "medium", "review", "2026-12-24", adminId, deptIds.get("HR")!, null, "monthly", yearCurrId, memberUserId);
  insertTask.run("tsk_05", "Complete Fall Semester evaluations for Marketing", "Cross-check attendance justification notes before scoring.", "evaluation", "medium", "in_progress", "2026-12-28", managerId, deptIds.get("MKT")!, "act_06", "none", yearCurrId, adminId);
  insertTask.run("tsk_06", "Prepare QR check-in badges for Leadership Workshop", "Print backup sheet for new probation members.", "attendance", "low", "todo", "2026-12-25", memberUserId, null, "act_03", "none", yearCurrId, adminId);
  insertTask.run("tsk_07", "Draft weekly HR coordination agenda", "Include recruitment stats and upcoming workshops.", "planning", "low", "done", "2026-12-15", memberUserId, deptIds.get("HR")!, "act_01", "weekly", yearCurrId, adminId);
  insertTask.run("tsk_08", "Onboard accepted candidates IT.01 and MKT.01", "Convert approved candidates into official member records with QR tokens.", "recruitment", "medium", "todo", "2026-12-22", adminId, null, null, "none", yearCurrId, managerId);

  // 7. Attendance Sessions & Records (ETIC-inspired unified tracking!)
  const insertSession = db.prepare(
    `INSERT INTO attendance_sessions (id, activity_id, title, type, department_id, academic_year_id, session_date, is_active, notes, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertSession.run("att_01", "act_04", "Monthly All-Hands General Assembly", "event", null, yearCurrId, "2026-12-12", 0, "Main auditorium check-in via QR scanner.", adminId);
  insertSession.run("att_02", "act_05", "IT Development Sprint Sync", "department_meeting", deptIds.get("IT")!, yearCurrId, "2026-12-14", 0, "Sprint review for club portal.", memberUserId);
  insertSession.run("att_03", "act_07", "Brand & Content Creation Lab", "training", deptIds.get("MKT")!, yearCurrId, "2026-12-08", 0, "Marketing & Design practical session.", memberUserId);
  insertSession.run("att_04", "act_01", "December HR Coordination Meeting", "meeting", deptIds.get("HR")!, yearCurrId, "2026-12-20", 1, "Live QR check-in session ready for today.", adminId);

  const insertAtt = db.prepare(
    `INSERT OR IGNORE INTO attendance_records (id, session_id, member_id, status, method, justification, scanned_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  // Session 1: All-Hands (first 30 active members)
  demoMembers.forEach((m, i) => {
    if (m.status === "alumni") return;
    const mId = memberIds[i];
    let st: "present" | "late" | "absent" | "justified" = "present";
    let method: "qr_scan" | "manual" = "qr_scan";
    let just: string | null = null;
    if (i % 9 === 0 && i > 0) {
      st = "late";
    } else if (i === 18) {
      st = "justified";
      method = "manual";
      just = "University exam overlap";
    } else if (i === 23) {
      st = "absent";
      method = "manual";
    } else if (i % 5 === 0) {
      method = "manual";
    }
    insertAtt.run(newId("atr"), "att_01", mId, st, method, just, adminId);
  });
  // Session 2: IT sprint
  demoMembers.forEach((m, i) => {
    if (m.dept !== "IT" || m.status === "alumni") return;
    const st = i === 10 ? "justified" : i === 11 ? "late" : "present";
    insertAtt.run(newId("atr"), "att_02", memberIds[i], st, st === "justified" ? "manual" : "qr_scan", st === "justified" ? "Medical appointment" : null, memberUserId);
  });
  // Session 3: MKT lab
  demoMembers.forEach((m, i) => {
    if (m.dept !== "MKT") return;
    const st = i === 34 ? "late" : "present";
    insertAtt.run(newId("atr"), "att_03", memberIds[i], st, "qr_scan", null, memberUserId);
  });

  // 8. Report Templates & Reports (Notion/BlockNote-style structured JSON blocks + live embeds!)
  const insertTpl = db.prepare(
    `INSERT OR IGNORE INTO report_templates (id, name, report_type, description, blocks_json) VALUES (?, ?, ?, ?, ?)`
  );
  insertTpl.run("tpl_monthly_hr", "Monthly HR Overview Report", "monthly", "Executive summary, live member counts, attendance snapshot, recruitment funnel, and action items.", JSON.stringify([
    { id: "b1", type: "heading", level: 2, content: "Executive summary" },
    { id: "b2", type: "paragraph", content: "Summarize key achievements, challenges, and HR priorities for the month." },
    { id: "b3", type: "data_members", title: "Live membership overview" },
    { id: "b4", type: "data_attendance", title: "Live attendance summary" },
    { id: "b5", type: "heading", level: 2, content: "Key decisions & next month plan" },
    { id: "b6", type: "bullets", items: ["Confirm recruitment onboarding dates", "Finalize department evaluation check-ins", "Schedule next general assembly"] },
  ]));
  insertTpl.run("tpl_recruitment", "Recruitment Campaign Summary", "recruitment", "Campaign pipeline conversion, department demand, interview progress, and onboarding readiness.", JSON.stringify([
    { id: "b1", type: "heading", level: 2, content: "Campaign overview" },
    { id: "b2", type: "paragraph", content: "Overview of applications received, screening status, and interview pairing." },
    { id: "b3", type: "data_recruitment", title: "Live recruitment pipeline" },
    { id: "b4", type: "heading", level: 2, content: "Observations & recommendations" },
    { id: "b5", type: "bullets", items: ["Department demand highlights", "Pending duplicate checks", "Onboarding timeline"] },
  ]));
  insertTpl.run("tpl_attendance", "Attendance & Participation Report", "attendance", "Session participation breakdown, late arrivals, justified absences, and recommendations.", JSON.stringify([
    { id: "b1", type: "heading", level: 2, content: "Participation summary" },
    { id: "b2", type: "data_attendance", title: "Live attendance metrics" },
    { id: "b3", type: "paragraph", content: "Document exam conflicts or justified absences so evaluations stay fair and contextual." },
  ]));
  insertTpl.run("tpl_eval", "Semester Evaluation Summary", "evaluation", "Consolidated evaluation cycle progress, department scores, and member growth recommendations.", JSON.stringify([
    { id: "b1", type: "heading", level: 2, content: "Evaluation cycle summary" },
    { id: "b2", type: "data_evaluations", title: "Live evaluation status" },
    { id: "b3", type: "paragraph", content: "Highlight standout contributors and recommended training sessions." },
  ]));

  const insertReport = db.prepare(
    `INSERT INTO reports (id, title, report_type, department_id, academic_year_id, period_label, status, blocks_json, author_user_id, reviewer_user_id, approved_at, version)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  insertReport.run(
    "rep_01",
    "December 2026 Monthly HR Report",
    "monthly",
    deptIds.get("HR")!,
    yearCurrId,
    "December 2026",
    "review",
    JSON.stringify([
      { id: "r1", type: "heading", level: 2, content: "Executive summary" },
      { id: "r2", type: "paragraph", content: "December focused on launching the Fall 2026 recruitment campaign, completing our All-Hands General Assembly with high QR check-in adoption, and opening semester member evaluations." },
      { id: "r3", type: "data_members", title: "Live membership overview" },
      { id: "r4", type: "data_attendance", title: "Live attendance summary" },
      { id: "r5", type: "data_recruitment", title: "Live recruitment snapshot" },
      { id: "r6", type: "heading", level: 2, content: "Priorities before winter break" },
      { id: "r7", type: "bullets", items: ["Resolve duplicate application IT.04", "Complete remaining scheduled interviews", "Onboard accepted candidates into the unified member directory", "Approve Fall 2026 evaluations with justified-absence context"] },
    ]),
    memberUserId,
    adminId,
    null,
    2
  );
  insertReport.run(
    "rep_02",
    "November 2026 Attendance & Participation Report",
    "attendance",
    null,
    yearCurrId,
    "November 2026",
    "approved",
    JSON.stringify([
      { id: "r1", type: "heading", level: 2, content: "Attendance findings" },
      { id: "r2", type: "paragraph", content: "Overall participation stayed strong across internal workshops and department meetings. Two justified exam-week absences were logged without penalizing member scores." },
      { id: "r3", type: "data_attendance", title: "Live attendance metrics" },
      { id: "r4", type: "table", headers: ["Action item", "Owner", "Status"], rows: [["Roll out QR check-in badges", "HR Planning", "Done"], ["Review probation members attendance", "HR Evaluation", "Ongoing"]] },
    ]),
    memberUserId,
    adminId,
    "2026-12-03T16:15:00.000Z",
    1
  );
  insertReport.run(
    "rep_03",
    "Fall 2026 Recruitment Mid-Campaign Note",
    "recruitment",
    deptIds.get("HR")!,
    yearCurrId,
    "Fall 2026",
    "draft",
    JSON.stringify([
      { id: "r1", type: "heading", level: 2, content: "Mid-campaign status" },
      { id: "r2", type: "paragraph", content: "IT and Marketing lead first-choice demand. All four interview binomes are active and recording structured scorecards." },
      { id: "r3", type: "data_recruitment", title: "Live recruitment funnel" },
    ]),
    managerId,
    null,
    null,
    1
  );

  // 9. Evaluation Campaign & Evaluations (Lattice/15Five-inspired with fair attendance context)
  const evalCampId = "evc_fall_2026";
  db.prepare(
    `INSERT INTO evaluation_campaigns (id, title, period_type, academic_year_id, department_id, due_date, status, criteria_json, description, created_by)
     VALUES (?, ?, 'semester', ?, NULL, '2026-12-28', 'active', ?, ?, ?)`
  ).run(
    evalCampId,
    "Fall 2026 Semester Member Evaluation",
    yearCurrId,
    JSON.stringify(DEFAULT_EVALUATION_CRITERIA),
    "Structured end-of-semester evaluation covering commitment, attendance (excluding justified absences), teamwork, and skill growth.",
    managerId
  );

  const insertEval = db.prepare(
    `INSERT INTO evaluations (
      id, campaign_id, member_id, evaluator_user_id, scores_json, weighted_score,
      attendance_rate_snapshot, justified_context, strengths, improvements, recommendations,
      status, reviewed_by, approved_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  // Seed mix of approved, submitted, and pending evaluations
  const evalSamples: Array<{ idx: number; status: "approved" | "submitted" | "pending"; scores?: Record<string, number>; str?: string; imp?: string; rec?: string; att?: number; ctx?: string }> = [
    { idx: 0, status: "approved", scores: { attendance: 5, commitment: 5, participation: 5, teamwork: 5, skill_growth: 5 }, str: "Consistent leadership and organized HR transition.", imp: "Delegate routine checks earlier.", rec: "Continue as HR Lead.", att: 100 },
    { idx: 1, status: "approved", scores: { attendance: 5, commitment: 5, participation: 4, teamwork: 5, skill_growth: 4 }, str: "Reliable recruitment coordination and interviewer pairing.", imp: "Standardize post-interview feedback timing.", rec: "Lead spring recruitment kit.", att: 100 },
    { idx: 6, status: "approved", scores: { attendance: 5, commitment: 5, participation: 5, teamwork: 4, skill_growth: 5 }, str: "Delivered key technical prototypes and mentored L1 devs.", imp: "Share sprint summaries with Secretariat.", rec: "Lead upcoming web workshop.", att: 100 },
    { idx: 7, status: "submitted", scores: { attendance: 5, commitment: 4, participation: 4, teamwork: 5, skill_growth: 4 }, str: "Strong database rigor and collaborative spirit.", imp: "Join more cross-department events.", rec: "Co-lead SQL training.", att: 100 },
    { idx: 10, status: "submitted", scores: { attendance: 4, commitment: 4, participation: 4, teamwork: 4, skill_growth: 4 }, str: "Helpful in database migrations.", imp: "Confirm exam schedule early.", rec: "Pair on automation tasks.", att: 100, ctx: "1 justified medical absence during IT sprint." },
    { idx: 13, status: "approved", scores: { attendance: 5, commitment: 5, participation: 5, teamwork: 5, skill_growth: 4 }, str: "Secured strong sponsor leads for winter events.", imp: "Keep CRM tracking updated.", rec: "Recognize at General Assembly.", att: 100 },
    { idx: 19, status: "submitted", scores: { attendance: 5, commitment: 5, participation: 5, teamwork: 5, skill_growth: 5 }, str: "Outstanding facilitation energy at club assemblies.", imp: "Document Edufan runbooks.", rec: "Mentor probation IA members.", att: 100 },
    { idx: 25, status: "approved", scores: { attendance: 5, commitment: 5, participation: 4, teamwork: 5, skill_growth: 4 }, str: "Crisp meeting minutes (PV) delivered within 24h.", imp: "Coordinate archive naming with HR.", rec: "Standardize PV template.", att: 100 },
    { idx: 30, status: "submitted", scores: { attendance: 5, commitment: 5, participation: 4, teamwork: 4, skill_growth: 5 }, str: "High-quality video production and brand discipline.", imp: "Share asset calendar earlier.", rec: "Run Adobe/Figma crash course.", att: 100 },
    // Pending evaluations to show realistic workflow
    { idx: 2, status: "pending" },
    { idx: 3, status: "pending" },
    { idx: 8, status: "pending" },
    { idx: 14, status: "pending" },
    { idx: 20, status: "pending" },
    { idx: 31, status: "pending" },
  ];

  evalSamples.forEach((es) => {
    let wScore: number | null = null;
    if (es.scores) {
      wScore = Math.round(
        DEFAULT_EVALUATION_CRITERIA.reduce((sum, c) => sum + ((es.scores![c.key] ?? 0) / c.maxScore) * c.weight, 0) * 10
      ) / 10;
    }
    insertEval.run(
      newId("evl"),
      evalCampId,
      memberIds[es.idx],
      managerId,
      JSON.stringify(es.scores ?? {}),
      wScore,
      es.att ?? null,
      es.ctx ?? null,
      es.str ?? null,
      es.imp ?? null,
      es.rec ?? null,
      es.status,
      es.status === "approved" ? adminId : null,
      es.status === "approved" ? "2026-12-18T17:00:00.000Z" : null
    );
  });

  // 10. System Settings
  const insertSetting = db.prepare(`INSERT OR IGNORE INTO system_settings (key, value_json, updated_by) VALUES (?, ?, ?)`);
  insertSetting.run("club_profile", JSON.stringify({
    name: "House of Ideas",
    university: "University of Algiers 3",
    email: "hoi.univalger3@houseofideas.club",
    phone: "+213 660 54 98 73",
    testMode: true,
    demoDataBadge: true,
  }), adminId);
  insertSetting.run("alert_thresholds", JSON.stringify({
    interviewGraceDays: 3,
    evaluationReminderDays: 5,
    attendanceMinRate: 70,
  }), adminId);

  // 11. Initial Audit Log
  const insertAudit = db.prepare(
    `INSERT INTO audit_logs (id, actor_user_id, actor_name, action, entity_type, entity_id, summary)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  insertAudit.run(newId("aud"), adminId, "Amina Benali", "system.seed", "system", "init", "Initialized House of Ideas 2026-2027 HR workspace with official 6 departments and demo records.");
  insertAudit.run(newId("aud"), managerId, "Yacine Khelifi", "recruitment.campaign_opened", "recruitment_campaign", campId, "Opened Fall 2026 Recruitment Campaign in test mode.");
  insertAudit.run(newId("aud"), memberUserId, "Meriem Boudiaf", "report.submitted", "report", "rep_01", "Submitted December 2026 Monthly HR Report for approval.");
  insertAudit.run(newId("aud"), adminId, "Amina Benali", "report.approved", "report", "rep_02", "Approved November 2026 Attendance & Participation Report.");

  console.log("[seed] HOI-HR demo environment ready: 6 departments, 20 subdivisions, 36 members, 16 candidates, 4 attendance sessions, 3 reports, 15 evaluations.");
  return { skipped: false };
}

// Run directly via CLI (`npx tsx src/db/seed.ts`)
const isDirectRun =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].replace(/\\/g, "/").endsWith("/src/db/seed.ts");

if (isDirectRun) {
  const force = process.argv.includes("--force");
  runSeed({ force });
  resetDbHandle();
}
