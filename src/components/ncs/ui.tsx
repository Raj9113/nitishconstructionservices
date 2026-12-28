"use client";

import React from "react";
import { Pencil, Trash2 } from "lucide-react";
import { formatINR } from "@/lib/ncs/format";

export const CHART_PALETTE = [
  "#EAB308", // Gold
  "#10B981", // Emerald
  "#3B82F6", // Blue
  "#F43F5E", // Rose
  "#A855F7", // Purple
  "#F97316", // Orange
  "#14B8A6", // Teal
  "#EC4899", // Pink
  "#84CC16", // Lime
  "#6366F1", // Indigo
];

export type KpiTone = "gold" | "emerald" | "rose" | "neutral" | "blue";

export function KpiCard({
  label,
  value,
  subtext,
  tone = "neutral",
  icon,
}: {
  label: string;
  value: string;
  subtext?: string;
  tone?: KpiTone;
  icon?: React.ReactNode;
}) {
  const valueColors: Record<KpiTone, string> = {
    gold: "text-[#EAB308]",
    emerald: "text-emerald-400",
    rose: "text-rose-400",
    blue: "text-sky-400",
    neutral: "text-zinc-100",
  };

  const ringColors: Record<KpiTone, string> = {
    gold: "border-[#EAB308]/25 bg-[#141418]",
    emerald: "border-emerald-500/20 bg-[#141418]",
    rose: "border-rose-500/20 bg-[#141418]",
    blue: "border-sky-500/20 bg-[#141418]",
    neutral: "border-white/[0.08] bg-[#141418]",
  };

  const iconColors: Record<KpiTone, string> = {
    gold: "bg-[#EAB308]/15 text-[#EAB308]",
    emerald: "bg-emerald-500/15 text-emerald-400",
    rose: "bg-rose-500/15 text-rose-400",
    blue: "bg-sky-500/15 text-sky-400",
    neutral: "bg-white/[0.06] text-zinc-300",
  };

  return (
    <div
      className={`min-w-0 rounded-2xl border p-3.5 sm:p-5 transition hover:border-white/15 ${ringColors[tone]}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-[11px] sm:text-xs font-medium leading-snug tracking-wide text-zinc-400 uppercase">
          {label}
        </p>
        {icon && (
          <span
            className={`grid h-7 w-7 sm:h-8 sm:w-8 shrink-0 place-items-center rounded-xl ${iconColors[tone]}`}
          >
            {icon}
          </span>
        )}
      </div>
      <p
        className={`mt-2 truncate font-display text-lg font-bold tabular-nums sm:mt-2.5 sm:text-xl xl:text-2xl ${valueColors[tone]}`}
        title={value}
      >
        {value}
      </p>
      {subtext && (
        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-zinc-400/90 sm:mt-1.5 sm:text-xs">
          {subtext}
        </p>
      )}
    </div>
  );
}

export function ChartCard({
  title,
  subtitle,
  rightSlot,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`min-w-0 max-w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141418] p-3.5 sm:p-5 ${className}`}
    >
      <div className="mb-3.5 flex flex-wrap items-start justify-between gap-2 sm:mb-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-zinc-100 sm:text-base">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 text-[11px] text-zinc-400 sm:text-xs">{subtitle}</p>
          )}
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
      <div className="min-w-0 w-full">{children}</div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string | null | undefined }) {
  const s = (status || "Ongoing").trim();
  const lower = s.toLowerCase();
  let cls = "border-zinc-700 bg-zinc-800/80 text-zinc-300";
  if (lower === "completed" || lower === "closed" || lower === "yes") {
    cls = "border-emerald-500/30 bg-emerald-500/15 text-emerald-300";
  } else if (lower === "active" || lower === "ongoing") {
    cls = "border-[#EAB308]/30 bg-[#EAB308]/15 text-[#FACC15]";
  } else if (lower === "on hold" || lower === "no") {
    cls = "border-rose-500/30 bg-rose-500/15 text-rose-300";
  }
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] sm:text-xs font-medium whitespace-nowrap ${cls}`}
    >
      {s}
    </span>
  );
}

export function PartnerBadge({ partner }: { partner: string | null | undefined }) {
  if (!partner) return <span className="text-xs text-zinc-500">—</span>;
  const isInvestor = partner.toLowerCase() === "investor";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] sm:text-xs font-medium whitespace-nowrap ${
        isInvestor
          ? "border-[#EAB308]/30 bg-[#EAB308]/12 text-[#FACC15]"
          : "border-sky-500/30 bg-sky-500/12 text-sky-300"
      }`}
    >
      {partner}
    </span>
  );
}

export function RowActions({
  onEdit,
  onDelete,
  extra,
}: {
  onEdit: () => void;
  onDelete: () => void;
  extra?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-end gap-1.5">
      {extra}
      <button
        type="button"
        onClick={onEdit}
        title="Edit row"
        aria-label="Edit row"
        className="grid h-9 w-9 sm:h-7 sm:w-7 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 transition active:scale-95 hover:border-[#EAB308]/50 hover:bg-[#EAB308]/15 hover:text-[#EAB308] touch-manipulation"
      >
        <Pencil className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        title="Delete row"
        aria-label="Delete row"
        className="grid h-9 w-9 sm:h-7 sm:w-7 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-400 transition active:scale-95 hover:border-rose-500/50 hover:bg-rose-500/15 hover:text-rose-400 touch-manipulation"
      >
        <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
      </button>
    </div>
  );
}

export function CurrencyText({
  amount,
  colored = false,
}: {
  amount: number;
  colored?: boolean;
}) {
  let color = "text-zinc-100";
  if (colored) {
    if (amount > 0.005) color = "text-emerald-400";
    else if (amount < -0.005) color = "text-rose-400";
    else color = "text-zinc-400";
  }
  return (
    <span className={`font-medium tabular-nums whitespace-nowrap ${color}`}>
      {formatINR(amount)}
    </span>
  );
}

// Custom Dark Tooltip for Recharts
export function DarkChartTooltip({
  active,
  payload,
  label,
  isCurrency = true,
}: {
  active?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload?: Array<any>;
  label?: string;
  isCurrency?: boolean;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="max-w-[240px] rounded-xl border border-white/15 bg-[#0B0B0D]/95 px-3 py-2 text-xs shadow-2xl backdrop-blur-md">
      {label && <p className="mb-1.5 truncate font-semibold text-zinc-200">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-1.5 text-zinc-300">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: entry.color || entry.fill || "#EAB308" }}
              />
              <span className="truncate">{entry.name}:</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-zinc-100">
              {isCurrency ? formatINR(Number(entry.value ?? 0)) : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TableShell({
  title,
  count,
  rightSlot,
  mobileCards,
  children,
}: {
  title: string;
  count?: number;
  rightSlot?: React.ReactNode;
  /** Optional mobile card list rendered on phones (< md) while md+ shows the full table */
  mobileCards?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141418]">
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/[0.08] px-3.5 py-3 sm:px-5 sm:py-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="truncate text-sm font-semibold text-zinc-100 sm:text-base">
            {title}
          </h3>
          {typeof count === "number" && (
            <span className="shrink-0 rounded-full border border-[#EAB308]/30 bg-[#EAB308]/12 px-2 py-0.5 text-xs font-semibold tabular-nums text-[#FACC15]">
              {count}
            </span>
          )}
        </div>
        {rightSlot && <div className="w-full sm:w-auto">{rightSlot}</div>}
      </div>

      {mobileCards ? (
        <>
          <div className="divide-y divide-white/[0.07] md:hidden">{mobileCards}</div>
          <div className="hidden w-full overflow-x-auto overscroll-x-contain md:block">
            {children}
          </div>
        </>
      ) : (
        <div className="w-full overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
          {children}
        </div>
      )}
    </div>
  );
}
