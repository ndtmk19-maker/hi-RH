import ExcelJS from "exceljs";
import { defineRoute, ok } from "@/lib/api";
import { getDb } from "@/db/client";
import { BadRequestError } from "@/lib/errors";
import {
  addMemberTimeline,
  generateNextMemberCode,
  getActiveAcademicYearId,
  logAudit,
} from "@/lib/domain";
import { generateQrToken, newId } from "@/lib/utils";

/**
 * Bulk import members from CSV or Excel (.xlsx), with automatic duplicate detection by email.
 */
export const POST = defineRoute(["admin", "manager"], async ({ req, user }) => {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new BadRequestError("Please attach a CSV or XLSX file.");
  if (file.size > 5 * 1024 * 1024) throw new BadRequestError("File exceeds 5 MB limit.");

  const ext = file.name.toLowerCase().split(".").pop() || "";
  const rawRows: Array<Record<string, string>> = [];

  if (ext === "csv") {
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) throw new BadRequestError("CSV file must contain a header row and at least one member.");
    const parseLine = (line: string): string[] => {
      const out: string[] = [];
      let cur = "";
      let inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"' && line[i + 1] === '"' && inQ) { cur += '"'; i++; }
        else if (ch === '"') inQ = !inQ;
        else if (ch === "," && !inQ) { out.push(cur.trim()); cur = ""; }
        else cur += ch;
      }
      out.push(cur.trim());
      return out;
    };
    const headers = parseLine(lines[0]).map((h) => h.toLowerCase().trim());
    for (let i = 1; i < lines.length; i++) {
      const cols = parseLine(lines[i]);
      const obj: Record<string, string> = {};
      headers.forEach((h, idx) => { obj[h] = cols[idx] ?? ""; });
      rawRows.push(obj);
    }
  } else if (ext === "xlsx") {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await file.arrayBuffer());
    const ws = wb.worksheets[0];
    if (!ws) throw new BadRequestError("Excel workbook is empty.");
    const headers: string[] = [];
    ws.getRow(1).eachCell((cell, colNum) => {
      headers[colNum] = String(cell.value ?? "").toLowerCase().trim();
    });
    ws.eachRow((row, rowNum) => {
      if (rowNum === 1) return;
      const obj: Record<string, string> = {};
      headers.forEach((h, colNum) => {
        if (!h) return;
        const val = row.getCell(colNum).value;
        obj[h] = val === null || val === undefined ? "" : String(val).trim();
      });
      rawRows.push(obj);
    });
  } else {
    throw new BadRequestError("Unsupported format. Upload .xlsx or .csv.");
  }

  const db = getDb();
  const yearId = getActiveAcademicYearId();
  const yearRow = db.prepare(`SELECT name FROM academic_years WHERE id = ?`).get(yearId) as { name: string };
  const depts = db.prepare(`SELECT id, code, name FROM departments`).all() as Array<{ id: string; code: string; name: string }>;
  const findDept = (raw: string) => {
    const s = raw.toLowerCase().trim();
    return depts.find((d) => d.code.toLowerCase() === s || d.name.toLowerCase() === s) || depts[0];
  };

  let createdCount = 0;
  let skippedDuplicates = 0;
  const errors: string[] = [];

  for (let i = 0; i < rawRows.length; i++) {
    const r = rawRows[i];
    const fullName = r["full name"] || r["fullname"] || r["name"] || "";
    const email = (r["email"] || "").toLowerCase().trim();
    const phone = r["phone"] || "";
    const deptRaw = r["department"] || r["dept"] || "HR";
    const roleTitle = r["role"] || "Member";
    const level = r["level"] || r["academic level"] || "";
    const faculty = r["faculty"] || "";

    if (!fullName) {
      errors.push(`Row ${i + 2}: missing full name.`);
      continue;
    }
    if (email) {
      const dup = db
        .prepare(`SELECT id FROM members WHERE lower(email) = ? AND is_archived = 0`)
        .get(email);
      if (dup) {
        skippedDuplicates++;
        continue;
      }
    }

    const dept = findDept(deptRaw);
    const id = newId("mem");
    const code = generateNextMemberCode(yearRow.name);
    db.prepare(
      `INSERT INTO members (id, member_code, qr_token, full_name, email, phone, faculty, academic_level, department_id, role_title, status, joined_at, academic_year_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`
    ).run(id, code, generateQrToken(), fullName, email || null, phone || null, faculty || null, level || null, dept.id, roleTitle, new Date().toISOString().slice(0, 10), yearId);

    addMemberTimeline({
      memberId: id,
      eventType: "imported",
      title: "Imported via spreadsheet",
      description: `Added from ${file.name}.`,
      actorUserId: user.id,
    });
    createdCount++;
  }

  logAudit({
    actor: user,
    action: "member.imported",
    entityType: "member",
    summary: `Imported ${createdCount} member(s) from ${file.name} (${skippedDuplicates} duplicates skipped).`,
  });

  return ok({ createdCount, skippedDuplicates, errors });
});
