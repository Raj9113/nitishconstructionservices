"use client";

import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BookOpen,
  Check,
  Database,
  FileSpreadsheet,
  Info,
  Layers,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import type {
  ConnectionMode,
  EditModalRequest,
  NcsDatabaseState,
  SettingsListType,
  SettingsOptionRow,
} from "@/lib/ncs/types";
import { ChartCard, DarkChartTooltip, KpiCard, RowActions } from "../ui";

const LIST_GROUPS: Array<{ type: SettingsListType; title: string; desc: string }> = [
  {
    type: "expense_category",
    title: "Expense Categories",
    desc: "Categories on Expenses & Sheet2 (with Running vs. Asset toggle)",
  },
  {
    type: "payment_mode",
    title: "Payment Modes",
    desc: "Cash, UPI, Bank Transfer, Cheque, etc.",
  },
  {
    type: "partner",
    title: "Partners",
    desc: "Investor, Manager, or additional partners",
  },
  {
    type: "site_status",
    title: "Site Statuses",
    desc: "Project lifecycle stages",
  },
  {
    type: "loan_type",
    title: "Loan Types",
    desc: "Bank Loan, Private Loan, Supplier Credit, etc.",
  },
  {
    type: "ledger_txn_type",
    title: "Partner Ledger Txn Types",
    desc: "Capital Introduced, Drawing, Other",
  },
];

// ============================================================================
// 1. SETTINGS VIEW
// ============================================================================
export function SettingsView({
  state,
  search,
  connectionMode,
  seeding,
  onSeedFromExcel,
  onOpenModal,
  onToggleDeduct,
  onDeleteOption,
}: {
  state: NcsDatabaseState;
  search: string;
  connectionMode: ConnectionMode;
  seeding: boolean;
  onSeedFromExcel: () => Promise<void>;
  onOpenModal: (req: EditModalRequest) => void;
  onToggleDeduct: (category: string, nextVal: boolean) => Promise<void>;
  onDeleteOption: (table: "settings_options", row: SettingsOptionRow, label: string) => void;
}) {
  const q = search.trim().toLowerCase();

  const countsChart = useMemo(
    () =>
      LIST_GROUPS.map((g) => ({
        list: g.title.replace(" Categories", "").replace(" Types", ""),
        count: state.settings_options.filter((o) => o.list_type === g.type).length,
      })),
    [state.settings_options]
  );

  const catCount = state.settings_options.filter(
    (o) => o.list_type === "expense_category"
  ).length;
  const runningCatCount = state.settings_options.filter(
    (o) => o.list_type === "expense_category" && o.deduct_from_profit
  ).length;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <KpiCard
          label="Dropdown Options"
          value={String(state.settings_options.length)}
          subtext="Across 6 live lists in Supabase"
          tone="gold"
        />
        <KpiCard
          label="Expense Categories"
          value={String(catCount)}
          subtext={`${runningCatCount} Running · ${catCount - runningCatCount} Asset`}
          tone="emerald"
        />
        <KpiCard
          label="App Config Keys"
          value={String(Object.keys(state.app_config).length)}
          subtext={`Start: ${state.app_config.cash_flow_start_month}`}
          tone="blue"
        />
        <KpiCard
          label="Supabase Status"
          value={connectionMode === "connected" ? "Connected" : "Setup Needed"}
          subtext={
            connectionMode === "connected"
              ? "All dropdown edits sync live"
              : "Run supabase/schema.sql first"
          }
          tone={connectionMode === "connected" ? "emerald" : "rose"}
        />
      </div>

      {/* Chart + Seed Utility Card */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <ChartCard
            title="Configured Options per Dropdown List"
            subtitle="Every option added below immediately populates pop-up form dropdowns"
          >
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={countsChart} margin={{ left: -12, right: 6 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="list" stroke="#A1A1AA" fontSize={10} minTickGap={8} />
                  <YAxis stroke="#A1A1AA" fontSize={10} width={36} allowDecimals={false} />
                  <Tooltip content={<DarkChartTooltip isCurrency={false} />} />
                  <Bar dataKey="count" name="Options" fill="#EAB308" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>

        <div className="min-w-0 lg:col-span-5">
          <div className="flex h-full flex-col justify-between rounded-2xl border border-[#EAB308]/30 bg-[#141418] p-4 sm:p-5">
            <div>
              <div className="flex items-center gap-2 text-[#EAB308]">
                <Database className="h-5 w-5 shrink-0" />
                <h3 className="font-display text-base font-bold">
                  Excel → Supabase Sync Utility
                </h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                Reset & re-seed all 14 Supabase tables from the parsed{" "}
                <code className="text-zinc-200">NCS Account.xlsx</code> snapshot, or run{" "}
                <code className="text-[#EAB308]">npx tsx scripts/seed-from-excel.ts</code>{" "}
                anytime from your terminal.
              </p>
            </div>
            <button
              type="button"
              disabled={seeding || connectionMode !== "connected"}
              onClick={onSeedFromExcel}
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#EAB308] px-4 py-2.5 text-xs font-bold text-black transition hover:bg-[#FACC15] disabled:opacity-50 touch-manipulation"
            >
              <RefreshCw className={`h-4 w-4 ${seeding ? "animate-spin" : ""}`} />
              {seeding
                ? "Seeding Supabase..."
                : "Re-Seed Supabase from NCS Account.xlsx"}
            </button>
          </div>
        </div>
      </div>

      {/* 6 Dropdown Lists Grid */}
      <div className="grid gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
        {LIST_GROUPS.map((group) => {
          const items = state.settings_options.filter(
            (o) =>
              o.list_type === group.type &&
              (!q || o.value.toLowerCase().includes(q))
          );

          return (
            <div
              key={group.type}
              className="min-w-0 flex flex-col rounded-2xl border border-white/[0.08] bg-[#141418]"
            >
              <div className="flex items-start justify-between gap-2 border-b border-white/[0.08] p-3.5 sm:p-4">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-zinc-100">{group.title}</h3>
                  <p className="mt-0.5 text-xs text-zinc-400">{group.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenModal({
                      entity: "setting_option",
                      initialData: {
                        list_type: group.type,
                        value: "",
                        deduct_from_profit: true,
                      },
                    })
                  }
                  className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-lg bg-[#EAB308]/15 px-3 py-1.5 text-xs font-semibold text-[#FACC15] hover:bg-[#EAB308]/25 touch-manipulation"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>

              <div className="divide-y divide-white/[0.06] p-2">
                {items.map((opt) => (
                  <div
                    key={opt.id}
                    className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 hover:bg-white/[0.02]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-zinc-200 sm:text-sm">
                        {opt.value}
                      </p>
                      {group.type === "expense_category" && (
                        <button
                          type="button"
                          onClick={() =>
                            onToggleDeduct(opt.value, !opt.deduct_from_profit)
                          }
                          className={`mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold touch-manipulation ${
                            opt.deduct_from_profit
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-rose-500/15 text-rose-300"
                          }`}
                        >
                          {opt.deduct_from_profit ? (
                            <>
                              <Check className="h-2.5 w-2.5" /> Deducts from Profit
                            </>
                          ) : (
                            "Asset / Non-Operating"
                          )}
                        </button>
                      )}
                    </div>
                    <RowActions
                      onEdit={() =>
                        onOpenModal({ entity: "setting_option", initialData: opt })
                      }
                      onDelete={() =>
                        onDeleteOption(
                          "settings_options",
                          opt,
                          `Option "${opt.value}"`
                        )
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 2. READ ME VIEW
// ============================================================================
export function ReadMeView({ state }: { state: NcsDatabaseState }) {
  const totalRows =
    state.sites.length +
    state.receipts.length +
    state.expenses.length +
    state.loans.length +
    state.loan_repayments.length +
    state.partner_ledger.length +
    state.fund_transfers.length +
    state.rambol_expenses.length +
    state.labour_workers.length +
    state.labour_attendance.length +
    state.other_received.length +
    state.party_balances.length;

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <KpiCard
          label="Sheets Migrated"
          value="15 Sheets"
          subtext="100% Excel parity + zero #REF! errors"
          tone="gold"
          icon={<Layers className="h-4 w-4" />}
        />
        <KpiCard
          label="Supabase Tables"
          value="14 Tables"
          subtext="PostgreSQL with strict admin RLS"
          tone="emerald"
          icon={<Database className="h-4 w-4" />}
        />
        <KpiCard
          label="Live Records"
          value={totalRows.toLocaleString("en-IN")}
          subtext="Across sites, ledgers & attendance"
          tone="blue"
          icon={<FileSpreadsheet className="h-4 w-4" />}
        />
        <KpiCard
          label="Profit Split Basis"
          value="50% / 50%"
          subtext="Contract Basis & Operating Basis"
          tone="gold"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
      </div>

      {/* Why Cash Feels Stuck vs Profitable */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-[#EAB308]/25 bg-[#141418] p-4 sm:p-6">
          <div className="flex items-start gap-2.5 text-[#EAB308]">
            <Info className="mt-0.5 h-5 w-5 shrink-0" />
            <h3 className="font-display text-base sm:text-lg font-bold">
              Cash Profit vs. Business Profit — Why Cash Can Feel &ldquo;Stuck&rdquo;
            </h3>
          </div>
          <p className="mt-3 text-xs sm:text-sm leading-relaxed text-zinc-300">
            Profit and cash are not the same thing in a shuttering & construction business:
          </p>
          <ul className="mt-3 space-y-2.5 text-xs sm:text-sm text-zinc-300">
            <li className="rounded-xl border border-white/[0.06] bg-[#0B0B0D] p-3">
              <strong className="text-emerald-400">1. Business Profit (Contract Basis):</strong>{" "}
              <code className="text-xs text-zinc-400">Agreed Contract Value − Total Expenses</code>.
              Can be positive while cash is tight if clients haven&apos;t paid their full balance
              yet, or negative early on while buying reusable shuttering plates, pipes, and jacks.
            </li>
            <li className="rounded-xl border border-white/[0.06] bg-[#0B0B0D] p-3">
              <strong className="text-[#EAB308]">2. Cash Position (Cash Basis):</strong>{" "}
              <code className="text-xs text-zinc-400">Actual Client Receipts − Expenses Paid</code>.
              The gap between Contract Value and Client Receipts is shown as{" "}
              <strong>Total Receivable</strong> on the Dashboard & Site P&amp;L.
            </li>
            <li className="rounded-xl border border-white/[0.06] bg-[#0B0B0D] p-3">
              <strong className="text-sky-400">
                3. Operating Profit (Partner Expense Tracker / Sheet2):
              </strong>{" "}
              Excludes long-term capital assets (<em>Shuttering Material - Purchase</em> &{" "}
              <em>Equipment Purchase</em>) when calculating the Manager&apos;s operating profit
              share.
            </li>
          </ul>
        </div>

        {/* Recommended Workflow */}
        <div className="min-w-0 rounded-2xl border border-white/[0.08] bg-[#141418] p-4 sm:p-6">
          <div className="flex items-center gap-2.5 text-[#EAB308]">
            <BookOpen className="h-5 w-5 shrink-0" />
            <h3 className="font-display text-base sm:text-lg font-bold">
              Recommended Daily Workflow
            </h3>
          </div>
          <ol className="mt-3 space-y-2 text-xs sm:text-sm text-zinc-300">
            {[
              ["1. Settings", "Review or add Expense Categories, Payment Modes, and Loan Types."],
              ["2. Sites", "Register every new site first — Site Name links Receipts, Expenses & Site P&L."],
              ["3. Receipts", "Log every client payment as soon as it is received (Cash or UPI)."],
              ["4. Expenses", "Log every rupee spent — tag to a site, or leave blank for Shared/General stock."],
              ["5. Labour Wages", "Tap any day in the monthly grid or use 'Add' to log hours & advances."],
              ["6. Loans & Repayments", "Track borrowed funds and log EMI/principal repayments with one tap."],
              ["7. Partner Ledgers", "Track Capital Introduced, Drawings, and Investor ↔ Manager cash transfers."],
              ["8. Export Backup", "Tap the Export button in the top bar anytime for an offline 14-sheet Excel backup."],
            ].map(([step, desc]) => (
              <li
                key={step}
                className="flex flex-col sm:flex-row sm:gap-3 rounded-xl bg-[#0B0B0D]/70 px-3.5 py-2.5"
              >
                <span className="shrink-0 font-semibold text-[#EAB308]">{step}:</span>
                <span className="text-zinc-400">{desc}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Supabase Setup & CLI Migration Guide */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#141418] p-4 sm:p-6">
        <h3 className="font-display text-base font-bold text-zinc-100">
          Supabase Database Setup & CLI Seeding Guide
        </h3>
        <div className="mt-3 grid gap-3 sm:gap-4 md:grid-cols-3 text-xs text-zinc-300">
          <div className="rounded-xl border border-white/[0.07] bg-[#0B0B0D] p-4">
            <p className="font-bold text-[#EAB308]">Step 1 · Apply SQL Schema & RLS</p>
            <p className="mt-1.5 text-zinc-400">
              Open Supabase Dashboard → <strong>SQL Editor</strong> and run{" "}
              <code className="text-zinc-200">supabase/schema.sql</code> followed by{" "}
              <code className="text-zinc-200">supabase/lockdown_rls.sql</code>.
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-[#0B0B0D] p-4">
            <p className="font-bold text-[#EAB308]">Step 2 · Environment Keys</p>
            <p className="mt-1.5 text-zinc-400">
              Ensure Vercel & <code className="text-zinc-200">.env.local</code> contain{" "}
              <code>NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and <code>ADMIN_EMAILS</code>.
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-[#0B0B0D] p-4">
            <p className="font-bold text-[#EAB308]">Step 3 · Seed Excel Data</p>
            <p className="mt-1.5 text-zinc-400">
              Click <strong>Re-Seed Supabase</strong> in the Settings tab (or run{" "}
              <code className="text-emerald-400">npx tsx scripts/seed-from-excel.ts</code>{" "}
              with <code>SUPABASE_SERVICE_ROLE_KEY</code>) to import{" "}
              <code>NCS Account.xlsx</code>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
