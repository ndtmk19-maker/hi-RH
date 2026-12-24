"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { DotGrid } from "@/components/brand";

/* -------------------------------------------------------------------------- */
/* Button (pill geometry, VIC Recruitment style)                               */
/* -------------------------------------------------------------------------- */

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "gold" | "outline" | "soft" | "ghost" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => {
    const base =
      "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary: "bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs",
      gold: "bg-hoi-gold text-[#141126] hover:bg-hoi-amber shadow-xs",
      outline: "border border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground shadow-xs",
      soft: "bg-accent text-accent-foreground hover:bg-accent/80",
      ghost: "text-foreground/85 hover:bg-accent hover:text-accent-foreground",
      danger: "bg-destructive text-white hover:bg-destructive/90 shadow-xs",
    };
    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-8 px-3 text-xs",
      md: "h-9 px-4 text-sm",
      lg: "h-11 px-6 text-sm",
      icon: "h-9 w-9 p-0",
    };
    return (
      <button
        ref={ref}
        type={type}
        className={cn(base, variants[variant], sizes[size], className)}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

/* -------------------------------------------------------------------------- */
/* Badge (pill semantic soft pairs)                                           */
/* -------------------------------------------------------------------------- */

export function Badge({
  children,
  variant = "neutral",
  className,
  style,
  dir,
}: {
  children: React.ReactNode;
  variant?: "neutral" | "info" | "success" | "warning" | "danger" | "gold" | "dashed";
  className?: string;
  style?: React.CSSProperties;
  dir?: "ltr" | "rtl";
}) {
  const styles: Record<string, string> = {
    neutral: "bg-secondary text-secondary-foreground",
    info: "bg-info-soft text-info",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
    gold: "bg-hoi-gold text-[#141126]",
    dashed: "border border-dashed border-primary/50 bg-accent/50 text-heading",
  };
  return (
    <span
      dir={dir}
      style={style}
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

/** Official HOI department chip preserving exact brand color with crisp contrast dot. */
export function DeptChip({
  code,
  name,
  colorHex,
  showName = false,
}: {
  code: string;
  name?: string;
  colorHex: string;
  showName?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-semibold text-foreground whitespace-nowrap">
      <span
        className="size-2.5 shrink-0 rounded-full ring-1 ring-black/15"
        style={{ backgroundColor: colorHex }}
        aria-hidden="true"
      />
      <span>{showName && name ? name : code}</span>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Card (18px radius, 1px hairline border, faint resting shadow)              */
/* -------------------------------------------------------------------------- */

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[18px] border border-border bg-card text-card-foreground shadow-[0_1px_2px_rgba(20,17,38,0.04)]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3 px-5 pt-5 pb-3", className)}>
      <div className="min-w-0">
        <h2 className="font-display text-[17px] font-bold leading-tight text-foreground">{title}</h2>
        {description && <p className="mt-1 text-xs font-normal text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  );
}

export function CardBody({ children, className, dir }: { children: React.ReactNode; className?: string; dir?: "ltr" | "rtl" }) {
  return <div dir={dir} className={cn("px-5 pb-5", className)}>{children}</div>;
}

/* -------------------------------------------------------------------------- */
/* Form Controls (11px radius, 36px height)                                   */
/* -------------------------------------------------------------------------- */

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-9 w-full rounded-[11px] border border-input bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground/75 transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/35 disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-9 w-full rounded-[11px] border border-input bg-card px-3 text-sm text-foreground transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/35 disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "min-h-[84px] w-full rounded-[11px] border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/75 transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/35 disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export function Field({
  label,
  hint,
  required,
  children,
  className,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-xs font-semibold text-foreground">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </span>
      {children}
      {hint && <span className="text-[11px] font-normal text-muted-foreground">{hint}</span>}
    </label>
  );
}

/* -------------------------------------------------------------------------- */
/* Modal Dialog (24px radius, soft modal shadow)                              */
/* -------------------------------------------------------------------------- */

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0812]/55 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={cn(
          "relative max-h-[90vh] w-full overflow-y-auto rounded-[24px] border border-border bg-card p-6 shadow-2xl",
          wide ? "max-w-2xl" : "max-w-lg"
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-bold text-foreground">{title}</h3>
            {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Calm Designed Empty State (dashed border + subtle dot grid)                */
/* -------------------------------------------------------------------------- */

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative isolate flex flex-col items-center justify-center overflow-hidden rounded-[20px] border-2 border-dashed border-border bg-card/70 px-6 py-12 text-center",
        className
      )}
    >
      <DotGrid className="-z-10 opacity-15" />
      <span className="mb-3 flex size-11 items-center justify-center rounded-full bg-accent text-primary">
        {icon}
      </span>
      <p className="font-display text-base font-bold text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-sm font-normal text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Tabs Pill Bar                                                              */
/* -------------------------------------------------------------------------- */

export function TabsBar<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: Array<{ value: T; label: string; count?: number }>;
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex max-w-full flex-wrap items-center gap-1 rounded-full border border-border bg-card p-1",
        className
      )}
      role="tablist"
    >
      {tabs.map((t) => {
        const active = value === t.value;
        return (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer",
              active
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <span>{t.label}</span>
            {t.count !== undefined && (
              <span
                className={cn(
                  "num rounded-full px-1.5 py-0 text-[10px] font-bold leading-4",
                  active
                    ? "bg-white/20 text-primary-foreground"
                    : "bg-secondary text-secondary-foreground"
                )}
              >
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Fetch helper                                                               */
/* -------------------------------------------------------------------------- */

export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(init?.headers ?? {}),
    },
  });
  if (res.status === 204) return undefined as T;
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.ok) {
    const msg = json?.error?.message || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return json.data as T;
}
