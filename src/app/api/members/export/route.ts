import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { defineRoute } from "@/lib/api";
import { getDb } from "@/db/client";
import { csvEscape } from "@/lib/utils";
import { logAudit } from "@/lib/domain";

export const GET = defineRoute(["admin", "manager", "member"], async ({ req, user }) => {
  const format = (req.nextUrl.searchParams.get("format") || "xlsx").toLowerCase();
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT m.member_code, m.full_name, m.email, m.phone, m.faculty, m.academic_level,
              d.name AS dept_name, s.name AS sub_name, m.role_title, m.status, m.joined_at, m.availability
       FROM members m
       JOIN departments d ON d.id = m.department_id
       LEFT JOIN subdivisions s ON s.id = m.subdivision_id
       WHERE m.is_archived = 0
       ORDER BY d.sort_order, m.full_name`
    )
    .all() as Array<Record<string, string | null>>;

  logAudit({
    actor: user,
    action: "member.exported",
    entityType: "member",
    summary: `Exported ${rows.length} member records as ${format.toUpperCase()}.`,
  });

  const headers = [
    "Member Code",
    "Full Name",
    "Email",
    "Phone",
    "Faculty",
    "Level",
    "Department",
    "Subdivision",
    "Role",
    "Status",
    "Joined Date",
    "Availability",
  ];

  if (format === "csv") {
    const lines = [
      headers.map(csvEscape).join(","),
      ...rows.map((r) =>
        [
          r.member_code,
          r.full_name,
          r.email,
          r.phone,
          r.faculty,
          r.academic_level,
          r.dept_name,
          r.sub_name,
          r.role_title,
          r.status,
          r.joined_at,
          r.availability,
        ]
          .map(csvEscape)
          .join(",")
      ),
    ];
    return new NextResponse(lines.join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="HOI-Members-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = "House of Ideas HR Management System";
  const ws = wb.addWorksheet("HOI Members");
  ws.addRow(headers);
  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF6D0DC2" } };
  for (const r of rows) {
    ws.addRow([
      r.member_code ?? "",
      r.full_name ?? "",
      r.email ?? "",
      r.phone ?? "",
      r.faculty ?? "",
      r.academic_level ?? "",
      r.dept_name ?? "",
      r.sub_name ?? "",
      r.role_title ?? "",
      r.status ?? "",
      r.joined_at ?? "",
      r.availability ?? "",
    ]);
  }
  ws.columns.forEach((col) => {
    col.width = 20;
  });

  const buf = await wb.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(buf as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="HOI-Members-${new Date().toISOString().slice(0, 10)}.xlsx"`,
    },
  });
});
