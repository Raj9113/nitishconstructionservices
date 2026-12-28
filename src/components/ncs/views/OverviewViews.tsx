"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  ArrowRightLeft,
  Briefcase,
  Check,
  Coins,
  Landmark,
  Plus,
  Save,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { computeAnalytics } from "@/lib/ncs/calculations";
import {
  formatCompactINR,
  formatDateDisplay,
  formatINR,
} from "@/lib/ncs/format";
import type {
  EditModalRequest,
  FundTransferRow,
  NcsDatabaseState,
  SheetKey,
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

const shortLabel = (val: unknown, max = 16) => {
  const s = String(val ?? "");
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
};

// ============================================================================
// 1. MASTER DASHBOARD VIEW
// ============================================================================
export function DashboardView({
  analytics,
  onNavigate,
  onOpenModal,
}: {
  analytics: AnalyticsResult;
  onNavigate: (sheet: SheetKey) => void;
  onOpenModal: (req: EditModalRequest) => void;
}) {
  const [catChartType, setCatChartType] = useState<"bar" | "donut">("bar");
  const d = analytics.dashboard;

  const activeCategoryData = useMemo(
    () =>
      analytics.partnerTracker.categoryBreakdown
        .filter((c) => c.total > 0)
        .sort((a, b) => b.total - a.total),
    [analytics.partnerTracker.categoryBreakdown]
  );

  const cashFlowChartData = useMemo(
    () => analytics.cashFlow.rows.filter((r) => r.hasActivity).slice(0, 12),
    [analytics.cashFlow.rows]
  );

  const topReceivables = useMemo(
    () =>
      [...analytics.sitePnl.rows]
        .filter((r) => r.balanceReceivable > 0)
        .sort((a, b) => b.balanceReceivable - a.balanceReceivable)
        .slice(0, 6),
    [analytics.sitePnl.rows]
  );

  const activeLoans = useMemo(
    () =>
      analytics.loans.rows
        .filter((l) => l.status === "Active")
        .sort((a, b) => b.outstandingBalance - a.outstandingBalance),
    [analytics.loans.rows]
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Cash Position Section */}
      <div>
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 sm:mb-3">
          <h2 className="text-[11px] sm:text-xs font-bold tracking-[0.16em] sm:tracking-[0.2em] text-[#EAB308] uppercase">
            1 · Cash Position (Money In & Out)
          </h2>
          <button
            type="button"
            onClick={() => onNavigate("cash_flow")}
            className="text-xs font-medium text-zinc-400 hover:text-[#EAB308]"
          >
            Cash Flow →
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-5">
          <KpiCard
            label="Total Received"
            value={formatINR(d.totalReceived)}
            subtext="All client receipts collected"
            tone="emerald"
            icon={<TrendingUp className="h-4 w-4" />}
          />
          <KpiCard
            label="Total Expenses Paid"
            value={formatINR(d.totalExpenses)}
            subtext="Running + Material/Assets"
            tone="rose"
            icon={<TrendingDown className="h-4 w-4" />}
          />
          <KpiCard
            label="Net Cash Profit"
            value={formatINR(d.netCashProfit)}
            subtext="Received minus Expenses"
            tone={d.netCashProfit >= 0 ? "emerald" : "rose"}
            icon={<Coins className="h-4 w-4" />}
          />
          <KpiCard
            label="Loans Outstanding"
            value={formatINR(d.totalLoansOutstanding)}
            subtext={`${analytics.loans.activeCount} active loans`}
            tone="gold"
            icon={<Landmark className="h-4 w-4" />}
          />
          <div className="col-span-2 lg:col-span-1">
            <KpiCard
              label="Current Cash Balance"
              value={formatINR(d.currentCashBalance)}
              subtext="Per Monthly Cash Flow"
              tone={d.currentCashBalance >= 0 ? "emerald" : "rose"}
              icon={<Wallet className="h-4 w-4" />}
            />
          </div>
        </div>
      </div>

      {/* Business Profitability Section */}
      <div>
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 sm:mb-3">
          <h2 className="text-[11px] sm:text-xs font-bold tracking-[0.16em] sm:tracking-[0.2em] text-[#EAB308] uppercase">
            2 · Business Profitability (Contract Basis)
          </h2>
          <button
            type="button"
            onClick={() => onNavigate("site_pnl")}
            className="text-xs font-medium text-zinc-400 hover:text-[#EAB308]"
          >
            Site P&L →
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
          <KpiCard
            label="Total Contract Value"
            value={formatINR(d.totalContractValue)}
            subtext={`Across ${analytics.sitePnl.rows.length} sites`}
            tone="gold"
            icon={<Briefcase className="h-4 w-4" />}
          />
          <KpiCard
            label="Site-Tagged Expenses"
            value={formatINR(d.siteTaggedExpenses)}
            subtext={`Shared: ${formatINR(d.untaggedSharedExpenses)}`}
            tone="neutral"
          />
          <KpiCard
            label="Total Receivable"
            value={formatINR(d.totalReceivable)}
            subtext="Contract minus Received"
            tone={d.totalReceivable >= 0 ? "gold" : "blue"}
          />
          <KpiCard
            label="Net Business Profit"
            value={formatINR(d.netBusinessProfit)}
            subtext={`50% Split: ${formatINR(d.investorBusinessShare50)} each`}
            tone={d.netBusinessProfit >= 0 ? "emerald" : "rose"}
          />
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
        <ChartCard
          title="Monthly Cash Flow Trend"
          subtitle="Receipts vs. Expenses vs. Closing Cash Balance"
        >
          <div className="h-60 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={cashFlowChartData} margin={{ left: -8, right: 6 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis
                  dataKey="monthLabel"
                  stroke="#A1A1AA"
                  fontSize={10}
                  minTickGap={12}
                />
                <YAxis
                  stroke="#A1A1AA"
                  fontSize={10}
                  width={52}
                  tickFormatter={formatCompactINR}
                />
                <Tooltip content={<DarkChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="receipts" name="Receipts" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#F43F5E" radius={[4, 4, 0, 0]} />
                <Line
                  type="monotone"
                  dataKey="closingBalance"
                  name="Closing Balance"
                  stroke="#EAB308"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#EAB308" }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Expense Breakdown by Category"
          subtitle="Includes Equipment Maintenance & Material Assets"
          rightSlot={
            <div className="flex rounded-lg border border-white/10 bg-[#0B0B0D] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setCatChartType("bar")}
                className={`rounded-md px-2.5 py-1 font-medium touch-manipulation ${
                  catChartType === "bar"
                    ? "bg-[#EAB308] text-black"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Bar
              </button>
              <button
                type="button"
                onClick={() => setCatChartType("donut")}
                className={`rounded-md px-2.5 py-1 font-medium touch-manipulation ${
                  catChartType === "donut"
                    ? "bg-[#EAB308] text-black"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Donut
              </button>
            </div>
          }
        >
          <div className="h-60 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {catChartType === "bar" ? (
                <BarChart
                  data={activeCategoryData}
                  layout="vertical"
                  margin={{ left: 0, right: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis
                    type="number"
                    stroke="#A1A1AA"
                    fontSize={10}
                    tickFormatter={formatCompactINR}
                  />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={108}
                    stroke="#D4D4D8"
                    fontSize={10}
                    tickFormatter={(v) => shortLabel(v, 16)}
                  />
                  <Tooltip content={<DarkChartTooltip />} />
                  <Bar dataKey="total" name="Amount Spent" radius={[0, 6, 6, 0]}>
                    {activeCategoryData.map((_, i) => (
                      <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              ) : (
                <PieChart>
                  <Pie
                    data={activeCategoryData}
                    dataKey="total"
                    nameKey="category"
                    innerRadius={48}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {activeCategoryData.map((_, i) => (
                      <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<DarkChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                </PieChart>
              )}
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Bottom Summary Tables: Pending Receivables & Active Loans */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
        <TableShell
          title="Top Pending Site Receivables"
          count={topReceivables.length}
          rightSlot={
            <button
              type="button"
              onClick={() => onOpenModal({ entity: "receipt" })}
              className="text-xs font-semibold text-[#EAB308] hover:underline"
            >
              + Log Receipt
            </button>
          }
          mobileCards={
            topReceivables.length === 0 ? (
              <p className="p-5 text-center text-xs text-zinc-500">
                No pending receivables across sites.
              </p>
            ) : (
              topReceivables.map((r) => (
                <div key={r.siteId} className="p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-zinc-100">
                      {r.siteName}
                    </span>
                    <span className="font-bold tabular-nums text-sm text-[#EAB308]">
                      Due: {formatINR(r.balanceReceivable)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Contract: {formatINR(r.contractValue)}</span>
                    <span className="text-emerald-400">
                      Rec: {formatINR(r.totalReceived)}
                    </span>
                  </div>
                </div>
              ))
            )
          }
        >
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-xs text-zinc-400 uppercase">
              <tr>
                <th className="px-4 py-3">Site</th>
                <th className="px-4 py-3 text-right">Contract</th>
                <th className="px-4 py-3 text-right">Received</th>
                <th className="px-4 py-3 text-right">Pending Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {topReceivables.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-zinc-500">
                    No pending receivables across sites.
                  </td>
                </tr>
              ) : (
                topReceivables.map((r) => (
                  <tr key={r.siteId} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-medium text-zinc-100">{r.siteName}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-zinc-300">
                      {formatINR(r.contractValue)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-emerald-400">
                      {formatINR(r.totalReceived)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#EAB308]">
                      {formatINR(r.balanceReceivable)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </TableShell>

        <TableShell
          title="Active Loans & Liabilities"
          count={activeLoans.length}
          rightSlot={
            <button
              type="button"
              onClick={() => onOpenModal({ entity: "loan_repayment" })}
              className="text-xs font-semibold text-[#EAB308] hover:underline"
            >
              + Log Repayment
            </button>
          }
          mobileCards={
            activeLoans.length === 0 ? (
              <p className="p-5 text-center text-xs text-zinc-500">No active loans.</p>
            ) : (
              activeLoans.map((l) => (
                <div key={l.id} className="p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-zinc-100">
                      <span className="mr-1.5 font-mono text-xs text-[#EAB308]">
                        {l.loan_id}
                      </span>
                      {l.lender}
                    </span>
                    <span className="font-bold tabular-nums text-sm text-rose-400">
                      {formatINR(l.outstandingBalance)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Taken: {formatINR(l.amount_taken)}</span>
                    <span className="text-emerald-400">
                      Repaid: {formatINR(l.repaidTillDate)}
                    </span>
                  </div>
                </div>
              ))
            )
          }
        >
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-xs text-zinc-400 uppercase">
              <tr>
                <th className="px-4 py-3">Loan</th>
                <th className="px-4 py-3">Lender</th>
                <th className="px-4 py-3 text-right">Taken</th>
                <th className="px-4 py-3 text-right">Outstanding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {activeLoans.map((l) => (
                <tr key={l.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#EAB308]">
                    {l.loan_id}
                  </td>
                  <td className="px-4 py-3 font-medium text-zinc-100">{l.lender}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-zinc-300">
                    {formatINR(l.amount_taken)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-rose-400">
                    {formatINR(l.outstandingBalance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableShell>
      </div>
    </div>
  );
}

// ============================================================================
// 2. CASH FLOW VIEW
// ============================================================================
export function CashFlowView({
  analytics,
  search,
  onSaveConfig,
}: {
  analytics: AnalyticsResult;
  search: string;
  onSaveConfig: (key: string, value: string) => Promise<void>;
}) {
  const cf = analytics.cashFlow;
  const [startMonth, setStartMonth] = useState(cf.startMonthKey);
  const [openingBal, setOpeningBal] = useState(String(cf.openingCashBalance));
  const [hideEmptyFuture, setHideEmptyFuture] = useState(true);
  const [savingCfg, setSavingCfg] = useState(false);

  const visibleRows = useMemo(() => {
    let rows = cf.rows;
    if (hideEmptyFuture) {
      let lastActiveIdx = 0;
      rows.forEach((r, idx) => {
        if (r.hasActivity) lastActiveIdx = idx;
      });
      rows = rows.slice(0, Math.max(lastActiveIdx + 2, 8));
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      rows = rows.filter((r) => r.monthLabel.toLowerCase().includes(q));
    }
    return rows;
  }, [cf.rows, hideEmptyFuture, search]);

  const totalIn = cf.rows.reduce((a, r) => a + r.receipts + r.loansReceived, 0);
  const totalOut = cf.rows.reduce((a, r) => a + r.expenses + r.loansRepaid, 0);

  async function saveAssumptions(e: React.FormEvent) {
    e.preventDefault();
    setSavingCfg(true);
    try {
      await onSaveConfig("cash_flow_start_month", `${startMonth}-01`);
      await onSaveConfig("opening_cash_balance", String(Number(openingBal || 0)));
    } finally {
      setSavingCfg(false);
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Editable Config Bar */}
      <form
        onSubmit={saveAssumptions}
        className="flex flex-col gap-3.5 rounded-2xl border border-[#EAB308]/30 bg-[#141418] p-3.5 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:p-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-end sm:gap-4">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#EAB308]">
              Start Month (app_config)
            </span>
            <input
              type="month"
              value={startMonth}
              onChange={(e) => setStartMonth(e.target.value)}
              className="min-h-10 w-full sm:w-auto rounded-xl border border-white/15 bg-[#0B0B0D] px-3 py-2 text-base sm:text-sm text-zinc-100 outline-none focus:border-[#EAB308]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-[#EAB308]">
              Opening Cash Balance (₹)
            </span>
            <input
              type="number"
              step="any"
              value={openingBal}
              onChange={(e) => setOpeningBal(e.target.value)}
              className="min-h-10 w-full sm:w-44 rounded-xl border border-white/15 bg-[#0B0B0D] px-3 py-2 text-base sm:text-sm text-zinc-100 outline-none focus:border-[#EAB308]"
            />
          </label>
          <button
            type="submit"
            disabled={savingCfg}
            className="inline-flex min-h-10 w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-[#EAB308] px-4 py-2 text-xs font-semibold text-black hover:bg-[#FACC15] disabled:opacity-60 touch-manipulation"
          >
            <Save className="h-3.5 w-3.5" />
            {savingCfg ? "Saving..." : "Save to Supabase"}
          </button>
        </div>

        <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={hideEmptyFuture}
            onChange={(e) => setHideEmptyFuture(e.target.checked)}
            className="h-4 w-4 accent-[#EAB308]"
          />
          Hide empty future months
        </label>
      </form>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <KpiCard
          label="Opening Balance"
          value={formatINR(cf.openingCashBalance)}
          subtext={`Starting ${cf.rows[0]?.monthLabel ?? startMonth}`}
          tone="neutral"
        />
        <KpiCard
          label="Total Cash Inflows"
          value={formatINR(totalIn)}
          subtext="Receipts + Loans Received"
          tone="emerald"
        />
        <KpiCard
          label="Total Cash Outflows"
          value={formatINR(totalOut)}
          subtext="Expenses + Loans Repaid"
          tone="rose"
        />
        <KpiCard
          label="Current Closing Balance"
          value={formatINR(cf.currentCashBalance)}
          subtext="Auto-rolled month by month"
          tone={cf.currentCashBalance >= 0 ? "emerald" : "rose"}
        />
      </div>

      {/* Composed Chart */}
      <ChartCard
        title="Monthly Inflows, Outflows & Closing Balance"
        subtitle="Aggregated from Receipts, Expenses, Loans & Loan Repayments"
      >
        <div className="h-60 sm:h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={visibleRows} margin={{ left: -8, right: 6 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis
                dataKey="monthLabel"
                stroke="#A1A1AA"
                fontSize={10}
                minTickGap={12}
              />
              <YAxis
                stroke="#A1A1AA"
                fontSize={10}
                width={52}
                tickFormatter={formatCompactINR}
              />
              <Tooltip content={<DarkChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="receipts" name="Receipts" fill="#10B981" radius={[3, 3, 0, 0]} />
              <Bar dataKey="loansReceived" name="Loans In" fill="#3B82F6" radius={[3, 3, 0, 0]} />
              <Bar dataKey="expenses" name="Expenses" fill="#F43F5E" radius={[3, 3, 0, 0]} />
              <Bar dataKey="loansRepaid" name="Loans Repaid" fill="#A855F7" radius={[3, 3, 0, 0]} />
              <Line
                type="monotone"
                dataKey="closingBalance"
                name="Closing Balance"
                stroke="#EAB308"
                strokeWidth={2.5}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Monthly Statement Table + Mobile Cards */}
      <TableShell
        title="Monthly Cash Flow Statement"
        count={visibleRows.length}
        mobileCards={visibleRows.map((r) => (
          <div key={r.monthKey} className="p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-display text-sm font-bold text-zinc-100">
                {r.monthLabel}
              </span>
              <span className="text-xs text-zinc-400">
                Closing:{" "}
                <strong className="text-sm">
                  <CurrencyText amount={r.closingBalance} colored />
                </strong>
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-xl bg-[#0B0B0D]/70 p-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-500">Opening:</span>
                <span className="tabular-nums text-zinc-300">
                  {formatINR(r.openingBalance)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Net Flow:</span>
                <CurrencyText amount={r.netCashFlow} colored />
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Receipts:</span>
                <span className="tabular-nums text-emerald-400">
                  {formatINR(r.receipts)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Expenses:</span>
                <span className="tabular-nums text-rose-400">
                  {formatINR(r.expenses)}
                </span>
              </div>
              {(r.loansReceived > 0 || r.loansRepaid > 0) && (
                <>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Loans In:</span>
                    <span className="tabular-nums text-sky-400">
                      {formatINR(r.loansReceived)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Repaid:</span>
                    <span className="tabular-nums text-purple-400">
                      {formatINR(r.loansRepaid)}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      >
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-xs text-zinc-400 uppercase">
            <tr>
              <th className="px-4 py-3">Month</th>
              <th className="px-4 py-3 text-right">Opening Balance</th>
              <th className="px-4 py-3 text-right">Receipts</th>
              <th className="px-4 py-3 text-right">Expenses</th>
              <th className="px-4 py-3 text-right">Loans Received</th>
              <th className="px-4 py-3 text-right">Loans Repaid</th>
              <th className="px-4 py-3 text-right">Net Cash Flow</th>
              <th className="px-4 py-3 text-right">Closing Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {visibleRows.map((r) => (
              <tr key={r.monthKey} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3 font-semibold text-zinc-100 whitespace-nowrap">
                  {r.monthLabel}
                </td>
                <td className="px-4 py-3 text-right">
                  <CurrencyText amount={r.openingBalance} />
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-emerald-400">
                  {formatINR(r.receipts)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-rose-400">
                  {formatINR(r.expenses)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-sky-400">
                  {formatINR(r.loansReceived)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-purple-400">
                  {formatINR(r.loansRepaid)}
                </td>
                <td className="px-4 py-3 text-right">
                  <CurrencyText amount={r.netCashFlow} colored />
                </td>
                <td className="px-4 py-3 text-right font-bold">
                  <CurrencyText amount={r.closingBalance} colored />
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
// 3. SITE P&L VIEW
// ============================================================================
export function SitePnlView({
  analytics,
  search,
}: {
  analytics: AnalyticsResult;
  search: string;
}) {
  const sp = analytics.sitePnl;
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sp.rows;
    return sp.rows.filter(
      (r) =>
        r.siteName.toLowerCase().includes(q) ||
        (r.location || "").toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
    );
  }, [sp.rows, search]);

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <KpiCard
          label="Total Contract Value"
          value={formatINR(sp.totalContractValue)}
          subtext={`${sp.rows.length} sites`}
          tone="gold"
        />
        <KpiCard
          label="Total Collected"
          value={formatINR(sp.totalReceived)}
          subtext="Client receipts logged"
          tone="emerald"
        />
        <KpiCard
          label="Balance Receivable"
          value={formatINR(sp.totalReceivable)}
          subtext="Contract minus Collected"
          tone={sp.totalReceivable > 0 ? "gold" : "blue"}
        />
        <KpiCard
          label="Site-Tagged Profit"
          value={formatINR(sp.totalTaggedProfit)}
          subtext={`Tagged Exp: ${formatINR(sp.siteTaggedExpenses)}`}
          tone={sp.totalTaggedProfit >= 0 ? "emerald" : "rose"}
        />
      </div>

      {/* Untagged / Shared Expenses Banner */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-[#EAB308]/30 bg-[#EAB308]/10 px-3.5 py-3 text-xs sm:px-4 sm:py-3.5 sm:text-sm">
        <AlertCircle className="mt-0.5 h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-[#EAB308]" />
        <div className="min-w-0 leading-relaxed text-zinc-200">
          <strong className="text-[#FACC15]">
            Shared / Untagged Expenses: {formatINR(sp.untaggedSharedExpenses)}
          </strong>{" "}
          (shuttering stock, machinery, general crew). Whole-business Net Profit after
          shared expenses is{" "}
          <strong
            className={
              analytics.dashboard.netBusinessProfit >= 0
                ? "text-emerald-400"
                : "text-rose-400"
            }
          >
            {formatINR(analytics.dashboard.netBusinessProfit)}
          </strong>
          .
        </div>
      </div>

      {/* Grouped Bar Chart */}
      <ChartCard
        title="Site-wise Contract vs. Received vs. Tagged Expenses"
        subtitle="Collection progress and direct site cost across projects"
      >
        <div className="h-60 sm:h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={filtered} margin={{ left: -8, right: 6 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis
                dataKey="siteName"
                stroke="#A1A1AA"
                fontSize={10}
                minTickGap={14}
                tickFormatter={(v) => shortLabel(v, 12)}
              />
              <YAxis
                stroke="#A1A1AA"
                fontSize={10}
                width={52}
                tickFormatter={formatCompactINR}
              />
              <Tooltip content={<DarkChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="contractValue" name="Contract Value" fill="#EAB308" radius={[3, 3, 0, 0]} />
              <Bar dataKey="totalReceived" name="Received" fill="#10B981" radius={[3, 3, 0, 0]} />
              <Bar dataKey="totalExpenses" name="Tagged Expenses" fill="#F43F5E" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Site P&L Table + Mobile Cards */}
      <TableShell
        title="Auto-Calculated Site Profit & Loss"
        count={filtered.length}
        mobileCards={filtered.map((r) => (
          <div key={r.siteId} className="p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-zinc-100">{r.siteName}</span>
              <StatusBadge status={r.status} />
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-xl bg-[#0B0B0D]/70 p-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-500">Contract:</span>
                <span className="tabular-nums text-zinc-200">
                  {formatINR(r.contractValue)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Received:</span>
                <span className="tabular-nums text-emerald-400">
                  {formatINR(r.totalReceived)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Expenses:</span>
                <span className="tabular-nums text-rose-400">
                  {formatINR(r.totalExpenses)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Due:</span>
                <CurrencyText amount={r.balanceReceivable} colored />
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Profit:</span>
                <CurrencyText amount={r.profitLoss} colored />
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">50% Split:</span>
                <CurrencyText amount={r.investorShare50} colored />
              </div>
            </div>
          </div>
        ))}
      >
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-xs text-zinc-400 uppercase">
            <tr>
              <th className="px-4 py-3">Site / Project</th>
              <th className="px-4 py-3 text-right">Contract Value</th>
              <th className="px-4 py-3 text-right">Total Received</th>
              <th className="px-4 py-3 text-right">Tagged Expenses</th>
              <th className="px-4 py-3 text-right">Balance Receivable</th>
              <th className="px-4 py-3 text-right">Profit / Loss</th>
              <th className="px-4 py-3 text-right">Investor 50%</th>
              <th className="px-4 py-3 text-right">Manager 50%</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {filtered.map((r) => (
              <tr key={r.siteId} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3 font-semibold text-zinc-100 whitespace-nowrap">
                  {r.siteName}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-zinc-200">
                  {formatINR(r.contractValue)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-emerald-400">
                  {formatINR(r.totalReceived)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-rose-400">
                  {formatINR(r.totalExpenses)}
                </td>
                <td className="px-4 py-3 text-right">
                  <CurrencyText amount={r.balanceReceivable} colored />
                </td>
                <td className="px-4 py-3 text-right font-semibold">
                  <CurrencyText amount={r.profitLoss} colored />
                </td>
                <td className="px-4 py-3 text-right">
                  <CurrencyText amount={r.investorShare50} colored />
                </td>
                <td className="px-4 py-3 text-right">
                  <CurrencyText amount={r.managerShare50} colored />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={r.status} />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-[#EAB308]/30 bg-[#0B0B0D]/80 font-bold text-zinc-100">
            <tr>
              <td className="px-4 py-3">TOTAL</td>
              <td className="px-4 py-3 text-right tabular-nums">
                {formatINR(sp.totalContractValue)}
              </td>
              <td className="px-4 py-3 text-right tabular-nums text-emerald-400">
                {formatINR(sp.totalReceived)}
              </td>
              <td className="px-4 py-3 text-right tabular-nums text-rose-400">
                {formatINR(sp.siteTaggedExpenses)}
              </td>
              <td className="px-4 py-3 text-right">
                <CurrencyText amount={sp.totalReceivable} colored />
              </td>
              <td className="px-4 py-3 text-right">
                <CurrencyText amount={sp.totalTaggedProfit} colored />
              </td>
              <td className="px-4 py-3 text-right">
                <CurrencyText amount={sp.totalTaggedProfit * 0.5} colored />
              </td>
              <td className="px-4 py-3 text-right">
                <CurrencyText amount={sp.totalTaggedProfit * 0.5} colored />
              </td>
              <td className="px-4 py-3" />
            </tr>
          </tfoot>
        </table>
      </TableShell>
    </div>
  );
}

// ============================================================================
// 4. PARTNER EXPENSE TRACKER (Sheet2)
// ============================================================================
export function PartnerTrackerView({
  state,
  analytics,
  search,
  onSaveConfig,
  onToggleCategoryDeduct,
  onOpenModal,
  onDeleteRow,
}: {
  state: NcsDatabaseState;
  analytics: AnalyticsResult;
  search: string;
  onSaveConfig: (key: string, value: string) => Promise<void>;
  onToggleCategoryDeduct: (category: string, nextVal: boolean) => Promise<void>;
  onOpenModal: (req: EditModalRequest) => void;
  onDeleteRow: (table: "fund_transfers", row: FundTransferRow, label: string) => void;
}) {
  const pt = analytics.partnerTracker;
  const [pctInput, setPctInput] = useState(String(pt.managerSharePct));
  const [savingPct, setSavingPct] = useState(false);

  const filteredTransfers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return state.fund_transfers;
    return state.fund_transfers.filter(
      (f) =>
        f.from_partner.toLowerCase().includes(q) ||
        f.to_partner.toLowerCase().includes(q) ||
        (f.notes || "").toLowerCase().includes(q)
    );
  }, [state.fund_transfers, search]);

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Top 4 KPIs */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <KpiCard
          label="Net Operating Profit"
          value={formatINR(pt.netOperatingProfit)}
          subtext={`Receipts − Running (${formatINR(pt.runningExpensesTotal)})`}
          tone={pt.netOperatingProfit >= 0 ? "emerald" : "rose"}
        />
        <KpiCard
          label="Manager Profit Payable"
          value={formatINR(pt.managerProfitBalancePayable)}
          subtext={`${pt.managerSharePct}% share minus drawings`}
          tone="gold"
        />
        <KpiCard
          label="Net Investment Out"
          value={formatINR(pt.netInvestmentOutstanding)}
          subtext={`Assets Memo: ${formatINR(pt.assetMaterialExpensesTotal)}`}
          tone="blue"
        />
        <KpiCard
          label="Cash With Manager"
          value={formatINR(pt.cashBalanceWithManager, { accountingParens: true })}
          subtext={
            pt.cashBalanceWithManager < 0
              ? "Negative: Manager spent more than received"
              : "Business cash held by Manager"
          }
          tone={pt.cashBalanceWithManager >= 0 ? "emerald" : "rose"}
        />
      </div>

      {/* 3 Accounting Cards (Matching Sheet2 Sections 1, 2, 3) */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
        {/* Section 1 */}
        <div className="min-w-0 rounded-2xl border border-white/[0.08] bg-[#141418] p-4 sm:p-5">
          <h3 className="text-xs font-bold tracking-[0.18em] text-[#EAB308] uppercase">
            1 · Profit & Manager Share
          </h3>
          <div className="mt-4 space-y-2.5 text-xs sm:text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Total Client Receipts</span>
              <span className="font-semibold tabular-nums text-emerald-400">
                {formatINR(pt.totalClientReceipts)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Less: Running Expenses (&apos;Yes&apos;)</span>
              <span className="tabular-nums text-rose-400">
                {formatINR(pt.runningExpensesTotal)}
              </span>
            </div>
            <div className="flex justify-between gap-2 border-t border-white/10 pt-2 font-bold">
              <span className="text-zinc-100">NET OPERATING PROFIT</span>
              <CurrencyText amount={pt.netOperatingProfit} colored />
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingPct(true);
                try {
                  await onSaveConfig(
                    "manager_profit_share_pct",
                    String(Number(pctInput || 50))
                  );
                } finally {
                  setSavingPct(false);
                }
              }}
              className="flex items-center justify-between gap-2 rounded-xl border border-[#EAB308]/30 bg-[#0B0B0D] px-3 py-2"
            >
              <span className="text-xs font-semibold text-[#EAB308]">
                Manager Share %
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="100"
                  value={pctInput}
                  onChange={(e) => setPctInput(e.target.value)}
                  className="h-9 w-16 rounded-lg border border-white/15 bg-[#141418] px-2 text-right text-base sm:text-xs font-bold text-zinc-100 outline-none focus:border-[#EAB308]"
                />
                <button
                  type="submit"
                  disabled={savingPct}
                  className="h-9 rounded-lg bg-[#EAB308] px-3 text-xs font-semibold text-black hover:bg-[#FACC15] touch-manipulation"
                >
                  {savingPct ? "..." : "Save"}
                </button>
              </div>
            </form>

            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Investor (Owner) Share</span>
              <span className="tabular-nums text-zinc-200">
                {formatINR(pt.investorOperatingProfitShare)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Manager Profit Share</span>
              <span className="tabular-nums text-zinc-200">
                {formatINR(pt.managerOperatingProfitShare)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Less: Manager Drawings</span>
              <span className="tabular-nums text-zinc-400">
                {formatINR(pt.managerDrawings)}
              </span>
            </div>
            <div className="flex justify-between gap-2 rounded-xl bg-[#EAB308]/12 px-3 py-2.5 font-bold text-[#FACC15]">
              <span>MANAGER PAYABLE</span>
              <span className="tabular-nums">
                {formatINR(pt.managerProfitBalancePayable)}
              </span>
            </div>
          </div>
        </div>

        {/* Section 2 */}
        <div className="min-w-0 rounded-2xl border border-white/[0.08] bg-[#141418] p-4 sm:p-5">
          <h3 className="text-xs font-bold tracking-[0.18em] text-[#EAB308] uppercase">
            2 · Investor Money Put Into Business
          </h3>
          <div className="mt-4 space-y-2.5 text-xs sm:text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Direct Expenses by Investor</span>
              <span className="tabular-nums text-zinc-200">
                {formatINR(pt.expensesPaidByInvestor)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Loan Repayments by Investor</span>
              <span className="tabular-nums text-zinc-200">
                {formatINR(pt.loanRepaymentsByInvestor)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Cash Given to Manager</span>
              <span className="tabular-nums text-zinc-200">
                {formatINR(pt.cashGivenToManager)}
              </span>
            </div>
            <div className="flex justify-between gap-2 border-t border-white/10 pt-2 font-semibold">
              <span className="text-zinc-200">TOTAL INVESTED</span>
              <span className="tabular-nums text-zinc-100">
                {formatINR(pt.totalInvestedByInvestor)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Less: Receipts by Investor</span>
              <span className="tabular-nums text-emerald-400">
                {formatINR(pt.receiptsCollectedByInvestor)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Less: Returned by Manager</span>
              <span className="tabular-nums text-zinc-400">
                {formatINR(pt.cashReturnedByManager)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Less: Investor Drawings</span>
              <span className="tabular-nums text-zinc-400">
                {formatINR(pt.investorDrawings)}
              </span>
            </div>
            <div className="flex justify-between gap-2 rounded-xl bg-sky-500/12 px-3 py-2.5 font-bold text-sky-300">
              <span>NET INVESTMENT OUT</span>
              <span className="tabular-nums">{formatINR(pt.netInvestmentOutstanding)}</span>
            </div>
            <div className="border-t border-white/[0.06] pt-2 text-xs text-zinc-400 space-y-1">
              <div className="flex justify-between gap-2">
                <span>Memo: Material & Equipment</span>
                <span className="font-semibold text-zinc-200">
                  {formatINR(pt.assetMaterialExpensesTotal)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Memo: Capital Introduced</span>
                <span className="font-semibold text-zinc-200">
                  {formatINR(pt.investorCapitalIntroduced)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3 */}
        <div className="min-w-0 rounded-2xl border border-white/[0.08] bg-[#141418] p-4 sm:p-5">
          <h3 className="text-xs font-bold tracking-[0.18em] text-[#EAB308] uppercase">
            3 · Cash With Manager
          </h3>
          <div className="mt-4 space-y-2.5 text-xs sm:text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Receipts Collected by Manager</span>
              <span className="tabular-nums text-emerald-400">
                {formatINR(pt.receiptsCollectedByManager)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Cash Received from Investor</span>
              <span className="tabular-nums text-zinc-200">
                {formatINR(pt.cashGivenToManager)}
              </span>
            </div>
            <div className="flex justify-between gap-2 border-t border-white/10 pt-2 font-semibold">
              <span className="text-zinc-200">TOTAL CASH RECEIVED</span>
              <span className="tabular-nums text-zinc-100">
                {formatINR(pt.totalCashReceivedByManager)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Less: Expenses Paid by Manager</span>
              <span className="tabular-nums text-rose-400">
                {formatINR(pt.expensesPaidByManager)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Less: Returned to Investor</span>
              <span className="tabular-nums text-zinc-400">
                {formatINR(pt.cashReturnedByManager)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-zinc-400">Less: Profit Taken by Manager</span>
              <span className="tabular-nums text-zinc-400">
                {formatINR(pt.managerDrawings)}
              </span>
            </div>
            <div
              className={`flex justify-between gap-2 rounded-xl px-3 py-2.5 font-bold ${
                pt.cashBalanceWithManager < 0
                  ? "border border-rose-500/30 bg-rose-500/15 text-rose-300"
                  : "bg-emerald-500/15 text-emerald-300"
              }`}
            >
              <span>CASH WITH MANAGER</span>
              <span className="tabular-nums">
                {formatINR(pt.cashBalanceWithManager, { accountingParens: true })}
              </span>
            </div>
            {pt.cashBalanceWithManager < 0 && (
              <p className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-2.5 text-xs text-rose-300">
                Negative balance means Manager has spent more on expenses than client cash
                received. Log any cash handed to him in the{" "}
                <strong>Fund Transfer Log</strong> below.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Chart + Category Deduction Table */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <TableShell
            title="Expenses by Category & Profit Deduction"
            count={pt.categoryBreakdown.length}
            mobileCards={pt.categoryBreakdown.map((c) => (
              <div key={c.category} className="p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-sm text-zinc-100">{c.category}</span>
                  <button
                    type="button"
                    onClick={() => onToggleCategoryDeduct(c.category, !c.deductFromProfit)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold touch-manipulation ${
                      c.deductFromProfit
                        ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                        : "border-rose-500/35 bg-rose-500/15 text-rose-300"
                    }`}
                  >
                    {c.deductFromProfit ? (
                      <>
                        <Check className="h-3 w-3" /> Deduct: Yes
                      </>
                    ) : (
                      "Asset (No)"
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>
                    Inv: {c.paidByInvestor ? formatINR(c.paidByInvestor) : "₹0"} · Mgr:{" "}
                    {c.paidByManager ? formatINR(c.paidByManager) : "₹0"}
                  </span>
                  <span className="font-bold tabular-nums text-zinc-100">
                    {formatINR(c.total)}
                  </span>
                </div>
              </div>
            ))}
          >
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-xs text-zinc-400 uppercase">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-center">Deduct from Profit?</th>
                  <th className="px-4 py-3 text-right">Investor</th>
                  <th className="px-4 py-3 text-right">Manager</th>
                  <th className="px-4 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {pt.categoryBreakdown.map((c) => (
                  <tr key={c.category} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-2.5 font-medium text-zinc-100">{c.category}</td>
                    <td className="px-4 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          onToggleCategoryDeduct(c.category, !c.deductFromProfit)
                        }
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition ${
                          c.deductFromProfit
                            ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                            : "border-rose-500/35 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                        }`}
                      >
                        {c.deductFromProfit ? (
                          <>
                            <Check className="h-3 w-3" /> Yes
                          </>
                        ) : (
                          "No (Asset)"
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-zinc-300">
                      {c.paidByInvestor ? formatINR(c.paidByInvestor) : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-zinc-300">
                      {c.paidByManager ? formatINR(c.paidByManager) : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-zinc-100">
                      {c.total ? formatINR(c.total) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-white/15 bg-[#0B0B0D]/80 font-bold text-zinc-100">
                <tr>
                  <td className="px-4 py-3">TOTAL</td>
                  <td className="px-4 py-3 text-center text-xs text-zinc-400">
                    Running: {formatINR(pt.runningExpensesTotal)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#EAB308]">
                    {formatINR(pt.expensesPaidByInvestor)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-sky-400">
                    {formatINR(pt.expensesPaidByManager)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatINR(analytics.dashboard.totalExpenses)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </TableShell>
        </div>

        <div className="min-w-0 lg:col-span-5 space-y-4 sm:space-y-5">
          <ChartCard
            title="Monthly Partner Spend"
            subtitle="Investor vs. Manager monthly expenditure"
          >
            <div className="h-56 sm:h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pt.partnerMonthlyExpenses} margin={{ left: -8, right: 6 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="monthLabel" stroke="#A1A1AA" fontSize={10} />
                  <YAxis
                    stroke="#A1A1AA"
                    fontSize={10}
                    width={52}
                    tickFormatter={formatCompactINR}
                  />
                  <Tooltip content={<DarkChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="paidByInvestor" name="Paid by Investor" stackId="a" fill="#EAB308" />
                  <Bar dataKey="paidByManager" name="Paid by Manager" stackId="a" fill="#3B82F6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <TableShell
            title="Monthly Expenses Table"
            count={pt.partnerMonthlyExpenses.length}
          >
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-zinc-400 uppercase">
                <tr>
                  <th className="px-3 py-2.5">Month</th>
                  <th className="px-3 py-2.5 text-right">Running</th>
                  <th className="px-3 py-2.5 text-right">Investor</th>
                  <th className="px-3 py-2.5 text-right">Manager</th>
                  <th className="px-3 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {pt.partnerMonthlyExpenses.map((m) => (
                  <tr key={m.monthKey}>
                    <td className="px-3 py-2 font-medium text-zinc-200 whitespace-nowrap">
                      {m.monthLabel}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-zinc-300">
                      {formatINR(m.runningExpenses)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-[#EAB308]">
                      {m.paidByInvestor ? formatINR(m.paidByInvestor) : "—"}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-sky-400">
                      {m.paidByManager ? formatINR(m.paidByManager) : "—"}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums text-zinc-100">
                      {formatINR(m.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableShell>
        </div>
      </div>

      {/* Fund Transfer Log */}
      <TableShell
        title="Fund Transfer Log (Investor ↔ Manager)"
        count={filteredTransfers.length}
        rightSlot={
          <button
            type="button"
            onClick={() => onOpenModal({ entity: "fund_transfer" })}
            className="inline-flex min-h-9 w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-[#EAB308] px-3.5 py-1.5 text-xs font-semibold text-black hover:bg-[#FACC15] touch-manipulation"
          >
            <Plus className="h-3.5 w-3.5" /> Add Transfer
          </button>
        }
        mobileCards={
          filteredTransfers.length === 0 ? (
            <p className="p-6 text-center text-xs text-zinc-500">
              No fund transfers logged yet.
            </p>
          ) : (
            filteredTransfers.map((ft) => (
              <div key={ft.id} className="p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <PartnerBadge partner={ft.from_partner} />
                    <ArrowRightLeft className="h-3.5 w-3.5 text-zinc-500" />
                    <PartnerBadge partner={ft.to_partner} />
                  </div>
                  <span className="font-bold tabular-nums text-sm text-[#EAB308]">
                    {formatINR(ft.amount)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                  <span>
                    {formatDateDisplay(ft.date)} · {ft.payment_mode || "Cash"}
                    {ft.notes ? ` · ${ft.notes}` : ""}
                  </span>
                  <RowActions
                    onEdit={() =>
                      onOpenModal({ entity: "fund_transfer", initialData: ft })
                    }
                    onDelete={() =>
                      onDeleteRow(
                        "fund_transfers",
                        ft,
                        `Transfer ${ft.from_partner} → ${ft.to_partner} (${formatINR(ft.amount)})`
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
              <th className="px-4 py-3">From</th>
              <th className="px-4 py-3">To</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3">Payment Mode</th>
              <th className="px-4 py-3">Notes</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {filteredTransfers.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-zinc-500">
                  No fund transfers logged yet.
                </td>
              </tr>
            ) : (
              filteredTransfers.map((ft) => (
                <tr key={ft.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 text-zinc-300">{formatDateDisplay(ft.date)}</td>
                  <td className="px-4 py-3">
                    <PartnerBadge partner={ft.from_partner} />
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5">
                      <ArrowRightLeft className="h-3.5 w-3.5 text-zinc-500" />
                      <PartnerBadge partner={ft.to_partner} />
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#EAB308]">
                    {formatINR(ft.amount)}
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{ft.payment_mode || "—"}</td>
                  <td className="px-4 py-3 text-zinc-400">{ft.notes || "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <RowActions
                      onEdit={() =>
                        onOpenModal({ entity: "fund_transfer", initialData: ft })
                      }
                      onDelete={() =>
                        onDeleteRow(
                          "fund_transfers",
                          ft,
                          `Transfer ${ft.from_partner} → ${ft.to_partner} (${formatINR(ft.amount)})`
                        )
                      }
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </TableShell>
    </div>
  );
}
