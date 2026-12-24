import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { defineRoute } from "@/lib/api";
import { getDb } from "@/db/client";
import { NotFoundError } from "@/lib/errors";
import { buildLiveAiSnapshot } from "@/lib/ai";
import { csvEscape, safeJsonParse, slugify } from "@/lib/utils";
import { logAudit } from "@/lib/domain";

interface ReportBlock {
  id: string;
  type: string;
  level?: number;
  content?: string;
  title?: string;
  items?: string[];
  headers?: string[];
  rows?: string[][];
}

export const GET = defineRoute<{ id: string }>(["admin", "manager", "member"], async ({ req, user, params }) => {
  const format = (req.nextUrl.searchParams.get("format") || "docx").toLowerCase();
  const db = getDb();
  const r = db
    .prepare(
      `SELECT r.*, u.name AS author_name, ay.name AS year_name
       FROM reports r
       LEFT JOIN users u ON u.id = r.author_user_id
       JOIN academic_years ay ON ay.id = r.academic_year_id
       WHERE r.id = ?`
    )
    .get(params.id) as Record<string, string | null> | undefined;
  if (!r) throw new NotFoundError("Report not found.");

  const blocks = safeJsonParse<ReportBlock[]>(r.blocks_json, []);
  const live = buildLiveAiSnapshot();
  const baseName = slugify(r.title || "hoi-report") || "hoi-report";

  logAudit({ actor: user, action: "report.exported", entityType: "report", entityId: params.id, summary: `Exported report "${r.title}" as ${format.toUpperCase()}.` });

  if (format === "csv") {
    const lines = [
      ["Section", "Content"].map(csvEscape).join(","),
      ...blocks.map((b) => [b.type, b.content || b.title || (b.items || []).join("; ")].map(csvEscape).join(",")),
      ["Live Members", `Active: ${live.activeMembers}, Probation: ${live.probationMembers}`].map(csvEscape).join(","),
      ["Live Attendance", `${live.attendance.presentRate}% across ${live.attendance.sessions} sessions`].map(csvEscape).join(","),
    ];
    return new NextResponse(lines.join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${baseName}.csv"`,
      },
    });
  }

  if (format === "xlsx") {
    const wb = new ExcelJS.Workbook();
    wb.creator = "House of Ideas HR";
    const ws = wb.addWorksheet("Report Summary");
    ws.addRow(["House of Ideas — HR Report", r.title || ""]).font = { bold: true, size: 13 };
    ws.addRow(["Period", r.period_label || "—"]);
    ws.addRow(["Academic Year", r.year_name || "—"]);
    ws.addRow(["Status", r.status || "draft"]);
    ws.addRow(["Author", r.author_name || "HR Team"]);
    ws.addRow([]);
    ws.addRow(["Department", "Active Members", "Target Headcount"]).font = { bold: true };
    live.departmentBreakdown.forEach((d) => ws.addRow([`${d.name} (${d.code})`, d.count, d.target]));
    ws.addRow([]);
    ws.addRow(["Attendance Rate", `${live.attendance.presentRate}%`]);
    ws.addRow(["Recruitment Candidates", live.recruitment.totalCandidates]);
    ws.columns.forEach((c) => { c.width = 28; });
    const buf = await wb.xlsx.writeBuffer();
    return new NextResponse(new Uint8Array(buf as ArrayBuffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${baseName}.xlsx"`,
      },
    });
  }

  // Branded DOCX export
  const children: Array<Paragraph | Table> = [
    new Paragraph({
      children: [new TextRun({ text: "HOUSE OF IDEAS · UNIVERSITY OF ALGIERS 3", bold: true, color: "6D0DC2", size: 18 })],
      spacing: { after: 80 },
    }),
    new Paragraph({ text: r.title || "HR Report", heading: HeadingLevel.TITLE, spacing: { after: 120 } }),
    new Paragraph({
      children: [
        new TextRun({ text: `Period: ${r.period_label || "—"}  |  Academic Year: ${r.year_name || "—"}  |  Status: ${(r.status || "draft").toUpperCase()}  |  Author: ${r.author_name || "HR Team"}`, color: "565371", size: 20 }),
      ],
      spacing: { after: 280 },
    }),
  ];

  for (const b of blocks) {
    if (b.type === "heading") {
      children.push(new Paragraph({ text: b.content || "", heading: HeadingLevel.HEADING_2, spacing: { before: 240, after: 100 } }));
    } else if (b.type === "paragraph") {
      children.push(new Paragraph({ text: b.content || "", spacing: { after: 140 } }));
    } else if (b.type === "bullets") {
      for (const item of b.items || []) {
        children.push(new Paragraph({ text: item, bullet: { level: 0 }, spacing: { after: 60 } }));
      }
    } else if (b.type === "data_members") {
      children.push(new Paragraph({ text: b.title || "Live Membership Overview", heading: HeadingLevel.HEADING_3, spacing: { before: 180, after: 80 } }));
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({ children: ["Department", "Active", "Target"].map((h) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })] })] })) }),
            ...live.departmentBreakdown.map((d) => new TableRow({ children: [d.name, String(d.count), String(d.target)].map((v) => new TableCell({ children: [new Paragraph(v)] })) })),
          ],
        })
      );
    } else if (b.type === "data_attendance") {
      children.push(new Paragraph({ text: `${b.title || "Attendance Summary"}: ${live.attendance.presentRate}% fair participation across ${live.attendance.sessions} sessions (${live.attendance.totalRecords} records).`, spacing: { before: 140, after: 140 } }));
    } else if (b.type === "data_recruitment") {
      children.push(new Paragraph({ text: `${b.title || "Recruitment Snapshot"}: ${live.recruitment.totalCandidates} total candidates, ${live.recruitment.byStage.accepted ?? 0} accepted, ${live.recruitment.pendingInterviews} pending interviews, ${live.recruitment.duplicates} duplicate(s).`, spacing: { before: 140, after: 140 } }));
    } else if (b.type === "data_evaluations") {
      children.push(new Paragraph({ text: `${b.title || "Evaluation Status"}: ${live.evaluations.approved} approved, ${live.evaluations.submitted} submitted, ${live.evaluations.pending} pending.`, spacing: { before: 140, after: 140 } }));
    } else if (b.type === "table" && b.headers?.length) {
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({ children: b.headers.map((h) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })] })] })) }),
            ...(b.rows || []).map((row) => new TableRow({ children: row.map((cell) => new TableCell({ children: [new Paragraph(cell)] })) })),
          ],
        })
      );
    }
  }

  const doc = new Document({ sections: [{ children }] });
  const buf = await Packer.toBuffer(doc);
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${baseName}.docx"`,
    },
  });
});
