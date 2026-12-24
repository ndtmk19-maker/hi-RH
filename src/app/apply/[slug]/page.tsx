"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, Languages, Send } from "lucide-react";
import { HoiLogo } from "@/components/brand";
import { useI18n } from "@/components/i18n-provider";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";

interface DeptOption {
  id: string;
  code: string;
  name: string;
  color_hex: string;
  description: string;
}

export default function PublicApplyPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const { t, toggleLocale } = useI18n();
  const [campaign, setCampaign] = useState<{ title: string; description: string; status: string } | null>(null);
  const [departments, setDepartments] = useState<DeptOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [refCode, setRefCode] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    faculty: "",
    academicLevel: "L2",
    firstChoiceDeptId: "",
    secondChoiceDeptId: "",
    motivation: "",
    skills: "",
    availability: "",
  });

  useEffect(() => {
    fetch(`/api/public/apply/${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!json.ok) {
          setNotFound(true);
          return;
        }
        setCampaign(json.data.campaign);
        setDepartments(json.data.departments);
        if (json.data.departments[0]) {
          setForm((f) => ({ ...f, firstChoiceDeptId: json.data.departments[0].id }));
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch(`/api/public/apply/${encodeURIComponent(slug)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          secondChoiceDeptId: form.secondChoiceDeptId || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json?.error?.message || "Could not submit your application.");
        return;
      }
      setRefCode(json.data.referenceCode);
    } catch {
      setError(t.login.errorNetwork);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-[#140F1E] px-4 py-6 text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <HoiLogo showWordmark tone="ondark" subtitle={t.university} />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLocale}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
            >
              <Languages className="size-3.5 text-hoi-gold" />
              <span>{t.switchLangLabel}</span>
            </button>
            <span className="hidden rounded-full border border-hoi-gold/40 bg-hoi-gold/10 px-3 py-1 text-xs font-semibold text-hoi-gold sm:inline-flex">
              {t.apply.badge}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8">
        {loading ? (
          <div className="rounded-[20px] border border-border bg-card p-10 text-center text-sm text-muted-foreground">
            {t.apply.loading}
          </div>
        ) : notFound || !campaign ? (
          <div className="rounded-[20px] border border-border bg-card p-10 text-center">
            <h1 className="font-display text-xl font-bold text-heading">{t.apply.unavailableTitle}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{t.apply.unavailableDesc}</p>
          </div>
        ) : refCode ? (
          <div className="rounded-[24px] border border-border bg-card p-10 text-center shadow-sm">
            <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
              <CheckCircle2 className="size-8" />
            </span>
            <h1 className="font-display text-2xl font-extrabold text-heading">{t.apply.receivedTitle}</h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{t.apply.receivedDesc}</p>
            <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-4 py-2 font-mono text-sm font-semibold">
              {t.apply.reference}: <span className="text-heading" dir="ltr">{refCode}</span>
            </div>
          </div>
        ) : (
          <div className="rounded-[24px] border border-border bg-card p-6 shadow-sm sm:p-8">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-heading">{campaign.title}</h1>
            {campaign.description && <p className="mt-1.5 text-sm text-muted-foreground">{campaign.description}</p>}
            <div className="hoi-rule my-5" />

            {campaign.status !== "open" ? (
              <p className="rounded-[12px] bg-warning-soft px-4 py-3 text-sm font-medium text-warning">
                {t.apply.closedMsg}
              </p>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={t.fullName} required>
                    <Input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                  </Field>
                  <Field label={t.email} required>
                    <Input type="email" dir="ltr" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@etu.univ-alger3.dz" />
                  </Field>
                  <Field label={t.phone} required>
                    <Input dir="ltr" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+213 ..." />
                  </Field>
                  <Field label={t.apply.level} required>
                    <Select value={form.academicLevel} onChange={(e) => setForm({ ...form, academicLevel: e.target.value })}>
                      {["L1", "L2", "L3", "M1", "M2", "Doctorate"].map((l) => (
                        <option key={l} value={l}>{l}</option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <Field label={t.apply.faculty} required>
                  <Input required value={form.faculty} onChange={(e) => setForm({ ...form, faculty: e.target.value })} />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={t.apply.firstChoice} required>
                    <Select value={form.firstChoiceDeptId} onChange={(e) => setForm({ ...form, firstChoiceDeptId: e.target.value })}>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>{t.departments.names[d.code] || d.name}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={t.apply.secondChoice}>
                    <Select value={form.secondChoiceDeptId} onChange={(e) => setForm({ ...form, secondChoiceDeptId: e.target.value })}>
                      <option value="">{t.apply.none}</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>{t.departments.names[d.code] || d.name}</option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <Field label={t.apply.motivation} required>
                  <Textarea required minLength={20} value={form.motivation} onChange={(e) => setForm({ ...form, motivation: e.target.value })} placeholder={t.apply.motivationPlaceholder} />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={t.apply.skills}>
                    <Input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder={t.apply.skillsPlaceholder} />
                  </Field>
                  <Field label={t.apply.availability}>
                    <Input value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} placeholder={t.apply.availabilityPlaceholder} />
                  </Field>
                </div>

                {error && (
                  <p className="rounded-[12px] bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger">{error}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <p className="text-xs text-muted-foreground">{t.apply.privacyNote}</p>
                  <Button type="submit" size="lg" disabled={submitting}>
                    <Send className="size-4 rtl:rotate-180" />
                    {submitting ? t.apply.submittingBtn : t.apply.submitBtn}
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
