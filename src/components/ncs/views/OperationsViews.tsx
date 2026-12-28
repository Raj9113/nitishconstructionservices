"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { computeAnalytics } from "@/lib/ncs/calculations";
import {
  formatCompactINR,
  formatDateDisplay,
  formatINR,
  formatMonthKey,
  formatMonthLabel,
} from "@/lib/ncs/format";
import type {
  EditModalRequest,
  ExpenseRow,
  NcsDatabaseState,
  RambolExpenseRow,
  ReceiptRow,
  SiteRow,
} from "@/lib/ncs/types";
import {
  CHART_PALETTE,
  ChartCard,
  CurrencyText,
  DarkChartTooltip,
  KpiCard,
  PartnerBadge,
  RowActions,
  StatusBadge,
  TableShell,
} from "../ui";

type AnalyticsResult = ReturnType<typeof computeAnalytics>;

const shortLabel = (val: unknown, max = 12) => {
  const s = String(val ?? "");
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
};

const FILTER_SELECT_CLS =
  "min-h-10 w-full sm:w-auto rounded-xl border border-white/12 bg-[#0B0B0D] px-3 py-2 text-base sm:text-xs text-zinc-200 outline-none focus:border-[#EAB308]";

// ============================================================================
// 1. SITES VIEW
// ============================================================================
export function SitesView({
  state,
  search,
  onOpenModal,
  onDeleteRow,
}: {
  state: NcsDatabaseState;
  search: string;
  onOpenModal: (req: EditModalRequest) => void;
  onDeleteRow: (table: "sites", row: SiteRow, label: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.sites.filter((s) => {
      if (statusFilter !== "ALL" && (s.status || "Ongoing") !== statusFilter) return false;
      if (!q) return true;
      return (
        s.site_name.toLowerCase().includes(q) ||
        (s.client_name || "").toLowerCase().includes(q) ||
        (s.location || "").toLowerCase().includes(q) ||
        (s.notes || "").toLowerCase().includes(q)
      );
    });
  }, [state.sites, search, statusFilter]);

  const totalContract = state.sites.reduce((a, s) => a + Number(s.contract_value || 0), 0);
  const completedCount = state.sites.filter((s) => s.status === "Completed").length;
  const ongoingCount = state.sites.length - completedCount;
  const avgContract = state.sites.length > 0 ? totalContract / state.sites.length : 0;

  const chartData = useMemo(
    () =>
      [...state.sites]
        .sort((a, b) => b.contract_value - a.contract_value)
        .map((s) => ({
          name: s.site_name,
          value: s.contract_value,
        })),
    [state.sites]
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <KpiCard
          label="Total Sites"
          value={String(state.sites.length)}
          subtext={`${completedCount} Completed · ${ongoingCount} Ongoing`}
          tone="gold"
        />
        <KpiCard
          label="Completed Sites"
          value={String(completedCount)}
          subtext={`${ongoingCount} active/ongoing`}
          tone="emerald"
        />
        <KpiCard
          label="Total Contract Value"
          value={formatINR(totalContract)}
          subtext="Agreed project value"
          tone="gold"
        />
        <KpiCard
          label="Average Site Value"
          value={formatINR(avgContract)}
          subtext="Per registered project"
          tone="neutral"
        />
      </div>

      <ChartCard
        title="Contract Value by Site"
        subtitle="Ranked project contract sizes across all NCS sites"
      >
        <div className="h-56 sm:h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ left: -8, right: 6 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis
                dataKey="name"
                stroke="#A1A1AA"
                fontSize={10}
                minTickGap={14}
                tickFormatter={(v) => shortLabel(v, 11)}
              />
              <YAxis
                stroke="#A1A1AA"
                fontSize={10}
                width={52}
                tickFormatter={formatCompactINR}
              />
              <Tooltip content={<DarkChartTooltip />} />
              <Bar dataKey="value" name="Contract Value" fill="#EAB308" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <TableShell
        title="Master Sites Directory"
        count={filtered.length}
        rightSlot={
          <div className="flex flex-wrap gap-1.5">
            {["ALL", "Ongoing", "Completed", "On Hold"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition touch-manipulation ${
                  statusFilter === st
                    ? "bg-[#EAB308] text-black font-semibold"
                    : "border border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        }
        mobileCards={
          filtered.length === 0 ? (
            <p className="p-6 text-center text-xs text-zinc-500">No sites match.</p>
          ) : (
            filtered.map((s) => (
              <div key={s.id} className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-zinc-100">{s.site_name}</p>
                    <p className="text-xs text-zinc-400">
                      {[s.client_name, s.location].filter(Boolean).join(" · ") || "—"}
                    </p>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div>
                    <p className="font-bold tabular-nums text-sm text-[#EAB308]">
                      {formatINR(s.contract_value)}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      Start: {formatDateDisplay(s.start_date)}
                    </p>
                  </div>
                  <RowActions
                    onEdit={() => onOpenModal({ entity: "site", initialData: s })}
                    onDelete={() => onDeleteRow("sites", s, `Site "${s.site_name}"`)}
                  />
                </div>
              </div>
            ))
          )
        }
      >
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-xs text-zinc-400 uppercase">
            <tr>
              <th className="px-4 py-3">Site Name</th>
              <th className="px-4 py-3">Client Name</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3 text-right">Contract Value</th>
              <th className="px-4 py-3">Start Date</th>
              <th className="px-4 py-3">Expected</th>
              <th className="px-4 py-3">Actual</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Notes</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {filtered.map((s) => (
              <tr key={s.id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3 font-semibold text-zinc-100 whitespace-nowrap">
                  {s.site_name}
                </td>
                <td className="px-4 py-3 text-zinc-300">{s.client_name || "—"}</td>
                <td className="px-4 py-3 text-zinc-300">{s.location || "—"}</td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#EAB308]">
                  {formatINR(s.contract_value)}
                </td>
                <td className="px-4 py-3 text-zinc-300 whitespace-nowrap">
                  {formatDateDisplay(s.start_date)}
                </td>
                <td className="px-4 py-3 text-zinc-400 whitespace-nowrap">
                  {formatDateDisplay(s.expected_completion)}
                </td>
                <td className="px-4 py-3 text-zinc-400 whitespace-nowrap">
                  {formatDateDisplay(s.actual_completion)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={s.status} />
                </td>
                <td className="px-4 py-3 text-zinc-400 max-w-44 truncate">{s.notes || "—"}</td>
                <td className="px-4 py-3 text-right">
                  <RowActions
                    onEdit={() => onOpenModal({ entity: "site", initialData: s })}
                    onDelete={() =>
                      onDeleteRow("sites", s, `Site "${s.site_name}"`)
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableShell>
    </div>
  );
}

// ============================================================================
// 2. RECEIPTS VIEW
// ============================================================================
export function ReceiptsView({
  state,
  search,
  onOpenModal,
  onDeleteRow,
}: {
  state: NcsDatabaseState;
  search: string;
  onOpenModal: (req: EditModalRequest) => void;
  onDeleteRow: (table: "receipts", row: ReceiptRow, label: string) => void;
}) {
  const [receiverFilter, setReceiverFilter] = useState("ALL");
  const [modeFilter, setModeFilter] = useState("ALL");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.receipts]
      .filter((r) => {
        if (receiverFilter !== "ALL" && r.received_by !== receiverFilter) return false;
        if (modeFilter !== "ALL" && r.payment_mode !== modeFilter) return false;
        if (!q) return true;
        return (
          (r.site_name || "").toLowerCase().includes(q) ||
          (r.received_by || "").toLowerCase().includes(q) ||
          (r.payment_mode || "").toLowerCase().includes(q) ||
          (r.notes || "").toLowerCase().includes(q) ||
          r.date.includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.receipts, search, receiverFilter, modeFilter]);

  const totalReceived = state.receipts.reduce((a, r) => a + r.amount, 0);
  const byManager = state.receipts
    .filter((r) => r.received_by === "Manager")
    .reduce((a, r) => a + r.amount, 0);
  const byInvestor = state.receipts
    .filter((r) => r.received_by === "Investor")
    .reduce((a, r) => a + r.amount, 0);
  const byCash = state.receipts
    .filter((r) => r.payment_mode === "Cash")
    .reduce((a, r) => a + r.amount, 0);
  const byDigital = totalReceived - byCash;

  const monthlyChart = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of state.receipts) {
      const mk = formatMonthKey(r.date);
      if (mk) map.set(mk, (map.get(mk) ?? 0) + r.amount);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([mk, amount]) => ({ month: formatMonthLabel(mk), amount }));
  }, [state.receipts]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <KpiCard
          label="Total Receipts"
          value={formatINR(totalReceived)}
          subtext={`${state.receipts.length} transactions`}
          tone="emerald"
        />
        <KpiCard
          label="Receipt Count"
          value={String(state.receipts.length)}
          subtext={`Filtered: ${formatINR(filtered.reduce((a, r) => a + r.amount, 0))}`}
          tone="gold"
        />
        <KpiCard
          label="Collected by Manager"
          value={formatINR(byManager)}
          subtext={`Investor: ${formatINR(byInvestor)}`}
          tone="blue"
        />
        <KpiCard
          label="Cash vs. UPI / Bank"
          value={formatINR(byCash)}
          subtext={`Digital: ${formatINR(byDigital)}`}
          tone="neutral"
        />
      </div>

      <ChartCard title="Monthly Client Receipts" subtitle="Total collections grouped by month">
        <div className="h-56 sm:h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyChart} margin={{ left: -8, right: 6 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="month" stroke="#A1A1AA" fontSize={10} />
              <YAxis
                stroke="#A1A1AA"
                fontSize={10}
                width={52}
                tickFormatter={formatCompactINR}
              />
              <Tooltip content={<DarkChartTooltip />} />
              <Bar dataKey="amount" name="Receipts" fill="#10B981" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <TableShell
        title="Client Receipts Ledger"
        count={filtered.length}
        rightSlot={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
            <select
              value={receiverFilter}
              onChange={(e) => setReceiverFilter(e.target.value)}
              className={FILTER_SELECT_CLS}
            >
              <option value="ALL">All Receivers</option>
              <option value="Manager">Manager</option>
              <option value="Investor">Investor</option>
            </select>
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className={FILTER_SELECT_CLS}
            >
              <option value="ALL">All Modes</option>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cheque">Cheque</option>
            </select>
          </div>
        }
        mobileCards={
          filtered.length === 0 ? (
            <p className="p-6 text-center text-xs text-zinc-500">No receipts match.</p>
          ) : (
            filtered.map((r) => (
              <div key={r.id} className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-zinc-100">
                      {r.site_name || "General"}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {formatDateDisplay(r.date)} · {r.payment_mode || "Cash"}
                    </p>
                  </div>
                  <span className="font-bold tabular-nums text-sm text-emerald-400">
                    {formatINR(r.amount)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <PartnerBadge partner={r.received_by} />
                    {r.notes && (
                      <span className="truncate text-xs text-zinc-400">{r.notes}</span>
                    )}
                  </div>
                  <RowActions
                    onEdit={() => onOpenModal({ entity: "receipt", initialData: r })}
                    onDelete={() =>
                      onDeleteRow(
                        "receipts",
                        r,
                        `Receipt of ${formatINR(r.amount)} from ${r.site_name || "Client"}`
                      )
                    }
                  />
                </div>
              </div>
            ))
          )
        }
      >
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-xs text-zinc-400 uppercase">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Site / Project</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3">Payment Mode</th>
              <th className="px-4 py-3">Received By</th>
              <th className="px-4 py-3">Reference No.</th>
              <th className="px-4 py-3">Notes</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {filtered.map((r) => (
              <tr key={r.id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3 text-zinc-300 whitespace-nowrap">
                  {formatDateDisplay(r.date)}
                </td>
                <td className="px-4 py-3 font-medium text-zinc-100 whitespace-nowrap">
                  {r.site_name || "General"}
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-400">
                  {formatINR(r.amount)}
                </td>
                <td className="px-4 py-3 text-zinc-300">{r.payment_mode || "—"}</td>
                <td className="px-4 py-3">
                  <PartnerBadge partner={r.received_by} />
                </td>
                <td className="px-4 py-3 text-zinc-400">{r.reference_no || "—"}</td>
                <td className="px-4 py-3 text-zinc-400 max-w-44 truncate">{r.notes || "—"}</td>
                <td className="px-4 py-3 text-right">
                  <RowActions
                    onEdit={() => onOpenModal({ entity: "receipt", initialData: r })}
                    onDelete={() =>
                      onDeleteRow(
                        "receipts",
                        r,
                        `Receipt of ${formatINR(r.amount)} from ${r.site_name || "Client"}`
                      )
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableShell>
    </div>
  );
}

// ============================================================================
// 3. EXPENSES VIEW
// ============================================================================
export function ExpensesView({
  state,
  analytics,
  search,
  onOpenModal,
  onDeleteRow,
}: {
  state: NcsDatabaseState;
  analytics: AnalyticsResult;
  search: string;
  onOpenModal: (req: EditModalRequest) => void;
  onDeleteRow: (table: "expenses", row: ExpenseRow, label: string) => void;
}) {
  const [catFilter, setCatFilter] = useState("ALL");
  const [siteFilter, setSiteFilter] = useState("ALL");
  const [paidByFilter, setPaidByFilter] = useState("ALL");
  const [monthFilter, setMonthFilter] = useState("ALL");

  const availableMonths = useMemo(() => {
    const s = new Set<string>();
    state.expenses.forEach((e) => {
      const mk = formatMonthKey(e.date);
      if (mk) s.add(mk);
    });
    return Array.from(s).sort();
  }, [state.expenses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.expenses]
      .filter((e) => {
        if (catFilter !== "ALL" && e.category !== catFilter) return false;
        if (siteFilter === "__SHARED__" && e.site_name) return false;
        if (siteFilter !== "ALL" && siteFilter !== "__SHARED__" && e.site_name !== siteFilter)
          return false;
        if (paidByFilter !== "ALL" && e.paid_by !== paidByFilter) return false;
        if (monthFilter !== "ALL" && formatMonthKey(e.date) !== monthFilter) return false;
        if (!q) return true;
        return (
          e.category.toLowerCase().includes(q) ||
          (e.description || "").toLowerCase().includes(q) ||
          (e.site_name || "shared").toLowerCase().includes(q) ||
          (e.vendor_labour_name || "").toLowerCase().includes(q) ||
          (e.paid_by || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.expenses, search, catFilter, siteFilter, paidByFilter, monthFilter]);

  const pt = analytics.partnerTracker;
  const filteredTotal = filtered.reduce((a, e) => a + e.amount, 0);

  const topCategoriesChart = useMemo(
    () =>
      pt.categoryBreakdown
        .filter((c) => c.total > 0)
        .sort((a, b) => b.total - a.total),
    [pt.categoryBreakdown]
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <KpiCard
          label="Total Spent"
          value={formatINR(analytics.dashboard.totalExpenses)}
          subtext={`Filtered (${filtered.length}): ${formatINR(filteredTotal)}`}
          tone="rose"
        />
        <KpiCard
          label="Running vs. Asset"
          value={formatINR(pt.runningExpensesTotal)}
          subtext={`Assets: ${formatINR(pt.assetMaterialExpensesTotal)}`}
          tone="gold"
        />
        <KpiCard
          label="Paid by Manager"
          value={formatINR(pt.expensesPaidByManager)}
          subtext={`Investor: ${formatINR(pt.expensesPaidByInvestor)}`}
          tone="blue"
        />
        <KpiCard
          label="Tagged vs. Shared"
          value={formatINR(analytics.dashboard.siteTaggedExpenses)}
          subtext={`Shared: ${formatINR(analytics.dashboard.untaggedSharedExpenses)}`}
          tone="neutral"
        />
      </div>

      <ChartCard
        title="Top Expense Categories"
        subtitle="Filter below by category, site, payer, or month"
      >
        <div className="h-56 sm:h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={topCategoriesChart} margin={{ left: -8, right: 6 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis
                dataKey="category"
                stroke="#A1A1AA"
                fontSize={10}
                minTickGap={14}
                tickFormatter={(v) => shortLabel(v, 11)}
              />
              <YAxis
                stroke="#A1A1AA"
                fontSize={10}
                width={52}
                tickFormatter={formatCompactINR}
              />
              <Tooltip content={<DarkChartTooltip />} />
              <Bar dataKey="total" name="Total Spent" radius={[5, 5, 0, 0]}>
                {topCategoriesChart.map((_, i) => (
                  <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Filter Bar (2-col grid on mobile, inline flex on sm+) */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/[0.08] bg-[#141418] p-3 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5 sm:p-3.5">
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className={FILTER_SELECT_CLS}
        >
          <option value="ALL">All Categories</option>
          {pt.categoryBreakdown.map((c) => (
            <option key={c.category} value={c.category}>
              {c.category}
            </option>
          ))}
        </select>

        <select
          value={siteFilter}
          onChange={(e) => setSiteFilter(e.target.value)}
          className={FILTER_SELECT_CLS}
        >
          <option value="ALL">All Sites + Shared</option>
          <option value="__SHARED__">Shared / Untagged</option>
          {state.sites.map((s) => (
            <option key={s.id} value={s.site_name}>
              {s.site_name}
            </option>
          ))}
        </select>

        <select
          value={paidByFilter}
          onChange={(e) => setPaidByFilter(e.target.value)}
          className={FILTER_SELECT_CLS}
        >
          <option value="ALL">Paid By: All</option>
          <option value="Manager">Paid By: Manager</option>
          <option value="Investor">Paid By: Investor</option>
        </select>

        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className={FILTER_SELECT_CLS}
        >
          <option value="ALL">All Months</option>
          {availableMonths.map((mk) => (
            <option key={mk} value={mk}>
              {formatMonthLabel(mk)}
            </option>
          ))}
        </select>

        {(catFilter !== "ALL" ||
          siteFilter !== "ALL" ||
          paidByFilter !== "ALL" ||
          monthFilter !== "ALL") && (
          <button
            type="button"
            onClick={() => {
              setCatFilter("ALL");
              setSiteFilter("ALL");
              setPaidByFilter("ALL");
              setMonthFilter("ALL");
            }}
            className="col-span-2 sm:col-span-1 min-h-10 rounded-xl border border-[#EAB308]/30 bg-[#EAB308]/10 px-3 py-1.5 text-xs font-medium text-[#EAB308] hover:bg-[#EAB308]/20 touch-manipulation"
          >
            Reset Filters
          </button>
        )}
      </div>

      <TableShell
        title="Business Expenses Ledger"
        count={filtered.length}
        mobileCards={
          filtered.length === 0 ? (
            <p className="p-6 text-center text-xs text-zinc-500">No expenses match.</p>
          ) : (
            filtered.map((e) => (
              <div key={e.id} className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-zinc-100">{e.category}</p>
                    <p className="text-xs text-zinc-400">
                      {formatDateDisplay(e.date)} ·{" "}
                      {e.site_name ? (
                        <span className="text-zinc-200">{e.site_name}</span>
                      ) : (
                        "Shared / General"
                      )}
                    </p>
                  </div>
                  <span className="shrink-0 font-bold tabular-nums text-sm text-rose-400">
                    {formatINR(e.amount)}
                  </span>
                </div>
                {e.description && (
                  <p className="text-xs leading-relaxed text-zinc-300">{e.description}</p>
                )}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
                    <PartnerBadge partner={e.paid_by} />
                    <span>{e.payment_mode || "Cash"}</span>
                    {e.vendor_labour_name && <span>· {e.vendor_labour_name}</span>}
                  </div>
                  <RowActions
                    onEdit={() => onOpenModal({ entity: "expense", initialData: e })}
                    onDelete={() =>
                      onDeleteRow(
                        "expenses",
                        e,
                        `Expense ${formatINR(e.amount)} (${e.category})`
                      )
                    }
                  />
                </div>
              </div>
            ))
          )
        }
      >
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-xs text-zinc-400 uppercase">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Site / Project</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3">Mode</th>
              <th className="px-4 py-3">Paid By</th>
              <th className="px-4 py-3">Vendor / Labour</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {filtered.map((e) => (
              <tr key={e.id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3 text-zinc-300 whitespace-nowrap">
                  {formatDateDisplay(e.date)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {e.site_name ? (
                    <span className="font-medium text-zinc-100">{e.site_name}</span>
                  ) : (
                    <span className="rounded-md bg-white/[0.05] px-2 py-0.5 text-xs text-zinc-400">
                      Shared / General
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-zinc-200 whitespace-nowrap">{e.category}</td>
                <td className="px-4 py-3 text-zinc-300 max-w-xs">{e.description || "—"}</td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums text-rose-400 whitespace-nowrap">
                  {formatINR(e.amount)}
                </td>
                <td className="px-4 py-3 text-zinc-400">{e.payment_mode || "—"}</td>
                <td className="px-4 py-3">
                  <PartnerBadge partner={e.paid_by} />
                </td>
                <td className="px-4 py-3 text-zinc-300">{e.vendor_labour_name || "—"}</td>
                <td className="px-4 py-3 text-right">
                  <RowActions
                    onEdit={() => onOpenModal({ entity: "expense", initialData: e })}
                    onDelete={() =>
                      onDeleteRow(
                        "expenses",
                        e,
                        `Expense ${formatINR(e.amount)} (${e.category})`
                      )
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableShell>
    </div>
  );
}

// ============================================================================
// 4. RAMBOL EXPENSES VIEW
// ============================================================================
export function RambolView({
  analytics,
  search,
  onOpenModal,
  onDeleteRow,
}: {
  analytics: AnalyticsResult;
  search: string;
  onOpenModal: (req: EditModalRequest) => void;
  onDeleteRow: (table: "rambol_expenses", row: RambolExpenseRow, label: string) => void;
}) {
  const [whoFilter, setWhoFilter] = useState("ALL");
  const rb = analytics.rambol;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rb.rows.filter((r) => {
      if (whoFilter !== "ALL" && (r.by_whom || "") !== whoFilter) return false;
      if (!q) return true;
      return (
        (r.description || "").toLowerCase().includes(q) ||
        (r.by_whom || "").toLowerCase().includes(q) ||
        (r.date || "").includes(q)
      );
    });
  }, [rb.rows, search, whoFilter]);

  const managerExp = rb.rows
    .filter((r) => r.by_whom === "Manager")
    .reduce((a, r) => a + r.expenses, 0);
  const investorExp = rb.rows
    .filter((r) => r.by_whom === "Investor")
    .reduce((a, r) => a + r.expenses, 0);

  const chartData = useMemo(
    () =>
      rb.rows.map((r, idx) => ({
        idx: idx + 1,
        label: r.date ? formatDateDisplay(r.date) : `#${idx + 1}`,
        cashRolling: r.cashRolling,
      })),
    [rb.rows]
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <KpiCard
          label="Rambol Receipts"
          value={formatINR(rb.totalReceipts)}
          subtext={`${rb.rows.length} ledger entries`}
          tone="emerald"
        />
        <KpiCard
          label="Rambol Expenses"
          value={formatINR(rb.totalExpenses)}
          subtext="Day-to-day rolling cash out"
          tone="rose"
        />
        <KpiCard
          label="Rolling Balance"
          value={formatINR(rb.currentRollingBalance)}
          subtext="Receipts minus Expenses"
          tone={rb.currentRollingBalance >= 0 ? "gold" : "rose"}
        />
        <KpiCard
          label="Manager vs. Investor"
          value={formatINR(managerExp)}
          subtext={`Investor: ${formatINR(investorExp)}`}
          tone="blue"
        />
      </div>

      <ChartCard
        title="Rambol Running Cash Rolling Balance"
        subtitle="Cumulative cash trajectory across every ledger entry"
      >
        <div className="h-56 sm:h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ left: -8, right: 6 }}>
              <defs>
                <linearGradient id="rambolGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EAB308" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#EAB308" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="label" stroke="#A1A1AA" fontSize={10} minTickGap={28} />
              <YAxis
                stroke="#A1A1AA"
                fontSize={10}
                width={52}
                tickFormatter={formatCompactINR}
              />
              <Tooltip content={<DarkChartTooltip />} />
              <Area
                type="monotone"
                dataKey="cashRolling"
                name="Cash Rolling"
                stroke="#EAB308"
                strokeWidth={2}
                fill="url(#rambolGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <TableShell
        title="Rambol Rolling Cash Book"
        count={filtered.length}
        rightSlot={
          <select
            value={whoFilter}
            onChange={(e) => setWhoFilter(e.target.value)}
            className={FILTER_SELECT_CLS}
          >
            <option value="ALL">By Whom: All</option>
            <option value="Manager">Manager</option>
            <option value="Investor">Investor</option>
          </select>
        }
        mobileCards={
          filtered.length === 0 ? (
            <p className="p-6 text-center text-xs text-zinc-500">No entries match.</p>
          ) : (
            filtered.map((r, i) => (
              <div key={r.id} className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-zinc-100">
                      {r.description || "—"}
                    </p>
                    <p className="text-xs text-zinc-400">
                      #{r.sort_order ?? i + 1} · {formatDateDisplay(r.date)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    {r.receipts > 0 && (
                      <p className="font-bold tabular-nums text-xs text-emerald-400">
                        +{formatINR(r.receipts)}
                      </p>
                    )}
                    {r.expenses > 0 && (
                      <p className="font-bold tabular-nums text-xs text-rose-400">
                        -{formatINR(r.expenses)}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-2 text-xs">
                    <PartnerBadge partner={r.by_whom} />
                    <span className="text-zinc-400">
                      Bal: <CurrencyText amount={r.cashRolling} colored />
                    </span>
                  </div>
                  <RowActions
                    onEdit={() =>
                      onOpenModal({ entity: "rambol_expense", initialData: r })
                    }
                    onDelete={() =>
                      onDeleteRow(
                        "rambol_expenses",
                        r,
                        `Rambol entry "${r.description || formatDateDisplay(r.date)}"`
                      )
                    }
                  />
                </div>
              </div>
            ))
          )
        }
      >
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-xs text-zinc-400 uppercase">
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3">By Whom</th>
              <th className="px-4 py-3 text-right">Receipts</th>
              <th className="px-4 py-3 text-right">Expenses</th>
              <th className="px-4 py-3 text-right">Cash Rolling</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {filtered.map((r, i) => (
              <tr key={r.id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-2.5 font-mono text-xs text-zinc-500">
                  {r.sort_order ?? i + 1}
                </td>
                <td className="px-4 py-2.5 text-zinc-300 whitespace-nowrap">
                  {formatDateDisplay(r.date)}
                </td>
                <td className="px-4 py-2.5 text-zinc-100">{r.description || "—"}</td>
                <td className="px-4 py-2.5">
                  <PartnerBadge partner={r.by_whom} />
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums text-emerald-400">
                  {r.receipts ? formatINR(r.receipts) : "—"}
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums text-rose-400">
                  {r.expenses ? formatINR(r.expenses) : "—"}
                </td>
                <td className="px-4 py-2.5 text-right font-semibold">
                  <CurrencyText amount={r.cashRolling} colored />
                </td>
                <td className="px-4 py-2.5 text-right">
                  <RowActions
                    onEdit={() =>
                      onOpenModal({ entity: "rambol_expense", initialData: r })
                    }
                    onDelete={() =>
                      onDeleteRow(
                        "rambol_expenses",
                        r,
                        `Rambol entry "${r.description || formatDateDisplay(r.date)}"`
                      )
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableShell>
    </div>
  );
}
