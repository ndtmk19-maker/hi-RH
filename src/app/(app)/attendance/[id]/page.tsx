"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  Lock,
  Search,
  Unlock,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/brand";
import { useI18n } from "@/components/i18n-provider";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DeptChip,
  Input,
  apiFetch,
} from "@/components/ui";
import { formatTime } from "@/lib/utils";

interface AttendanceRecord {
  id: string;
  member_id: string;
  member_code: string;
  full_name: string;
  dept_code: string;
  dept_color: string;
  status: string;
  method: string;
  justification: string | null;
  recorded_at: string;
}

interface RosterMember {
  id: string;
  member_code: string;
  qr_token: string;
  full_name: string;
  role_title: string;
  dept_code: string;
  dept_color: string;
}

interface ScanFeedback {
  result: "recorded" | "already_scanned" | "invalid_qr" | "updated";
  message: string;
}

export default function AttendanceSessionDetailPage() {
  const params = useParams<{ id: string }>();
  const { t } = useI18n();
  const [session, setSession] = useState<{ id: string; title: string; type: string; session_date: string; isActive: boolean } | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [manualCode, setManualCode] = useState("");
  const [search, setSearch] = useState("");
  const [feedback, setFeedback] = useState<ScanFeedback | null>(null);
  const [camActive, setCamActive] = useState(false);
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const busyScanRef = useRef(false);

  const load = async () => {
    try {
      const data = await apiFetch<{
        session: { id: string; title: string; type: string; session_date: string; isActive: boolean };
        records: AttendanceRecord[];
        roster: RosterMember[];
      }>(`/api/attendance/${params.id}`);
      setSession(data.session);
      setRecords(data.records);
      setRoster(data.roster);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load session");
    }
  };

  useEffect(() => {
    load();
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const submitQr = async (qrToken: string) => {
    if (!qrToken.trim() || busyScanRef.current) return;
    busyScanRef.current = true;
    try {
      const res = await apiFetch<ScanFeedback>(`/api/attendance/${params.id}/scan`, {
        method: "POST",
        body: JSON.stringify({ qrToken: qrToken.trim(), method: "qr_scan", status: "present" }),
      });
      setFeedback(res);
      if (res.result === "recorded") toast.success(res.message);
      else if (res.result === "already_scanned") toast.warning(res.message);
      else toast.error(res.message);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Scan failed");
    } finally {
      setTimeout(() => { busyScanRef.current = false; }, 1100);
    }
  };

  const markManual = async (memberId: string, status: "present" | "late" | "justified" | "absent") => {
    try {
      const justification = status === "justified" ? window.prompt("Optional justification (e.g. exam overlap, medical):") || "" : null;
      const res = await apiFetch<ScanFeedback>(`/api/attendance/${params.id}/scan`, {
        method: "POST",
        body: JSON.stringify({ memberId, method: "manual", status, justification }),
      });
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  const toggleCamera = async () => {
    if (camActive) {
      if (scannerRef.current) {
        await scannerRef.current.stop().catch(() => {});
        scannerRef.current.clear();
        scannerRef.current = null;
      }
      setCamActive(false);
      return;
    }
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = new Html5Qrcode("hoi-qr-reader");
      scannerRef.current = scanner;
      setCamActive(true);
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          submitQr(decodedText);
        },
        () => {}
      );
    } catch {
      toast.error("Camera unavailable or permission denied. Use manual QR/member code check-in below.");
      setCamActive(false);
    }
  };

  const toggleSessionLock = async () => {
    if (!session) return;
    try {
      await apiFetch(`/api/attendance/${params.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !session.isActive }),
      });
      toast.success(session.isActive ? "Session closed (history preserved)" : "Session reopened for scans");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  if (!session) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">Loading session…</Card>;
  }

  const recordByMember = new Map(records.map((r) => [r.member_id, r]));
  const filteredRoster = roster.filter(
    (m) =>
      !search.trim() ||
      m.full_name.toLowerCase().includes(search.toLowerCase()) ||
      m.member_code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <Link href="/attendance" className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
        <ArrowLeft className="size-3.5 rtl:rotate-180" /> {t.back}
      </Link>

      <PageHeader
        title={session.title}
        description={`${session.type.replace("_", " ")} · ${session.session_date} · ${records.length} / ${roster.length}`}
        actions={
          <Button variant="outline" size="sm" onClick={toggleSessionLock}>
            {session.isActive ? <Lock className="size-3.5" /> : <Unlock className="size-3.5" />}
            {session.isActive ? t.attendance.closeSession : t.attendance.reopenSession}
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Scanner Panel */}
        <Card className="lg:col-span-2">
          <CardHeader
            title={t.attendance.scannerTitle}
            description={t.attendance.scannerDesc}
          />
          <CardBody className="space-y-4">
            <div className="overflow-hidden rounded-[16px] border-2 border-dashed border-primary/30 bg-[#140F1E] p-3 text-center">
              <div id="hoi-qr-reader" className={camActive ? "min-h-[240px] w-full" : "hidden"} />
              {!camActive && (
                <div className="flex flex-col items-center gap-3 py-8 text-white/80">
                  <Camera className="size-9 text-hoi-gold" />
                  <p className="text-xs max-w-xs">
                    {session.isActive ? t.attendance.scannerDesc : t.attendance.closed}
                  </p>
                </div>
              )}
            </div>

            {session.isActive && (
              <Button
                variant={camActive ? "danger" : "primary"}
                className="w-full"
                onClick={toggleCamera}
              >
                {camActive ? <CameraOff className="size-4" /> : <Camera className="size-4" />}
                {camActive ? t.attendance.stopCamera : t.attendance.startCamera}
              </Button>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitQr(manualCode);
                setManualCode("");
              }}
              className="flex gap-2"
            >
              <Input
                value={manualCode}
                dir="ltr"
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="HOI-2026-001"
                disabled={!session.isActive}
              />
              <Button type="submit" variant="soft" disabled={!session.isActive}>
                {t.attendance.checkIn}
              </Button>
            </form>

            {feedback && (
              <div
                className={`flex items-start gap-2.5 rounded-[14px] p-3.5 text-xs font-semibold ${
                  feedback.result === "recorded"
                    ? "bg-success-soft text-success"
                    : feedback.result === "already_scanned"
                      ? "bg-warning-soft text-warning"
                      : "bg-danger-soft text-danger"
                }`}
              >
                {feedback.result === "recorded" ? (
                  <CheckCircle2 className="size-4 shrink-0" />
                ) : feedback.result === "already_scanned" ? (
                  <AlertTriangle className="size-4 shrink-0" />
                ) : (
                  <XCircle className="size-4 shrink-0" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Roster Panel */}
        <Card className="lg:col-span-3">
          <CardHeader
            title={t.attendance.rosterTitle}
            description={t.attendance.rosterDesc}
          />
          <CardBody className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 start-3 size-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.members.searchPlaceholder}
                className="ps-9"
              />
            </div>

            <div className="max-h-[480px] divide-y divide-border overflow-y-auto rounded-[14px] border border-border">
              {filteredRoster.map((m) => {
                const rec = recordByMember.get(m.id);
                return (
                  <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-bold text-foreground">{m.full_name}</p>
                        <DeptChip code={m.dept_code} colorHex={m.dept_color} />
                      </div>
                      <p className="font-mono text-[10.5px] text-muted-foreground">
                        {m.member_code}
                        {rec ? ` · ${rec.method.replace("_", " ")} at ${formatTime(rec.recorded_at)}` : ""}
                        {rec?.justification ? ` · ${rec.justification}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      {rec && (
                        <Badge
                          variant={
                            rec.status === "present"
                              ? "success"
                              : rec.status === "late"
                                ? "warning"
                                : rec.status === "justified"
                                  ? "info"
                                  : "danger"
                          }
                          className="mr-1"
                        >
                          {rec.status}
                        </Badge>
                      )}
                      {(["present", "late", "justified", "absent"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => markManual(m.id, st)}
                          className="rounded-full border border-border bg-background px-2 py-0.5 text-[10.5px] font-semibold capitalize text-foreground hover:border-primary hover:text-primary cursor-pointer"
                        >
                          {st[0].toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] text-muted-foreground">{t.attendance.quickHint}</p>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
