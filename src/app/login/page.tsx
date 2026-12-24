"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Languages, Lock, Mail, ShieldCheck } from "lucide-react";
import { AmbientRing, HoiLogo } from "@/components/brand";
import { useI18n } from "@/components/i18n-provider";
import { Button, Field, Input } from "@/components/ui";
import { CLUB } from "@/lib/constants";

export default function LoginPage() {
  const router = useRouter();
  const { t, locale, toggleLocale } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const showDemo = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

  const demoAccounts = [
    { label: t.roles.admin, email: "admin@houseofideas.club", pass: "HOI-Admin-2026!" },
    { label: t.roles.manager, email: "manager@houseofideas.club", pass: "HOI-Manager-2026!" },
    { label: t.roles.member, email: "hr@houseofideas.club", pass: "HOI-Member-2026!" },
  ];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json?.error?.message || t.login.errorDefault);
        return;
      }
      // Full navigation ensures fresh server render with the new HttpOnly cookie (avoids router cache redirect loop)
      window.location.assign("/");
    } catch {
      setError(t.login.errorNetwork);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.08fr_1fr]">
      {/* Left / Start Brand Stage */}
      <div className="relative hidden overflow-hidden bg-[#140F1E] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 55% at 18% 18%, rgba(127,17,224,0.38), transparent 70%), radial-gradient(45% 45% at 88% 82%, rgba(255,213,36,0.16), transparent 72%)",
          }}
        />
        <AmbientRing className="absolute -end-24 -bottom-24 w-[420px] opacity-80" />

        <div className="relative z-10">
          <HoiLogo showWordmark tone="ondark" subtitle={t.university} />
        </div>

        <div className="relative z-10 max-w-lg space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-hoi-gold/35 bg-hoi-gold/10 px-3 py-1 text-xs font-semibold text-hoi-gold">
            <ShieldCheck className="size-3.5" />
            {t.login.badge}
          </span>
          <h1 className="font-display text-4xl font-extrabold leading-[1.12] tracking-tight text-white xl:text-[2.65rem]">
            {t.login.heroTitle}
          </h1>
          <p className="text-[15px] font-normal leading-relaxed text-[#ece7f3]/78">
            {t.login.heroDesc}
          </p>
          <div className="flex flex-wrap gap-2 pt-1 text-xs text-[#ece7f3]/75">
            {[t.nav.planning, t.nav.recruitment, t.nav.rapport, t.nav.evaluation, t.nav.attendance].map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-medium"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="relative z-10">
          <div className="hoi-rule mb-3" />
          <div className="flex items-center justify-between text-xs text-[#ece7f3]/65">
            <span>{t.tagline}</span>
            <span dir="ltr">{CLUB.email}</span>
          </div>
        </div>
      </div>

      {/* Right / End Sign-In Form */}
      <div className="relative flex flex-col items-center justify-center bg-background p-6 sm:p-10">
        <button
          type="button"
          onClick={toggleLocale}
          className="absolute top-5 end-5 inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-xs font-bold text-foreground shadow-xs hover:border-primary/50 hover:bg-accent cursor-pointer"
          aria-label="Switch language"
        >
          <Languages className="size-3.5 text-primary" />
          <span>{t.switchLangLabel}</span>
        </button>

        {/* Mobile Brand Header Band */}
        <div className="mb-6 flex w-full max-w-md items-center justify-center rounded-[22px] bg-[#140F1E] px-6 py-5 lg:hidden">
          <HoiLogo showWordmark tone="ondark" subtitle={t.controlRoom} />
        </div>

        <div className="w-full max-w-md rounded-[24px] border border-border bg-card p-7 shadow-sm sm:p-8">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-heading">
              {t.login.title}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{t.login.subtitle}</p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <Field label={t.login.emailLabel} required>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-2.5 start-3 size-4 text-muted-foreground" />
                <Input
                  type="email"
                  required
                  dir="ltr"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@houseofideas.club"
                  className="ps-9"
                />
              </div>
            </Field>

            <Field label={t.login.passwordLabel} required>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-2.5 start-3 size-4 text-muted-foreground" />
                <Input
                  type="password"
                  required
                  dir="ltr"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.login.passwordPlaceholder}
                  className="ps-9"
                />
              </div>
            </Field>

            {error && (
              <div className="rounded-[12px] border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger">
                {error}
              </div>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? t.login.submittingBtn : t.login.submitBtn}
              <ArrowRight className="size-4 rtl:rotate-180" />
            </Button>
          </form>

          {showDemo && (
            <div className="mt-6 rounded-[16px] border-2 border-dashed border-primary/30 bg-accent/50 p-4">
              <p className="text-xs font-bold text-heading">{t.login.demoTitle}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{t.login.demoDesc}</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {demoAccounts.map((a) => (
                  <button
                    key={a.email}
                    type="button"
                    onClick={() => {
                      setEmail(a.email);
                      setPassword(a.pass);
                      setError("");
                    }}
                    className="rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-semibold text-foreground transition-colors hover:border-primary hover:text-primary cursor-pointer"
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="mt-5 text-center text-xs text-muted-foreground">
            {t.login.applicantPrompt}{" "}
            <a href="/apply/fall-2026" className="font-semibold text-primary hover:underline">
              {t.login.applicantLink}
            </a>
          </p>
          <p className="mt-1 text-center text-[10.5px] text-muted-foreground/70" dir="ltr">
            {locale === "ar" ? "House of Ideas · University of Algiers 3" : ""}
          </p>
        </div>
      </div>
    </div>
  );
}
