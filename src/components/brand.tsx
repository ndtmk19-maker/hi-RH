import React from "react";
import { cn } from "@/lib/utils";

/**
 * Official House of Ideas logo rendered directly from `/brand/hoi-logo.svg`.
 * Never recolored, stretched, shadowed, or placed on photos.
 */
export function HoiLogo({
  className,
  showWordmark = false,
  tone = "ondark",
  subtitle,
}: {
  className?: string;
  showWordmark?: boolean;
  tone?: "ondark" | "onlight";
  subtitle?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <img
        src="/brand/hoi-logo.svg"
        alt="House of Ideas"
        className="h-9 w-auto shrink-0 object-contain"
      />
      {showWordmark && (
        <span className="flex min-w-0 flex-col leading-tight">
          <span
            className={cn(
              "font-display text-[15px] font-extrabold tracking-tight",
              tone === "ondark" ? "text-white" : "text-heading"
            )}
          >
            House of Ideas
          </span>
          {subtitle && (
            <span
              className={cn(
                "truncate text-[11px] font-normal",
                tone === "ondark" ? "text-sidebar-foreground/70" : "text-muted-foreground"
              )}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

/** VIC-inspired outlined hairline display watermark placed subtly behind page titles on wide screens. */
export function OutlineWord({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none select-none font-display text-[4.5rem] font-light leading-[0.85] tracking-tight whitespace-nowrap text-transparent [-webkit-text-stroke:1px_var(--deco-from)] opacity-20",
        className
      )}
    >
      {children}
    </span>
  );
}

/** Decorative staggered dot grid used exclusively on calm empty states. */
export function DotGrid({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "hoi-dots pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_75%_75%_at_50%_50%,#000_20%,transparent_78%)]",
        className
      )}
    />
  );
}

/** Signature ambient ring bleeding off the bottom corner of the dark sidebar and sign-in stage. */
export function AmbientRing({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 260"
      aria-hidden="true"
      className={cn("pointer-events-none select-none", className)}
    >
      <defs>
        <linearGradient id="hoi-ring-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7F11E0" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFD524" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      <circle cx="130" cy="130" r="98" fill="none" stroke="url(#hoi-ring-grad)" strokeWidth="28" />
      <rect x="116" y="0" width="28" height="72" rx="14" fill="#0B0812" fillOpacity="0.55" />
    </svg>
  );
}

/** VIC-inspired page header: Heavy violet title, muted context line, actions or subtle watermark. */
export function PageHeader({
  title,
  description,
  actions,
  watermark,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  watermark?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative isolate flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pb-1",
        className
      )}
    >
      {watermark && !actions && (
        <OutlineWord className="absolute -top-4 end-0 -z-10 hidden lg:block">
          {watermark}
        </OutlineWord>
      )}
      <div className="min-w-0">
        <h1 className="font-display text-[1.75rem] font-extrabold tracking-tight text-heading md:text-[2.1rem] md:leading-[1.1]">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-2xl text-sm font-normal text-muted-foreground md:text-[15px]">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Signature footer rule: violet → gold gradient hairline, label left and status note right. */
export function PageRule({ left, right }: { left: React.ReactNode; right?: React.ReactNode }) {
  return (
    <footer className="no-print mt-auto px-4 pt-6 pb-4 lg:px-7">
      <div className="hoi-rule" />
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs font-normal text-heading/85">
        <span className="truncate">{left}</span>
        {right && <span className="shrink-0 text-muted-foreground">{right}</span>}
      </div>
    </footer>
  );
}
