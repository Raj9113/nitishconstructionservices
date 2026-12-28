"use client";

import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CalendarDays, Grid, Plus, UserPlus } from "lucide-react";
import { computeAnalytics, computeLabourMonth } from "@/lib/ncs/calculations";
import {
  formatCompactINR,
  formatDateDisplay,
  formatINR,
  formatMonthLabel,
} from "@/lib/ncs/format";
import type {
  EditModalRequest,
  LabourWorkerRow,
  LoanRepaymentRow,
  LoanRow,
  NcsDatabaseState,
  OtherReceivedRow,
  PartnerLedgerRow,
  PartyBalanceRow,
} from "@/lib/ncs/types";
import {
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

const shortLabel = (val: unknown, max = 11) => {
  const s = String(val ?? "");
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
};

// ============================================================================
// 1. LABOUR WAGES VIEW
// ============================================================================
export function LabourWagesView({
  state,
  search,
  selectedMonth,
  onChangeMonth,
  onOpenModal,
  onDeleteWorker,
}: {
  state: NcsDatabaseState;
  search: string;
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
  onOpenModal: (req: EditModalRequest) => void;
  onDeleteWorker: (table: "labour_workers", row: LabourWorkerRow, label: string) => void;
}) {
  const [showDailyGrid, setShowDailyGrid] = useState(true);
  const labour = useMemo(
    () => computeLabourMonth(state, selectedMonth),
    [state, selectedMonth]
  );

  const filteredWorkers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return labour.workers;
    return labour.workers.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        (w.designation || "").toLowerCase().includes(q)
    );
  }, [labour.workers, search]);

  const rawWorkerMap = useMemo(
    () => new Map(state.labour_workers.map((w) => [w.id, w])),
    [state.labour_workers]
  );

  const daysArr = Array.from({ length: labour.daysCount }, (_, i) => i + 1);
  const quickMonths = ["2026-09", "2026-10", "2026-11", "2026-12"];

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Month Bar & Quick Actions */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#141418] p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-zinc-400 uppercase">Month:</span>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => e.target.value && onChangeMonth(e.target.value)}
            className="min-h-10 rounded-xl border border-[#EAB308]/40 bg-[#0B0B0D] px-3 py-1.5 text-base sm:text-sm font-semibold text-[#FACC15] outline-none"
          />
          <div className="flex flex-wrap gap-1.5">
            {quickMonths.map((mk) => (
              <button
                key={mk}
                type="button"
                onClick={() => onChangeMonth(mk)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition touch-manipulation ${
                  selectedMonth === mk
                    ? "bg-[#EAB308] text-black font-semibold"
                    : "border border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25"
                }`}
              >
                {formatMonthLabel(mk)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={() =>
              onOpenModal({
                entity: "labour_attendance",
                initialData: {
                  worker_id: state.labour_workers[0]?.id ?? "",
                  work_date: `${selectedMonth}-01`,
                  hours_worked: "8",
                  advance_taken: "0",
                },
              })
            }
            className="col-span-2 sm:col-span-1 inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#EAB308] px-3.5 py-2 text-xs font-semibold text-black hover:bg-[#FACC15] touch-manipulation"
          >
            <CalendarDays className="h-3.5 w-3.5" /> Log Attendance / Advance
          </button>
          <button
            type="button"
            onClick={() => onOpenModal({ entity: "labour_worker" })}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#EAB308]/40 bg-[#EAB308]/12 px-3 py-2 text-xs font-semibold text-[#FACC15] hover:bg-[#EAB308]/20 touch-manipulation"
          >
            <UserPlus className="h-3.5 w-3.5" /> Add Worker
          </button>
          <button
            type="button"
            onClick={() => setShowDailyGrid((v) => !v)}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.03] px-3 py-2 text-xs font-medium text-zinc-200 hover:border-white/25 touch-manipulation"
          >
            <Grid className="h-3.5 w-3.5 text-[#EAB308]" />
            {showDailyGrid ? "Hide Grid" : "Daily Grid"}
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <KpiCard
          label="Total Workers"
          value={`${labour.totals.totalWorkers}`}
          subtext={`${labour.totals.activeWorkers} active in ${formatMonthLabel(selectedMonth)}`}
          tone="gold"
        />
        <KpiCard
          label="Wages Earned"
          value={formatINR(labour.totals.wagesEarned)}
          subtext={`${labour.totals.presentDays} Days + ${labour.totals.otHours} OT hrs`}
          tone="emerald"
        />
        <KpiCard
          label="Advances Taken"
          value={formatINR(labour.totals.advanceTaken)}
          subtext="Daily cash advances paid"
          tone="rose"
        />
        <KpiCard
          label="Net Wages Payable"
          value={formatINR(labour.totals.netPayable)}
          subtext="Wages Earned minus Advances"
          tone={labour.totals.netPayable > 0 ? "gold" : "emerald"}
        />
      </div>

      {/* Chart */}
      <ChartCard
        title={`Worker Wages vs. Advances (${formatMonthLabel(selectedMonth)})`}
        subtitle="Present Days = (Total Hrs − OT Hrs)/8 · OT = SUM(max(0, hrs − 8))"
      >
        <div className="h-56 sm:h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={filteredWorkers} margin={{ left: -8, right: 6 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis
                dataKey="name"
                stroke="#A1A1AA"
                fontSize={10}
                minTickGap={10}
                tickFormatter={(v) => shortLabel(v, 10)}
              />
              <YAxis
                stroke="#A1A1AA"
                fontSize={10}
                width={52}
                tickFormatter={formatCompactINR}
              />
              <Tooltip content={<DarkChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="wagesEarned" name="Wages Earned" fill="#10B981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="advanceTaken" name="Advance Taken" fill="#F43F5E" radius={[4, 4, 0, 0]} />
              <Bar dataKey="netPayable" name="Net Payable" fill="#EAB308" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Worker Monthly Summary Table + Mobile Cards */}
      <TableShell
        title={`Labour Monthly Summary — ${formatMonthLabel(selectedMonth)}`}
        count={filteredWorkers.length}
        mobileCards={filteredWorkers.map((w) => {
          const raw = rawWorkerMap.get(w.workerId);
          return (
            <div key={w.workerId} className="p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-sm text-zinc-100">
                    <span className="mr-1.5 font-mono text-xs text-zinc-500">
                      #{w.sNo}
                    </span>
                    {w.name}
                  </p>
                  <p className="text-xs text-zinc-400">
                    {w.designation || "Worker"} · Rate: {formatINR(w.dailyRate)}/day
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-zinc-400">Net Payable</p>
                  <p className="font-bold text-sm">
                    <CurrencyText amount={w.netPayable} colored />
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#0B0B0D]/70 p-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Present:</span>
                  <span className="tabular-nums text-zinc-200">{w.presentDays}d</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">OT Hours:</span>
                  <span className="tabular-nums text-[#EAB308]">{w.otHours}h</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Wages:</span>
                  <span className="tabular-nums text-emerald-400">
                    {formatINR(w.wagesEarned)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Advance:</span>
                  <span className="tabular-nums text-rose-400">
                    {formatINR(w.advanceTaken)}
                  </span>
                </div>
              </div>
              {raw && (
                <div className="flex justify-end">
                  <RowActions
                    onEdit={() =>
                      onOpenModal({ entity: "labour_worker", initialData: raw })
                    }
                    onDelete={() =>
                      onDeleteWorker(
                        "labour_workers",
                        raw,
                        `Worker "${raw.name}" and all attendance`
                      )
                    }
                  />
                </div>
              )}
            </div>
          );
        })}
      >
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-xs text-zinc-400 uppercase">
            <tr>
              <th className="px-4 py-3">S.No</th>
              <th className="px-4 py-3">Worker Name</th>
              <th className="px-4 py-3">Designation</th>
              <th className="px-4 py-3 text-right">Daily Rate</th>
              <th className="px-4 py-3 text-right">Present Days</th>
              <th className="px-4 py-3 text-right">OT Hours</th>
              <th className="px-4 py-3 text-right">Wages Earned</th>
              <th className="px-4 py-3 text-right">Advance Taken</th>
              <th className="px-4 py-3 text-right">Net Payable</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {filteredWorkers.map((w) => {
              const raw = rawWorkerMap.get(w.workerId);
              return (
                <tr key={w.workerId} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-mono text-xs text-zinc-400">{w.sNo}</td>
                  <td className="px-4 py-3 font-semibold text-zinc-100 whitespace-nowrap">
                    {w.name}
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{w.designation || "—"}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-zinc-200">
                    {formatINR(w.dailyRate)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-zinc-200">
                    {w.presentDays}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#EAB308]">
                    {w.otHours}
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums text-emerald-400">
                    {formatINR(w.wagesEarned)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums text-rose-400">
                    {formatINR(w.advanceTaken)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold">
                    <CurrencyText amount={w.netPayable} colored />
                  </td>
                  <td className="px-4 py-3 text-right">
                    {raw && (
                      <RowActions
                        onEdit={() =>
                          onOpenModal({ entity: "labour_worker", initialData: raw })
                        }
                        onDelete={() =>
                          onDeleteWorker(
                            "labour_workers",
                            raw,
                            `Worker "${raw.name}" and all attendance`
                          )
                        }
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t-2 border-[#EAB308]/30 bg-[#0B0B0D]/80 font-bold text-zinc-100">
            <tr>
              <td colSpan={4} className="px-4 py-3">
                MONTH TOTAL
              </td>
              <td className="px-4 py-3 text-right tabular-nums">
                {labour.totals.presentDays}
              </td>
              <td className="px-4 py-3 text-right tabular-nums text-[#EAB308]">
                {labour.totals.otHours}
              </td>
              <td className="px-4 py-3 text-right tabular-nums text-emerald-400">
                {formatINR(labour.totals.wagesEarned)}
              </td>
              <td className="px-4 py-3 text-right tabular-nums text-rose-400">
                {formatINR(labour.totals.advanceTaken)}
              </td>
              <td className="px-4 py-3 text-right">
                <CurrencyText amount={labour.totals.netPayable} colored />
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </TableShell>

      {/* Interactive 31-Day Daily Grid (Touch-scrollable on mobile & desktop) */}
      {showDailyGrid && (
        <TableShell
          title={`Daily Hours & Advances Grid — ${formatMonthLabel(selectedMonth)}`}
          rightSlot={
            <span className="block text-[11px] sm:text-xs text-zinc-400">
              Swipe sideways · Tap any day cell to edit Hours & Advance ₹
            </span>
          }
        >
          <table className="w-full border-collapse text-center text-xs">
            <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/80 text-zinc-400">
              <tr>
                <th className="sticky left-0 z-10 bg-[#0F0F13] px-2.5 sm:px-3 py-2.5 text-left font-semibold text-zinc-200 min-w-28 sm:min-w-36">
                  Worker
                </th>
                {daysArr.map((d) => (
                  <th
                    key={d}
                    className="min-w-11 border-l border-white/[0.05] px-1.5 py-2"
                  >
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {filteredWorkers.map((w) => (
                <tr key={w.workerId} className="hover:bg-white/[0.02]">
                  <td className="sticky left-0 z-10 bg-[#141418] px-2.5 sm:px-3 py-2 text-left font-medium text-zinc-100 border-r border-white/[0.08]">
                    <div className="truncate max-w-28 sm:max-w-none">{w.name}</div>
                    <div className="text-[10px] text-zinc-500">
                      {w.designation} · ₹{w.dailyRate}
                    </div>
                  </td>
                  {daysArr.map((d) => {
                    const cell = w.dailyMap[d];
                    const hasHrs = cell.hours > 0;
                    const hasAdv = cell.advance > 0;
                    return (
                      <td
                        key={d}
                        onClick={() =>
                          onOpenModal({
                            entity: "labour_attendance",
                            initialData: {
                              worker_id: w.workerId,
                              work_date: cell.workDate,
                              hours_worked: String(cell.hours),
                              advance_taken: String(cell.advance),
                            },
                          })
                        }
                        title={`${w.name} on ${cell.workDate}: ${cell.hours}h, Advance ₹${cell.advance}`}
                        className="cursor-pointer border-l border-white/[0.05] px-1 py-2 transition active:bg-[#EAB308]/25 hover:bg-[#EAB308]/15 touch-manipulation"
                      >
                        <div
                          className={`text-[11px] font-semibold tabular-nums ${
                            cell.hours > 8
                              ? "text-[#EAB308]"
                              : hasHrs
                              ? "text-emerald-400"
                              : "text-zinc-600"
                          }`}
                        >
                          {hasHrs ? `${cell.hours}h` : "·"}
                        </div>
                        {hasAdv && (
                          <div className="mt-0.5 rounded bg-rose-500/20 px-1 text-[10px] font-medium tabular-nums text-rose-300">
                            ₹{cell.advance}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </TableShell>
      )}
    </div>
  );
}

// ============================================================================
// 2. LOANS VIEW
// ============================================================================
export function LoansView({
  analytics,
  search,
  onOpenModal,
  onDeleteRow,
}: {
  analytics: AnalyticsResult;
  search: string;
  onOpenModal: (req: EditModalRequest) => void;
  onDeleteRow: (table: "loans", row: LoanRow, label: string) => void;
}) {
  const ln = analytics.loans;
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ln.rows;
    return ln.rows.filter(
      (l) =>
        l.loan_id.toLowerCase().includes(q) ||
        l.lender.toLowerCase().includes(q) ||
        (l.loan_type || "").toLowerCase().includes(q) ||
        l.status.toLowerCase().includes(q)
    );
  }, [ln.rows, search]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <KpiCard
          label="Total Borrowed"
          value={formatINR(ln.totalLoansBorrowed)}
          subtext={`${ln.rows.length} total loans`}
          tone="gold"
        />
        <KpiCard
          label="Total Repaid"
          value={formatINR(ln.totalLoansRepaid)}
          subtext="From Loan Repayments"
          tone="emerald"
        />
        <KpiCard
          label="Outstanding Due"
          value={formatINR(ln.totalLoansOutstanding)}
          subtext="Remaining principal due"
          tone="rose"
        />
        <KpiCard
          label="Active vs. Closed"
          value={`${ln.activeCount} Active`}
          subtext={`${ln.closedCount} Closed · Next: ${ln.nextLoanId}`}
          tone="blue"
        />
      </div>

      <ChartCard
        title="Loan Principal Taken vs. Repaid vs. Outstanding"
        subtitle="Real-time liability progress across every lender"
      >
        <div className="h-56 sm:h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={filtered} margin={{ left: -8, right: 6 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis
                dataKey="lender"
                stroke="#A1A1AA"
                fontSize={10}
                minTickGap={10}
                tickFormatter={(v) => shortLabel(v, 10)}
              />
              <YAxis
                stroke="#A1A1AA"
                fontSize={10}
                width={52}
                tickFormatter={formatCompactINR}
              />
              <Tooltip content={<DarkChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="repaidTillDate" name="Repaid" stackId="a" fill="#10B981" />
              <Bar dataKey="outstandingBalance" name="Outstanding" stackId="a" fill="#F43F5E" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <TableShell
        title="Loans & Liabilities Register"
        count={filtered.length}
        mobileCards={filtered.map((l) => (
          <div key={l.id} className="p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-sm text-zinc-100">
                  <span className="mr-1.5 font-mono text-xs font-bold text-[#EAB308]">
                    {l.loan_id}
                  </span>
                  {l.lender}
                </p>
                <p className="text-xs text-zinc-400">
                  {l.loan_type || "Loan"} · {formatDateDisplay(l.date_taken)} ·{" "}
                  {l.interest_rate}%
                </p>
              </div>
              <StatusBadge status={l.status} />
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#0B0B0D]/70 p-2.5 text-xs">
              <div>
                <p className="text-[10px] text-zinc-500">Taken</p>
                <p className="font-semibold tabular-nums text-zinc-200">
                  {formatINR(l.amount_taken)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-zinc-500">Repaid</p>
                <p className="font-semibold tabular-nums text-emerald-400">
                  {formatINR(l.repaidTillDate)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-zinc-500">Balance</p>
                <p className="font-bold tabular-nums text-rose-400">
                  {formatINR(l.outstandingBalance)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${l.repaidPct}%` }}
                />
              </div>
              <span className="text-[11px] tabular-nums text-zinc-400">
                {l.repaidPct}%
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs text-zinc-500">{l.notes || ""}</span>
              <RowActions
                extra={
                  l.status === "Active" ? (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenModal({
                          entity: "loan_repayment",
                          initialData: {
                            date: new Date().toISOString().slice(0, 10),
                            loan_id: l.loan_id,
                            amount_paid: "",
                            paid_by: "Investor",
                            payment_mode: "UPI",
                            notes: "",
                          },
                        })
                      }
                      className="min-h-9 rounded-lg border border-[#EAB308]/40 bg-[#EAB308]/12 px-2.5 py-1 text-xs font-semibold text-[#FACC15] hover:bg-[#EAB308]/25 whitespace-nowrap touch-manipulation"
                    >
                      Log Repayment
                    </button>
                  ) : null
                }
                onEdit={() => onOpenModal({ entity: "loan", initialData: l })}
                onDelete={() =>
                  onDeleteRow(
                    "loans",
                    l,
                    `Loan ${l.loan_id} (${l.lender}) and its repayments`
                  )
                }
              />
            </div>
          </div>
        ))}
      >
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-xs text-zinc-400 uppercase">
            <tr>
              <th className="px-4 py-3">Loan ID</th>
              <th className="px-4 py-3">Lender / Source</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3 text-right">Amount Taken</th>
              <th className="px-4 py-3">Date Taken</th>
              <th className="px-4 py-3 text-right">Interest %</th>
              <th className="px-4 py-3 text-right">Repaid</th>
              <th className="px-4 py-3 text-right">Outstanding</th>
              <th className="px-4 py-3">Progress</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {filtered.map((l) => (
              <tr key={l.id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3 font-mono text-xs font-bold text-[#EAB308]">
                  {l.loan_id}
                </td>
                <td className="px-4 py-3 font-semibold text-zinc-100 whitespace-nowrap">
                  <div>{l.lender}</div>
                  {l.notes && <div className="text-[11px] text-zinc-500">{l.notes}</div>}
                </td>
                <td className="px-4 py-3 text-zinc-300">{l.loan_type || "—"}</td>
                <td className="px-4 py-3 text-right tabular-nums text-zinc-200">
                  {formatINR(l.amount_taken)}
                </td>
                <td className="px-4 py-3 text-zinc-400 whitespace-nowrap">
                  {formatDateDisplay(l.date_taken)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-zinc-300">
                  {l.interest_rate}%
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-emerald-400">
                  {formatINR(l.repaidTillDate)}
                </td>
                <td className="px-4 py-3 text-right font-bold tabular-nums text-rose-400">
                  {formatINR(l.outstandingBalance)}
                </td>
                <td className="px-4 py-3 min-w-28">
                  <div className="flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${l.repaidPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] tabular-nums text-zinc-400">
                      {l.repaidPct}%
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={l.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <RowActions
                    extra={
                      l.status === "Active" ? (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenModal({
                              entity: "loan_repayment",
                              initialData: {
                                date: new Date().toISOString().slice(0, 10),
                                loan_id: l.loan_id,
                                amount_paid: "",
                                paid_by: "Investor",
                                payment_mode: "UPI",
                                notes: "",
                              },
                            })
                          }
                          className="rounded-lg border border-[#EAB308]/40 bg-[#EAB308]/12 px-2 py-1 text-[11px] font-semibold text-[#FACC15] hover:bg-[#EAB308]/25 whitespace-nowrap"
                        >
                          Log Repayment
                        </button>
                      ) : null
                    }
                    onEdit={() => onOpenModal({ entity: "loan", initialData: l })}
                    onDelete={() =>
                      onDeleteRow(
                        "loans",
                        l,
                        `Loan ${l.loan_id} (${l.lender}) and its repayments`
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
// 3. LOAN REPAYMENTS VIEW
// ============================================================================
export function LoanRepaymentsView({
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
  onDeleteRow: (table: "loan_repayments", row: LoanRepaymentRow, label: string) => void;
}) {
  const lenderByLoanId = useMemo(
    () => new Map(state.loans.map((l) => [l.loan_id, l.lender])),
    [state.loans]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.loan_repayments]
      .filter((r) => {
        if (!q) return true;
        const lender = lenderByLoanId.get(r.loan_id) || "";
        return (
          r.loan_id.toLowerCase().includes(q) ||
          lender.toLowerCase().includes(q) ||
          (r.paid_by || "").toLowerCase().includes(q) ||
          (r.notes || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.loan_repayments, search, lenderByLoanId]);

  const chartData = useMemo(
    () =>
      [...state.loan_repayments]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((r) => ({
          label: `${formatDateDisplay(r.date)} (${r.loan_id})`,
          amount: r.amount_paid,
        })),
    [state.loan_repayments]
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <KpiCard
          label="Total Repaid"
          value={formatINR(analytics.loans.totalLoansRepaid)}
          subtext="Across all loans"
          tone="emerald"
        />
        <KpiCard
          label="Repayment Count"
          value={String(state.loan_repayments.length)}
          subtext="Logged installments"
          tone="gold"
        />
        <KpiCard
          label="Paid by Investor"
          value={formatINR(analytics.loans.loanRepaymentsByInvestor)}
          subtext="Direct loan repayments"
          tone="gold"
        />
        <KpiCard
          label="Paid by Manager"
          value={formatINR(analytics.loans.loanRepaymentsByManager)}
          subtext="Manager loan repayments"
          tone="blue"
        />
      </div>

      <ChartCard title="Loan Repayment Timeline" subtitle="Chronological principal repayments">
        <div className="h-56 sm:h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ left: -8, right: 6 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis
                dataKey="label"
                stroke="#A1A1AA"
                fontSize={10}
                minTickGap={16}
                tickFormatter={(v) => shortLabel(v, 12)}
              />
              <YAxis
                stroke="#A1A1AA"
                fontSize={10}
                width={52}
                tickFormatter={formatCompactINR}
              />
              <Tooltip content={<DarkChartTooltip />} />
              <Bar dataKey="amount" name="Amount Paid" fill="#10B981" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <TableShell
        title="Loan Repayments Log"
        count={filtered.length}
        mobileCards={filtered.map((r) => (
          <div key={r.id} className="p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-sm text-zinc-100">
                  <span className="mr-1.5 font-mono text-xs font-bold text-[#EAB308]">
                    {r.loan_id}
                  </span>
                  {lenderByLoanId.get(r.loan_id) || "Loan"}
                </p>
                <p className="text-xs text-zinc-400">
                  {formatDateDisplay(r.date)} · {r.payment_mode || "UPI"}
                </p>
              </div>
              <span className="font-bold tabular-nums text-sm text-emerald-400">
                {formatINR(r.amount_paid)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <PartnerBadge partner={r.paid_by} />
                {r.notes && (
                  <span className="truncate text-xs text-zinc-400">{r.notes}</span>
                )}
              </div>
              <RowActions
                onEdit={() =>
                  onOpenModal({ entity: "loan_repayment", initialData: r })
                }
                onDelete={() =>
                  onDeleteRow(
                    "loan_repayments",
                    r,
                    `Repayment ${formatINR(r.amount_paid)} on ${r.loan_id}`
                  )
                }
              />
            </div>
          </div>
        ))}
      >
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-xs text-zinc-400 uppercase">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Loan ID</th>
              <th className="px-4 py-3">Lender</th>
              <th className="px-4 py-3 text-right">Amount Paid</th>
              <th className="px-4 py-3">Paid By</th>
              <th className="px-4 py-3">Payment Mode</th>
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
                <td className="px-4 py-3 font-mono text-xs font-bold text-[#EAB308]">
                  {r.loan_id}
                </td>
                <td className="px-4 py-3 font-medium text-zinc-100">
                  {lenderByLoanId.get(r.loan_id) || "—"}
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-400">
                  {formatINR(r.amount_paid)}
                </td>
                <td className="px-4 py-3">
                  <PartnerBadge partner={r.paid_by} />
                </td>
                <td className="px-4 py-3 text-zinc-300">{r.payment_mode || "—"}</td>
                <td className="px-4 py-3 text-zinc-400">{r.notes || "—"}</td>
                <td className="px-4 py-3 text-right">
                  <RowActions
                    onEdit={() =>
                      onOpenModal({ entity: "loan_repayment", initialData: r })
                    }
                    onDelete={() =>
                      onDeleteRow(
                        "loan_repayments",
                        r,
                        `Repayment ${formatINR(r.amount_paid)} on ${r.loan_id}`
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
// 4. PARTNER LEDGER VIEW
// ============================================================================
export function PartnerLedgerView({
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
  onDeleteRow: (table: "partner_ledger", row: PartnerLedgerRow, label: string) => void;
}) {
  const pl = analytics.partnerLedger;
  const totalCapital = pl.summaries.reduce((a, s) => a + s.capitalIntroduced, 0);
  const totalDrawings = pl.summaries.reduce((a, s) => a + s.drawings, 0);
  const totalNet = pl.summaries.reduce((a, s) => a + s.netPosition, 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return state.partner_ledger;
    return state.partner_ledger.filter(
      (p) =>
        p.partner.toLowerCase().includes(q) ||
        p.transaction_type.toLowerCase().includes(q) ||
        (p.notes || "").toLowerCase().includes(q)
    );
  }, [state.partner_ledger, search]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <KpiCard
          label="Capital Introduced"
          value={formatINR(totalCapital)}
          subtext="Combined partner capital"
          tone="emerald"
        />
        <KpiCard
          label="Partner Drawings"
          value={formatINR(totalDrawings)}
          subtext="Withdrawals taken out"
          tone="rose"
        />
        <KpiCard
          label="Total Business Profit"
          value={formatINR(pl.totalBusinessProfit)}
          subtext="Contract minus All Expenses"
          tone={pl.totalBusinessProfit >= 0 ? "emerald" : "rose"}
        />
        <KpiCard
          label="Combined Net Position"
          value={formatINR(totalNet)}
          subtext="Capital − Drawings + Profit"
          tone={totalNet >= 0 ? "gold" : "rose"}
        />
      </div>

      {/* Top 50-50 Summary Table + Chart */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <TableShell
            title="50-50 Partner Equity & Profit Split"
            mobileCards={pl.summaries.map((s) => (
              <div key={s.partner} className="p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <PartnerBadge partner={s.partner} />
                  <span className="text-xs text-zinc-400">
                    Net: <CurrencyText amount={s.netPosition} colored />
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#0B0B0D]/70 p-2.5 text-xs">
                  <div>
                    <p className="text-[10px] text-zinc-500">Capital</p>
                    <p className="tabular-nums text-emerald-400">
                      {formatINR(s.capitalIntroduced)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-zinc-500">Drawings</p>
                    <p className="tabular-nums text-rose-400">{formatINR(s.drawings)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-zinc-500">50% Profit</p>
                    <CurrencyText amount={s.profitShare50} colored />
                  </div>
                </div>
              </div>
            ))}
          >
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-xs text-zinc-400 uppercase">
                <tr>
                  <th className="px-4 py-3">Partner</th>
                  <th className="px-4 py-3 text-right">Capital Introduced</th>
                  <th className="px-4 py-3 text-right">Drawings</th>
                  <th className="px-4 py-3 text-right">Profit Share (50%)</th>
                  <th className="px-4 py-3 text-right">Net Position</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {pl.summaries.map((s) => (
                  <tr key={s.partner}>
                    <td className="px-4 py-3 font-semibold">
                      <PartnerBadge partner={s.partner} />
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-emerald-400">
                      {formatINR(s.capitalIntroduced)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-rose-400">
                      {formatINR(s.drawings)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <CurrencyText amount={s.profitShare50} colored />
                    </td>
                    <td className="px-4 py-3 text-right font-bold">
                      <CurrencyText amount={s.netPosition} colored />
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-white/15 bg-[#0B0B0D]/80 font-bold text-zinc-100">
                <tr>
                  <td className="px-4 py-3">TOTAL</td>
                  <td className="px-4 py-3 text-right tabular-nums text-emerald-400">
                    {formatINR(totalCapital)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-rose-400">
                    {formatINR(totalDrawings)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <CurrencyText amount={pl.totalBusinessProfit} colored />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <CurrencyText amount={totalNet} colored />
                  </td>
                </tr>
              </tfoot>
            </table>
          </TableShell>
        </div>

        <div className="min-w-0 lg:col-span-5">
          <ChartCard title="Partner Position Breakdown" subtitle="Capital vs. 50% Profit Share">
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pl.summaries} margin={{ left: -8, right: 6 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="partner" stroke="#A1A1AA" fontSize={11} />
                  <YAxis
                    stroke="#A1A1AA"
                    fontSize={10}
                    width={52}
                    tickFormatter={formatCompactINR}
                  />
                  <Tooltip content={<DarkChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="capitalIntroduced" name="Capital" fill="#10B981" />
                  <Bar dataKey="drawings" name="Drawings" fill="#F43F5E" />
                  <Bar dataKey="netPosition" name="Net Position" fill="#EAB308" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      </div>

      {/* Transaction Log */}
      <TableShell
        title="Partner Capital & Drawings Transaction Log"
        count={filtered.length}
        mobileCards={filtered.map((p) => (
          <div key={p.id} className="p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <PartnerBadge partner={p.partner} />
                  <span className="font-semibold text-xs text-zinc-200">
                    {p.transaction_type}
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  {formatDateDisplay(p.date)} · {p.payment_mode || "Cash"}
                </p>
              </div>
              <span className="font-bold tabular-nums text-sm text-[#EAB308]">
                {formatINR(p.amount)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs text-zinc-400">{p.notes || "—"}</span>
              <RowActions
                onEdit={() =>
                  onOpenModal({ entity: "partner_ledger", initialData: p })
                }
                onDelete={() =>
                  onDeleteRow(
                    "partner_ledger",
                    p,
                    `${p.partner} ${p.transaction_type} (${formatINR(p.amount)})`
                  )
                }
              />
            </div>
          </div>
        ))}
      >
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-xs text-zinc-400 uppercase">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Partner</th>
              <th className="px-4 py-3">Transaction Type</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3">Payment Mode</th>
              <th className="px-4 py-3">Notes</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3 text-zinc-300 whitespace-nowrap">
                  {formatDateDisplay(p.date)}
                </td>
                <td className="px-4 py-3">
                  <PartnerBadge partner={p.partner} />
                </td>
                <td className="px-4 py-3 font-medium text-zinc-100">{p.transaction_type}</td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#EAB308]">
                  {formatINR(p.amount)}
                </td>
                <td className="px-4 py-3 text-zinc-300">{p.payment_mode || "—"}</td>
                <td className="px-4 py-3 text-zinc-400">{p.notes || "—"}</td>
                <td className="px-4 py-3 text-right">
                  <RowActions
                    onEdit={() =>
                      onOpenModal({ entity: "partner_ledger", initialData: p })
                    }
                    onDelete={() =>
                      onDeleteRow(
                        "partner_ledger",
                        p,
                        `${p.partner} ${p.transaction_type} (${formatINR(p.amount)})`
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
// 5. OTHER RECEIVED AMOUNT & PARTY BALANCES VIEW
// ============================================================================
export function OtherReceivedView({
  state,
  search,
  onOpenModal,
  onDeleteOther,
  onDeleteParty,
}: {
  state: NcsDatabaseState;
  search: string;
  onOpenModal: (req: EditModalRequest) => void;
  onDeleteOther: (table: "other_received", row: OtherReceivedRow, label: string) => void;
  onDeleteParty: (table: "party_balances", row: PartyBalanceRow, label: string) => void;
}) {
  const q = search.trim().toLowerCase();
  const filteredOther = state.other_received.filter(
    (o) => !q || o.source.toLowerCase().includes(q)
  );
  const filteredParty = state.party_balances.filter(
    (p) => !q || p.name.toLowerCase().includes(q) || (p.notes || "").toLowerCase().includes(q)
  );

  const sumOther = state.other_received.reduce((a, o) => a + o.amount, 0);
  const sumParty = state.party_balances.reduce((a, p) => a + p.amount, 0);

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <KpiCard
          label="Other Received"
          value={formatINR(sumOther)}
          subtext={`${state.other_received.length} non-client inflows`}
          tone="emerald"
        />
        <KpiCard
          label="Party Net Balances"
          value={formatINR(sumParty)}
          subtext={`Across ${state.party_balances.length} records`}
          tone="gold"
        />
        <KpiCard
          label="Positive Balances"
          value={formatINR(
            state.party_balances.filter((p) => p.amount > 0).reduce((a, p) => a + p.amount, 0)
          )}
          subtext="Receivables & worker balances"
          tone="emerald"
        />
        <KpiCard
          label="Negative Adjustments"
          value={formatINR(
            state.party_balances.filter((p) => p.amount < 0).reduce((a, p) => a + p.amount, 0)
          )}
          subtext="Over-advances / deductions"
          tone="rose"
        />
      </div>

      <ChartCard title="Party & Worker Balances Overview" subtitle="Side-by-side comparison">
        <div className="h-52 sm:h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={filteredParty} margin={{ left: -8, right: 6 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis
                dataKey="name"
                stroke="#A1A1AA"
                fontSize={10}
                minTickGap={10}
                tickFormatter={(v) => shortLabel(v, 10)}
              />
              <YAxis
                stroke="#A1A1AA"
                fontSize={10}
                width={52}
                tickFormatter={formatCompactINR}
              />
              <Tooltip content={<DarkChartTooltip />} />
              <Bar dataKey="amount" name="Balance Amount" fill="#EAB308" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
        {/* Table 1: Other Received */}
        <TableShell
          title="Other Received Amounts"
          count={filteredOther.length}
          rightSlot={
            <button
              type="button"
              onClick={() => onOpenModal({ entity: "other_received" })}
              className="inline-flex min-h-9 w-full sm:w-auto items-center justify-center gap-1 rounded-xl bg-[#EAB308] px-3 py-1.5 text-xs font-semibold text-black hover:bg-[#FACC15] touch-manipulation"
            >
              <Plus className="h-3.5 w-3.5" /> Add Other Received
            </button>
          }
          mobileCards={filteredOther.map((o) => (
            <div key={o.id} className="flex items-center justify-between gap-2 p-3.5">
              <div>
                <p className="font-semibold text-sm text-zinc-100">{o.source}</p>
                <p className="text-xs text-zinc-400">{formatDateDisplay(o.date)}</p>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-bold tabular-nums text-sm text-emerald-400">
                  {formatINR(o.amount)}
                </span>
                <RowActions
                  onEdit={() =>
                    onOpenModal({ entity: "other_received", initialData: o })
                  }
                  onDelete={() =>
                    onDeleteOther(
                      "other_received",
                      o,
                      `Other Received from ${o.source} (${formatINR(o.amount)})`
                    )
                  }
                />
              </div>
            </div>
          ))}
        >
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-xs text-zinc-400 uppercase">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredOther.map((o) => (
                <tr key={o.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 text-zinc-300">{formatDateDisplay(o.date)}</td>
                  <td className="px-4 py-3 font-medium text-zinc-100">{o.source}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-400">
                    {formatINR(o.amount)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActions
                      onEdit={() =>
                        onOpenModal({ entity: "other_received", initialData: o })
                      }
                      onDelete={() =>
                        onDeleteOther(
                          "other_received",
                          o,
                          `Other Received from ${o.source} (${formatINR(o.amount)})`
                        )
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableShell>

        {/* Table 2: Party / Worker Balances */}
        <TableShell
          title="Party / Worker Balances"
          count={filteredParty.length}
          rightSlot={
            <button
              type="button"
              onClick={() => onOpenModal({ entity: "party_balance" })}
              className="inline-flex min-h-9 w-full sm:w-auto items-center justify-center gap-1 rounded-xl border border-[#EAB308]/40 bg-[#EAB308]/15 px-3 py-1.5 text-xs font-semibold text-[#FACC15] hover:bg-[#EAB308]/25 touch-manipulation"
            >
              <Plus className="h-3.5 w-3.5" /> Add Party Balance
            </button>
          }
          mobileCards={filteredParty.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-2 p-3.5">
              <div className="min-w-0">
                <p className="font-semibold text-sm text-zinc-100">{p.name}</p>
                {p.notes && <p className="truncate text-xs text-zinc-400">{p.notes}</p>}
              </div>
              <div className="flex shrink-0 items-center gap-2.5">
                <CurrencyText amount={p.amount} colored />
                <RowActions
                  onEdit={() =>
                    onOpenModal({ entity: "party_balance", initialData: p })
                  }
                  onDelete={() =>
                    onDeleteParty(
                      "party_balances",
                      p,
                      `Party balance "${p.name}" (${formatINR(p.amount)})`
                    )
                  }
                />
              </div>
            </div>
          ))}
        >
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-white/[0.08] bg-[#0B0B0D]/60 text-xs text-zinc-400 uppercase">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Notes</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredParty.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-medium text-zinc-100">{p.name}</td>
                  <td className="px-4 py-3 text-right font-semibold">
                    <CurrencyText amount={p.amount} colored />
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-400">{p.notes || "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <RowActions
                      onEdit={() =>
                        onOpenModal({ entity: "party_balance", initialData: p })
                      }
                      onDelete={() =>
                        onDeleteParty(
                          "party_balances",
                          p,
                          `Party balance "${p.name}" (${formatINR(p.amount)})`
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
    </div>
  );
}
