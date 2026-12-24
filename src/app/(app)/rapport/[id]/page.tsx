"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Printer,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { HoiLogo, PageHeader } from "@/components/brand";
import { Badge, Button, Card, Input, Textarea, apiFetch } from "@/components/ui";
import type { AiContextSnapshot } from "@/lib/ai";

interface Block {
  id: string;
  type: "heading" | "paragraph" | "bullets" | "table" | "data_members" | "data_attendance" | "data_recruitment" | "data_evaluations";
  level?: number;
  content?: string;
  title?: string;
  items?: string[];
  headers?: string[];
  rows?: string[][];
}

interface ReportDetail {
  id: string;
  title: string;
  report_type: string;
  period_label: string | null;
  status: "draft" | "review" | "approved" | "archived";
  version: number;
  author_name: string | null;
  year_name: string;
  blocks: Block[];
  liveData: AiContextSnapshot;
}

export default function ReportEditorPage() {
  const params = useParams<{ id: string }>();
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [title, setTitle] = useState("");
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const data = await apiFetch<ReportDetail>(`/api/reports/${params.id}`);
      setReport(data);
      setTitle(data.title);
      setBlocks(data.blocks);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load report");
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const save = async (nextStatus?: ReportDetail["status"]) => {
    setSaving(true);
    try {
      const res = await apiFetch<{ version: number }>(`/api/reports/${params.id}`, {
        method: "PATCH",
        body: JSON.stringify({ title, blocks, ...(nextStatus ? { status: nextStatus } : {}) }),
      });
      setReport((r) => (r ? { ...r, title, version: res.version, status: nextStatus ?? r.status } : r));
      toast.success(nextStatus ? `Report marked as ${nextStatus}` : `Saved (v${res.version})`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const addBlock = (type: Block["type"]) => {
    const id = `blk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const defaults: Record<Block["type"], Block> = {
      heading: { id, type: "heading", level: 2, content: "New section heading" },
      paragraph: { id, type: "paragraph", content: "" },
      bullets: { id, type: "bullets", items: ["First point", "Second point"] },
      table: { id, type: "table", headers: ["Item", "Owner", "Status"], rows: [["Example", "HR", "In progress"]] },
      data_members: { id, type: "data_members", title: "Live membership overview" },
      data_attendance: { id, type: "data_attendance", title: "Live attendance summary" },
      data_recruitment: { id, type: "data_recruitment", title: "Live recruitment pipeline" },
      data_evaluations: { id, type: "data_evaluations", title: "Live evaluation status" },
    };
    setBlocks((prev) => [...prev, defaults[type]]);
  };

  const updateBlock = (id: string, patch: Partial<Block>) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const removeBlock = (id: string) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  if (!report) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">Loading editor…</Card>;
  }

  const live = report.liveData;

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href="/rapport" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
          <ArrowLeft className="size-3.5" /> Back to reports
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={report.status === "approved" ? "success" : report.status === "review" ? "warning" : "info"}>
            {report.status} · v{report.version}
          </Badge>
          <a href={`/api/reports/${report.id}/export?format=docx`}>
            <Button variant="outline" size="sm"><Download className="size-3.5" /> DOCX</Button>
          </a>
          <a href={`/api/reports/${report.id}/export?format=xlsx`}>
            <Button variant="outline" size="sm"><Download className="size-3.5" /> Excel</Button>
          </a>
          <a href={`/api/reports/${report.id}/export?format=csv`}>
            <Button variant="outline" size="sm"><Download className="size-3.5" /> CSV</Button>
          </a>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="size-3.5" /> Print / PDF
          </Button>
          <Button variant="outline" size="sm" onClick={() => save()} disabled={saving}>
            <Save className="size-3.5" /> {saving ? "Saving…" : "Save"}
          </Button>
          {report.status === "draft" && (
            <Button size="sm" variant="soft" onClick={() => save("review")}>
              <Send className="size-3.5" /> Submit review
            </Button>
          )}
          {report.status !== "approved" && (
            <Button size="sm" onClick={() => save("approved")}>
              <CheckCircle2 className="size-3.5" /> Approve
            </Button>
          )}
        </div>
      </div>

      {/* Block Editor Paper Sheet */}
      <Card className="print-sheet mx-auto max-w-4xl space-y-5 p-6 sm:p-10">
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div className="min-w-0 flex-1 space-y-2">
            <HoiLogo showWordmark tone="onlight" subtitle={`Academic year ${report.year_name} · ${report.period_label || report.report_type}`} />
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-transparent font-display text-2xl font-extrabold tracking-tight text-heading outline-none sm:text-3xl"
            />
          </div>
        </div>

        <div className="space-y-4">
          {blocks.map((b) => (
            <div key={b.id} className="group relative rounded-[14px] border border-transparent p-2 transition-colors hover:border-border">
              <button
                type="button"
                onClick={() => removeBlock(b.id)}
                className="no-print absolute top-2 right-2 hidden rounded-full p-1 text-muted-foreground hover:bg-danger-soft hover:text-danger group-hover:flex cursor-pointer"
                aria-label="Remove block"
              >
                <Trash2 className="size-3.5" />
              </button>

              {b.type === "heading" && (
                <Input
                  value={b.content || ""}
                  onChange={(e) => updateBlock(b.id, { content: e.target.value })}
                  className="border-none bg-transparent px-0 font-display text-xl font-bold text-foreground shadow-none"
                />
              )}

              {b.type === "paragraph" && (
                <Textarea
                  value={b.content || ""}
                  onChange={(e) => updateBlock(b.id, { content: e.target.value })}
                  placeholder="Write paragraph text…"
                  className="border-none bg-transparent px-0 text-sm leading-relaxed shadow-none"
                />
              )}

              {b.type === "bullets" && (
                <Textarea
                  value={(b.items || []).join("\n")}
                  onChange={(e) => updateBlock(b.id, { items: e.target.value.split("\n") })}
                  placeholder="One bullet per line…"
                  className="bg-background text-sm"
                />
              )}

              {b.type === "table" && (
                <div className="overflow-x-auto rounded-[12px] border border-border">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-secondary/60">
                      <tr>
                        {(b.headers || []).map((h, i) => (
                          <th key={i} className="px-3 py-2 font-bold">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(b.rows || []).map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-3 py-2">{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* LIVE DATA EMBED BLOCKS — auto-synced from unified SQLite database! */}
              {b.type === "data_members" && (
                <div className="rounded-[14px] border border-primary/25 bg-accent/40 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="font-display text-sm font-bold text-heading">{b.title || "Live membership overview"}</p>
                    <Badge variant="gold">Live data</Badge>
                  </div>
                  <div className="grid gap-2 text-xs sm:grid-cols-3">
                    {live.departmentBreakdown.map((d) => (
                      <div key={d.code} className="flex items-center justify-between rounded-xl bg-card px-3 py-2 border border-border">
                        <span className="font-semibold">{d.name}</span>
                        <span className="num font-bold">{d.count}/{d.target}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {b.type === "data_attendance" && (
                <div className="rounded-[14px] border border-primary/25 bg-accent/40 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="font-display text-sm font-bold text-heading">{b.title || "Live attendance summary"}</p>
                    <Badge variant="gold">Live data</Badge>
                  </div>
                  <p className="text-sm">
                    <strong className="num text-xl font-extrabold text-heading">{live.attendance.presentRate}%</strong>{" "}
                    fair participation rate (excl. justified absences) across{" "}
                    <strong className="num">{live.attendance.sessions}</strong> sessions and{" "}
                    <strong className="num">{live.attendance.totalRecords}</strong> records.
                  </p>
                </div>
              )}

              {b.type === "data_recruitment" && (
                <div className="rounded-[14px] border border-primary/25 bg-accent/40 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="font-display text-sm font-bold text-heading">{b.title || "Live recruitment snapshot"}</p>
                    <Badge variant="gold">Live data</Badge>
                  </div>
                  <p className="text-xs text-foreground">
                    <strong className="num">{live.recruitment.totalCandidates}</strong> candidates ·{" "}
                    <strong className="num">{live.recruitment.byStage.accepted ?? 0}</strong> accepted ·{" "}
                    <strong className="num">{live.recruitment.pendingInterviews}</strong> scheduled interviews ·{" "}
                    <strong className="num">{live.recruitment.duplicates}</strong> flagged duplicate(s).
                  </p>
                </div>
              )}

              {b.type === "data_evaluations" && (
                <div className="rounded-[14px] border border-primary/25 bg-accent/40 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="font-display text-sm font-bold text-heading">{b.title || "Live evaluation status"}</p>
                    <Badge variant="gold">Live data</Badge>
                  </div>
                  <p className="text-xs text-foreground">
                    <strong className="num">{live.evaluations.approved}</strong> approved ·{" "}
                    <strong className="num">{live.evaluations.submitted}</strong> submitted ·{" "}
                    <strong className="num">{live.evaluations.pending}</strong> pending.
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Add Block Toolbar (hidden on print) */}
        <div className="no-print border-t border-dashed border-border pt-4">
          <p className="mb-2 text-xs font-semibold text-muted-foreground">Insert block</p>
          <div className="flex flex-wrap gap-1.5">
            <Button size="sm" variant="outline" onClick={() => addBlock("heading")}>+ Heading</Button>
            <Button size="sm" variant="outline" onClick={() => addBlock("paragraph")}>+ Paragraph</Button>
            <Button size="sm" variant="outline" onClick={() => addBlock("bullets")}>+ Bullet list</Button>
            <Button size="sm" variant="soft" onClick={() => addBlock("data_members")}>+ Live members</Button>
            <Button size="sm" variant="soft" onClick={() => addBlock("data_attendance")}>+ Live attendance</Button>
            <Button size="sm" variant="soft" onClick={() => addBlock("data_recruitment")}>+ Live recruitment</Button>
            <Button size="sm" variant="soft" onClick={() => addBlock("data_evaluations")}>+ Live evaluations</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
