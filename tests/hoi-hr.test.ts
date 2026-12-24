import assert from "node:assert/strict";
import test from "node:test";
import { getDb, resetDbHandle } from "../src/db/client";
import { runSeed } from "../src/db/seed";
import { hashPassword, hashSessionToken, verifyPassword } from "../src/lib/auth";
import { computeOperationalAlerts } from "../src/lib/alerts";
import { buildLiveAiSnapshot, runAiAssistant } from "../src/lib/ai";
import { getMemberAttendanceSummary } from "../src/lib/domain";
import { csvEscape, generateQrToken } from "../src/lib/utils";
import { OFFICIAL_DEPARTMENTS } from "../src/lib/constants";

test("HOI-HR Database & Official Organizational Structure", () => {
  process.env.DATABASE_PATH = "./data/hoi-hr-test.db";
  resetDbHandle();
  runSeed({ force: true });
  const db = getDb();

  const depts = db.prepare("SELECT code, name FROM departments ORDER BY sort_order").all() as Array<{ code: string; name: string }>;
  assert.equal(depts.length, 6, "Must have all 6 official House of Ideas departments");
  assert.deepEqual(
    depts.map((d) => d.code),
    OFFICIAL_DEPARTMENTS.map((d) => d.code)
  );

  const subs = db.prepare("SELECT COUNT(*) AS c FROM subdivisions").get() as { c: number };
  assert.equal(subs.c, 20, "Must preserve all 20 official subdivisions");

  const activeYears = db.prepare("SELECT COUNT(*) AS c FROM academic_years WHERE is_active = 1").get() as { c: number };
  assert.equal(activeYears.c, 1, "Must have exactly one active academic year");
});

test("Scenario A — Recruitment duplicate detection & onboarding integrity", () => {
  const db = getDb();
  const dup = db.prepare("SELECT COUNT(*) AS c FROM candidates WHERE is_duplicate = 1").get() as { c: number };
  assert.ok(dup.c >= 1, "Duplicate application should be detected and flagged");

  const accepted = db.prepare("SELECT id, email FROM candidates WHERE stage = 'accepted' LIMIT 1").get() as { id: string; email: string };
  assert.ok(accepted, "Must have accepted candidates ready for onboarding");
});

test("Scenario B — QR token opacity & atomic duplicate scan prevention", () => {
  const token = generateQrToken();
  assert.ok(token.startsWith("HOI-"), "QR token uses safe prefix");
  assert.ok(!token.includes("@"), "QR token must never expose emails or PII");
  assert.ok(token.length >= 16, "QR token must be unpredictable");

  const db = getDb();
  const session = db.prepare("SELECT id FROM attendance_sessions WHERE is_active = 1 LIMIT 1").get() as { id: string };
  const member = db.prepare("SELECT id FROM members WHERE is_archived = 0 LIMIT 1").get() as { id: string };

  db.prepare("DELETE FROM attendance_records WHERE session_id = ? AND member_id = ?").run(session.id, member.id);
  db.prepare(
    "INSERT INTO attendance_records (id, session_id, member_id, status, method) VALUES ('test_ar_1', ?, ?, 'present', 'qr_scan')"
  ).run(session.id, member.id);

  assert.throws(
    () => {
      db.prepare(
        "INSERT INTO attendance_records (id, session_id, member_id, status, method) VALUES ('test_ar_2', ?, ?, 'present', 'qr_scan')"
      ).run(session.id, member.id);
    },
    /UNIQUE constraint failed/i,
    "Atomic DB unique constraint must reject duplicate attendance scan"
  );
  // Cleanup test row
  db.prepare("DELETE FROM attendance_records WHERE id = 'test_ar_1'").run();
});

test("Scenario C — Fair evaluation attendance rate excludes justified absences", () => {
  const db = getDb();
  const row = db
    .prepare("SELECT member_id FROM attendance_records WHERE status = 'justified' LIMIT 1")
    .get() as { member_id: string } | undefined;
  assert.ok(row, "Seeded data should contain at least one justified absence record");
  const summary = getMemberAttendanceSummary(row.member_id);
  assert.ok(summary.justified >= 1, "Member should have a justified absence recorded");
  assert.equal(summary.countedTotal, summary.total - summary.justified, "Justified absences excluded from penalty denominator");
});

test("Scenario F — Security: password hashing, token hashing, CSV formula escaping", () => {
  const hash = hashPassword("StrongPass-2026!");
  assert.notEqual(hash, "StrongPass-2026!");
  assert.equal(verifyPassword("StrongPass-2026!", hash), true);
  assert.equal(verifyPassword("wrong", hash), false);

  const th1 = hashSessionToken("raw-token-abc");
  const th2 = hashSessionToken("raw-token-abc");
  assert.equal(th1, th2);
  assert.notEqual(th1, "raw-token-abc");

  assert.equal(csvEscape("=SUM(A1:A5)"), "'=SUM(A1:A5)", "Formula injection must be neutralized");
  assert.equal(csvEscape("@malicious"), "'@malicious");
});

test("Live Alerts & AI Grounded Fallback", async () => {
  const alerts = computeOperationalAlerts();
  assert.ok(alerts.length > 0, "Live integrity engine should surface actionable alerts");
  assert.ok(alerts.some((a) => a.kind === "duplicate_application"), "Must flag duplicate application");
  assert.ok(alerts.some((a) => a.kind === "overdue_task"), "Must flag overdue task");

  const snap = buildLiveAiSnapshot();
  const mkt = snap.departmentBreakdown.find((d) => d.code === "MKT")!;
  const aiRes = await runAiAssistant("How many active members are in the Marketing department?");
  assert.equal(aiRes.provider, "local-grounded");
  assert.ok(aiRes.answer.includes(String(mkt.count)), "AI answer must be grounded in exact live headcount");

  resetDbHandle();
});
