"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Archive,
  BellRing,
  Building2,
  CalendarDays,
  ChartNoAxesCombined,
  CircleHelp,
  ClipboardCheck,
  FileText,
  FlaskConical,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  QrCode,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Sun,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { AuthUser } from "@/lib/auth";
import type { Translations } from "@/lib/i18n";
import { AmbientRing, HoiLogo, PageRule } from "@/components/brand";
import { useTheme } from "@/components/theme-provider";
import { useI18n } from "@/components/i18n-provider";
import { Button, Modal, apiFetch } from "@/components/ui";
import { cn } from "@/lib/utils";

interface NavItem {
  key: keyof Translations["nav"];
  href: string;
  icon: React.ElementType;
  badgeKey?: "alerts";
}

const NAV_GROUPS: Array<{ key: keyof Translations["navGroups"]; items: NavItem[] }> = [
  {
    key: "workspace",
    items: [
      { key: "overview", href: "/", icon: LayoutDashboard },
      { key: "alerts", href: "/alerts", icon: BellRing, badgeKey: "alerts" },
      { key: "members", href: "/members", icon: Users },
      { key: "departments", href: "/departments", icon: Building2 },
    ],
  },
  {
    key: "operations",
    items: [
      { key: "planning", href: "/planning", icon: CalendarDays },
      { key: "recruitment", href: "/recruitment", icon: UserPlus },
      { key: "rapport", href: "/rapport", icon: FileText },
      { key: "evaluation", href: "/evaluation", icon: ClipboardCheck },
    ],
  },
  {
    key: "tools",
    items: [
      { key: "attendance", href: "/attendance", icon: QrCode },
      { key: "analytics", href: "/analytics", icon: ChartNoAxesCombined },
      { key: "archives", href: "/archives", icon: Archive },
      { key: "ai", href: "/ai", icon: Sparkles },
      { key: "settings", href: "/settings", icon: Settings },
      { key: "help", href: "/help", icon: CircleHelp },
    ],
  },
];

const QUICK_SEARCH_ROUTES = NAV_GROUPS.flatMap((g) =>
  g.items.map((item) => ({ ...item, groupKey: g.key }))
);

interface HeaderMeta {
  alertCount: number;
  highAlertCount: number;
  activeYear: string;
  testMode: boolean;
}

export function AppShell({
  user,
  initialMeta,
  children,
}: {
  user: AuthUser;
  initialMeta: HeaderMeta;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { t, locale, toggleLocale } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [meta, setMeta] = useState<HeaderMeta>(initialMeta);
  const [refreshing, setRefreshing] = useState(false);
  const [liveTime, setLiveTime] = useState("");
  const [searchResults, setSearchResults] = useState<
    Array<{ type: string; label: string; sub: string; href: string }>
  >([]);

  useEffect(() => {
    setLiveTime(
      new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    );
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Global search hitting live API when query >= 2 chars
  useEffect(() => {
    if (!searchOpen) return;
    const q = query.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        if (res.ok) {
          const json = await res.json();
          if (json.ok) setSearchResults(json.data);
        }
      } catch {
        // ignore abort
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, searchOpen]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const data = await apiFetch<HeaderMeta>("/api/meta");
      setMeta(data);
      setLiveTime(
        new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
      );
      router.refresh();
      toast.success("Workspace refreshed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not refresh");
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const filteredPages = QUICK_SEARCH_ROUTES.filter(
    (r) =>
      !query.trim() ||
      t.nav[r.key].toLowerCase().includes(query.toLowerCase()) ||
      t.navGroups[r.groupKey].toLowerCase().includes(query.toLowerCase())
  );

  const sidebarContent = (
    <div className="relative flex h-full flex-col overflow-hidden bg-sidebar text-sidebar-foreground">
      {/* Header with official HOI Logo */}
      <div className="flex items-center justify-between px-4 pt-5 pb-4">
        <Link href="/" className="block rounded-xl outline-offset-4">
          <HoiLogo
            showWordmark
            tone="ondark"
            subtitle={`${t.controlRoom} · ${meta.activeYear}`}
          />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="flex size-8 items-center justify-center rounded-full text-sidebar-foreground/75 hover:bg-sidebar-accent lg:hidden"
          aria-label={t.closeNav}
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav className="relative z-10 flex-1 space-y-5 overflow-y-auto px-3 pb-4" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.key}>
            <p className="mb-1.5 px-2.5 text-[11px] font-semibold text-sidebar-foreground/50">
              {t.navGroups[group.key]}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                const showAlertBadge = item.badgeKey === "alerts" && meta.alertCount > 0;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-full px-3 py-2 text-[13.5px] font-medium transition-colors",
                        active
                          ? "bg-sidebar-accent font-semibold text-white"
                          : "text-sidebar-foreground/80 hover:bg-sidebar-accent/70 hover:text-white"
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-4 shrink-0",
                          active ? "text-hoi-gold" : "text-sidebar-foreground/65 group-hover:text-white"
                        )}
                      />
                      <span className="truncate">{t.nav[item.key]}</span>
                      {showAlertBadge && (
                        <span
                          className={cn(
                            "num ms-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold leading-none",
                            meta.highAlertCount > 0
                              ? "bg-hoi-gold text-[#141126]"
                              : "bg-white/15 text-white"
                          )}
                        >
                          {meta.alertCount > 99 ? "99+" : meta.alertCount}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom ambient ring + Test mode notice + Account card */}
      <AmbientRing className="pointer-events-none absolute -bottom-20 -start-16 w-60 opacity-45" />
      <div className="relative z-10 space-y-2.5 border-t border-sidebar-border p-3">
        {meta.testMode && (
          <Link
            href="/settings"
            className="flex items-center gap-2 rounded-2xl border border-hoi-gold/45 bg-hoi-gold/10 px-3 py-2 text-xs text-hoi-gold transition-colors hover:bg-hoi-gold/15"
          >
            <FlaskConical className="size-3.5 shrink-0" />
            <span className="min-w-0">
              <strong className="block font-semibold leading-tight">{t.demoModeTitle}</strong>
              <span className="block text-[10.5px] text-sidebar-foreground/70">
                {t.demoModeSub}
              </span>
            </span>
          </Link>
        )}
        <div className="flex items-center gap-2.5 rounded-2xl bg-white/6 px-2.5 py-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-hoi-gold font-display text-xs font-extrabold text-[#141126]">
            {user.avatarInitials}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-xs font-bold text-white">{user.name}</p>
            <p className="truncate text-[11px] text-sidebar-foreground/65">
              {t.roles[user.role]}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title={t.signOut}
            aria-label={t.signOut}
            className="flex size-7 shrink-0 items-center justify-center rounded-full text-sidebar-foreground/70 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <LogOut className="size-3.5 rtl:rotate-180" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop persistent dark sidebar frame */}
      <aside className="no-print sticky top-0 hidden h-screen w-[248px] shrink-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0b0812]/60 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full w-[264px] max-w-[85vw] shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar (VIC-inspired calm sticky header) */}
        <header className="no-print sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-card/90 px-4 backdrop-blur-md lg:px-7">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex size-9 items-center justify-center rounded-full text-foreground hover:bg-accent lg:hidden"
            aria-label={t.openMenu}
          >
            <Menu className="size-5" />
          </button>

          {/* Global search trigger (Ctrl/Cmd + K) */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex h-9 w-full max-w-xs items-center gap-2 rounded-full border border-border bg-background px-3 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground cursor-pointer"
          >
            <Search className="size-3.5 shrink-0" />
            <span className="truncate">{t.searchPlaceholder}</span>
            <kbd className="ms-auto hidden rounded-full border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] sm:inline-block" dir="ltr">
              Ctrl K
            </kbd>
          </button>

          <div className="ms-auto flex items-center gap-1.5">
            {/* Live indicator */}
            <div className="hidden items-center gap-2 rounded-full px-2.5 py-1 text-xs text-muted-foreground md:flex">
              <span
                className={cn(
                  "size-2 rounded-full bg-hoi-violet ring-2 ring-hoi-gold/70",
                  refreshing && "animate-ping"
                )}
              />
              <span>
                <strong className="font-semibold text-foreground">{t.live}</strong>
                {liveTime ? ` · ${liveTime}` : ""}
              </span>
            </div>

            {/* Language Switcher (AR / EN) */}
            <button
              type="button"
              onClick={toggleLocale}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-xs font-bold text-foreground transition-colors hover:border-primary/50 hover:bg-accent cursor-pointer"
              aria-label="Switch language"
              title={locale === "ar" ? "Switch to English" : "التبديل إلى العربية"}
            >
              <Languages className="size-3.5 text-primary" />
              <span>{t.switchLangLabel}</span>
            </button>

            {/* Alerts bell */}
            <Link
              href="/alerts"
              className="relative flex size-9 items-center justify-center rounded-full text-foreground hover:bg-accent"
              aria-label={`${t.nav.alerts} (${meta.alertCount})`}
              title={t.nav.alerts}
            >
              <BellRing className="size-[18px]" />
              {meta.alertCount > 0 && (
                <span
                  className={cn(
                    "num absolute -top-0.5 -end-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none",
                    meta.highAlertCount > 0
                      ? "bg-hoi-gold text-[#141126]"
                      : "bg-primary text-primary-foreground"
                  )}
                >
                  {meta.alertCount > 9 ? "9+" : meta.alertCount}
                </span>
              )}
            </Link>

            {/* Light / Dark mode toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex size-9 items-center justify-center rounded-full text-foreground hover:bg-accent cursor-pointer"
              aria-label={t.toggleTheme}
              title={t.toggleTheme}
            >
              {theme === "dark" ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
            </button>

            {/* Refresh control */}
            <Button size="sm" onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
              <span className="hidden sm:inline">{t.refresh}</span>
            </Button>
          </div>
        </header>

        {/* Workspace body */}
        <main className="mx-auto w-full max-w-[1380px] flex-1 space-y-5 px-4 py-5 lg:px-7 lg:py-6">
          {children}
        </main>

        {/* Signature gradient hairline footer */}
        <PageRule
          left={`${t.clubName} · ${t.controlRoom} · ${t.academicYear} ${meta.activeYear}`}
          right={liveTime ? `${t.dbSynced} ${liveTime}` : t.university}
        />
      </div>

      {/* Command Search Palette */}
      <Modal
        open={searchOpen}
        onClose={() => {
          setSearchOpen(false);
          setQuery("");
        }}
        title={t.quickJump}
        description={t.quickJumpDesc}
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 start-3 size-4 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.quickJumpInput}
              className="h-10 w-full rounded-[12px] border border-input bg-background pe-3 ps-9 text-sm focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/35"
            />
          </div>

          {searchResults.length > 0 && (
            <div>
              <p className="mb-1.5 text-xs font-semibold text-muted-foreground">{t.records}</p>
              <ul className="divide-y divide-border rounded-[14px] border border-border">
                {searchResults.map((r, i) => (
                  <li key={`${r.href}-${i}`}>
                    <Link
                      href={r.href}
                      onClick={() => {
                        setSearchOpen(false);
                        setQuery("");
                      }}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm transition-colors hover:bg-accent"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{r.label}</span>
                        <span className="block truncate text-xs text-muted-foreground">{r.sub}</span>
                      </span>
                      <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-secondary-foreground">
                        {r.type}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted-foreground">{t.pages}</p>
            <div className="grid gap-1 sm:grid-cols-2">
              {filteredPages.slice(0, 10).map((p) => {
                const Icon = p.icon;
                return (
                  <Link
                    key={p.href}
                    href={p.href}
                    onClick={() => {
                      setSearchOpen(false);
                      setQuery("");
                    }}
                    className="flex items-center gap-2.5 rounded-[12px] px-3 py-2 text-sm font-medium transition-colors hover:bg-accent"
                  >
                    <Icon className="size-4 text-primary" />
                    <span className="truncate">{t.nav[p.key]}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
