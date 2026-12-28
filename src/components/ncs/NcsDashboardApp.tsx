"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  HandCoins,
  HardHat,
  Landmark,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  PieChart as PieChartIcon,
  Plus,
  Receipt,
  RefreshCw,
  ScrollText,
  Search,
  Settings,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { computeAnalytics } from "@/lib/ncs/calculations";
import { exportNcsWorkbook } from "@/lib/ncs/export-excel";
import {
  createEmptyNcsState,
  fetchAllNcsData,
  type NcsTableName,
  removeRecord,
  saveAppConfig,
  saveRecord,
  seedDatabaseFromExcelSnapshot,
  upsertAttendanceRecord,
  upsertCategoryDeductFlag,
} from "@/lib/ncs/repository";
import { getSupabase } from "@/lib/supabase";
import type {
  ConnectionMode,
  EditModalRequest,
  ModalEntityType,
  NcsDatabaseState,
  SheetKey,
} from "@/lib/ncs/types";
import { ConfirmDeleteModal, EntryModal } from "./EntryModal";
import {
  CashFlowView,
  DashboardView,
  PartnerTrackerView,
  SitePnlView,
} from "./views/OverviewViews";
import {
  ExpensesView,
  RambolView,
  ReceiptsView,
  SitesView,
} from "./views/OperationsViews";
import {
  LabourWagesView,
  LoanRepaymentsView,
  LoansView,
  OtherReceivedView,
  PartnerLedgerView,
} from "./views/LabourAndFinanceViews";
import { ReadMeView, SettingsView } from "./views/ConfigViews";

interface SheetMeta {
  key: SheetKey;
  label: string;
  summary: string;
  defaultEntity: ModalEntityType;
  icon: React.ComponentType<{ className?: string }>;
  getBadgeCount?: (state: NcsDatabaseState, analytics: ReturnType<typeof computeAnalytics>) => number | null;
}

const SIDEBAR_GROUPS: Array<{ group: string; items: SheetMeta[] }> = [
  {
    group: "Overview",
    items: [
      {
        key: "dashboard",
        label: "Dashboard",
        summary:
          "Executive overview of Cash Position, Contract Profitability, Receivables & Partner Shares.",
        defaultEntity: "expense",
        icon: LayoutDashboard,
      },
      {
        key: "cash_flow",
        label: "Cash Flow",
        summary:
          "Monthly opening balance, receipts, expenses, loan movements & closing cash balance.",
        defaultEntity: "receipt",
        icon: TrendingUp,
        getBadgeCount: (_, a) => a.cashFlow.rows.filter((r) => r.hasActivity).length,
      },
      {
        key: "site_pnl",
        label: "Site P&L",
        summary:
          "Auto-calculated site-wise contract value, collections, tagged costs, receivables & 50-50 split.",
        defaultEntity: "site",
        icon: PieChartIcon,
        getBadgeCount: (s) => s.sites.length,
      },
      {
        key: "partner_tracker",
        label: "Partner Expense Tracker",
        summary:
          "Sheet2: Operating profit share, Investor capital outlay, Cash with Manager & Fund Transfers.",
        defaultEntity: "fund_transfer",
        icon: ArrowLeftRight,
        getBadgeCount: (s) => s.fund_transfers.length,
      },
    ],
  },
  {
    group: "Operations & Ledgers",
    items: [
      {
        key: "sites",
        label: "Sites",
        summary:
          "Master register of all shuttering & construction projects, contract values, and timelines.",
        defaultEntity: "site",
        icon: Briefcase,
        getBadgeCount: (s) => s.sites.length,
      },
      {
        key: "receipts",
        label: "Receipts",
        summary: "Every payment collected from clients across Cash, UPI, Bank Transfer & Cheque.",
        defaultEntity: "receipt",
        icon: Receipt,
        getBadgeCount: (s) => s.receipts.length,
      },
      {
        key: "expenses",
        label: "Expenses",
        summary:
          "Every rupee spent on labour, shuttering material, transport, fuel, food & machinery.",
        defaultEntity: "expense",
        icon: Wallet,
        getBadgeCount: (s) => s.expenses.length,
      },
      {
        key: "labour_wages",
        label: "Labour Wages",
        summary:
          "Monthly worker attendance hours, overtime calculation, daily cash advances & net payable.",
        defaultEntity: "labour_attendance",
        icon: HardHat,
        getBadgeCount: (s) => s.labour_workers.length,
      },
      {
        key: "rambol_expenses",
        label: "Rambol expenses",
        summary:
          "Chronological rolling cash book tracking daily inflows, outflows & running balance.",
        defaultEntity: "rambol_expense",
        icon: ScrollText,
        getBadgeCount: (s) => s.rambol_expenses.length,
      },
    ],
  },
  {
    group: "Finance & Partners",
    items: [
      {
        key: "loans",
        label: "Loans",
        summary:
          "Bank & private loans taken to fund operations with real-time repaid & outstanding balances.",
        defaultEntity: "loan",
        icon: Landmark,
        getBadgeCount: (s) => s.loans.length,
      },
      {
        key: "loan_repayments",
        label: "Loan Repayments",
        summary: "Installment & EMI repayment log automatically rolling up into Loans & Cash Flow.",
        defaultEntity: "loan_repayment",
        icon: HandCoins,
        getBadgeCount: (s) => s.loan_repayments.length,
      },
      {
        key: "partner_ledger",
        label: "Partner Ledger",
        summary: "Capital introduced, partner drawings & 50-50 whole-business profit position.",
        defaultEntity: "partner_ledger",
        icon: Users,
        getBadgeCount: (s) => s.partner_ledger.length,
      },
      {
        key: "other_received",
        label: "Other Received Amount",
        summary: "Non-client inflows (Home, Rambol) and Party / Worker balance reconciliations.",
        defaultEntity: "other_received",
        icon: Coins,
        getBadgeCount: (s) => s.other_received.length + s.party_balances.length,
      },
    ],
  },
  {
    group: "Configuration",
    items: [
      {
        key: "settings",
        label: "Settings",
        summary:
          "Manage live Supabase dropdown lists, profit-deduction flags & Excel re-seeding.",
        defaultEntity: "setting_option",
        icon: Settings,
        getBadgeCount: (s) => s.settings_options.length,
      },
      {
        key: "read_me",
        label: "Read Me",
        summary:
          "Cash Profit vs. Business Profit guide, daily workflow & Supabase setup documentation.",
        defaultEntity: "expense",
        icon: BookOpen,
      },
    ],
  },
];

const ALL_SHEETS: SheetMeta[] = SIDEBAR_GROUPS.flatMap((g) => g.items);

const ENTITY_TO_TABLE: Record<Exclude<ModalEntityType, "labour_attendance">, NcsTableName> = {
  site: "sites",
  receipt: "receipts",
  expense: "expenses",
  loan: "loans",
  loan_repayment: "loan_repayments",
  partner_ledger: "partner_ledger",
  fund_transfer: "fund_transfers",
  labour_worker: "labour_workers",
  rambol_expense: "rambol_expenses",
  other_received: "other_received",
  party_balance: "party_balances",
  setting_option: "settings_options",
};

interface ToastMsg {
  id: number;
  type: "success" | "error";
  text: string;
}

export default function NcsDashboardApp({
  adminEmail,
}: {
  adminEmail?: string;
}) {
  const [activeSheet, setActiveSheet] = useState<SheetKey>("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedLabourMonth, setSelectedLabourMonth] = useState("2026-09");
  const [signingOut, setSigningOut] = useState(false);

  const [dbState, setDbState] = useState<NcsDatabaseState>(() =>
    createEmptyNcsState()
  );
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>("connected");
  const [isEmptyDb, setIsEmptyDb] = useState(false);
  const [connError, setConnError] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [modalReq, setModalReq] = useState<EditModalRequest | null>(null);
  const [deletePrompt, setDeletePrompt] = useState<{
    label: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);

  const pushToast = useCallback((type: "success" | "error", text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const loadData = useCallback(
    async (showToastOnSuccess = false) => {
      setRefreshing(true);
      try {
        const res = await fetchAllNcsData();
        setDbState(res.state);
        setConnectionMode(res.mode);
        setIsEmptyDb(res.isEmpty);
        setConnError(res.errorMessage);
        if (showToastOnSuccess) {
          pushToast(
            res.mode === "connected" ? "success" : "error",
            res.mode === "connected"
              ? "Synced latest records from Supabase."
              : `Preview mode: ${res.errorMessage || "Supabase schema not applied yet."}`
          );
        }
      } catch (err) {
        pushToast(
          "error",
          err instanceof Error ? err.message : "Failed to fetch data from Supabase."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [pushToast]
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  const analytics = useMemo(() => computeAnalytics(dbState), [dbState]);
  const activeMeta = useMemo(
    () => ALL_SHEETS.find((s) => s.key === activeSheet) ?? ALL_SHEETS[0],
    [activeSheet]
  );

  // Handle Create / Update from Pop-up Modal
  async function handleSubmitModal(
    entity: ModalEntityType,
    payload: Record<string, unknown>,
    editId?: string
  ) {
    if (connectionMode !== "connected") {
      throw new Error(
        "Supabase tables are not initialized yet. Run supabase/schema.sql in Supabase SQL Editor first."
      );
    }

    if (entity === "labour_attendance") {
      const saved = await upsertAttendanceRecord(
        payload as {
          worker_id: string;
          work_date: string;
          hours_worked: number;
          advance_taken: number;
        }
      );
      setDbState((prev) => {
        const idx = prev.labour_attendance.findIndex(
          (a) => a.worker_id === saved.worker_id && a.work_date === saved.work_date
        );
        const nextList = [...prev.labour_attendance];
        if (idx >= 0) nextList[idx] = saved;
        else nextList.push(saved);
        return { ...prev, labour_attendance: nextList };
      });
      pushToast("success", `Saved attendance for ${saved.work_date}.`);
      return;
    }

    const table = ENTITY_TO_TABLE[entity];
    const saved = await saveRecord<Record<string, unknown>>(table, payload, editId);

    // Reload or optimistically merge into dbState
    if (table === "loans" && editId) {
      // Loan ID updates cascade to loan_repayments in PostgreSQL
      await loadData(false);
    } else {
      setDbState((prev) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const currentArr = [...(prev[table] as any[])];
        if (editId) {
          const i = currentArr.findIndex((r) => r.id === editId);
          if (i >= 0) currentArr[i] = saved;
        } else {
          currentArr.unshift(saved);
        }
        return { ...prev, [table]: currentArr };
      });
    }
    setIsEmptyDb(false);
    pushToast("success", `${editId ? "Updated" : "Added"} ${entity.replace("_", " ")} in Supabase.`);
  }

  // Handle Delete with confirmation
  function requestDeleteRow(
    table: NcsTableName,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    row: Record<string, any>,
    label: string
  ) {
    setDeletePrompt({
      label,
      onConfirm: async () => {
        if (connectionMode !== "connected") {
          pushToast(
            "error",
            "Run supabase/schema.sql in Supabase SQL Editor to enable database writes."
          );
          setDeletePrompt(null);
          return;
        }
        try {
          await removeRecord(table, row.id);
          if (table === "loans" || table === "labour_workers") {
            // Cascade deletes dependent rows in PostgreSQL -> reload cleanly
            await loadData(false);
          } else {
            setDbState((prev) => ({
              ...prev,
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              [table]: (prev[table] as any[]).filter((item) => item.id !== row.id),
            }));
          }
          pushToast("success", `Deleted ${label}.`);
        } catch (err) {
          pushToast("error", err instanceof Error ? err.message : "Delete failed.");
        } finally {
          setDeletePrompt(null);
        }
      },
    });
  }

  // Handle App Config Save
  async function handleSaveConfig(key: string, value: string) {
    if (connectionMode !== "connected") {
      pushToast(
        "error",
        "Run supabase/schema.sql in Supabase SQL Editor to save config to Supabase."
      );
      return;
    }
    try {
      await saveAppConfig(key, value);
      setDbState((prev) => ({
        ...prev,
        app_config: { ...prev.app_config, [key]: value },
      }));
      pushToast("success", `Saved ${key} = ${value} to Supabase.`);
    } catch (err) {
      pushToast("error", err instanceof Error ? err.message : "Failed saving config.");
    }
  }

  // Handle Category Deduct from Profit Toggle
  async function handleToggleCategoryDeduct(category: string, nextVal: boolean) {
    if (connectionMode !== "connected") {
      pushToast(
        "error",
        "Run supabase/schema.sql in Supabase SQL Editor to persist category settings."
      );
      return;
    }
    try {
      const saved = await upsertCategoryDeductFlag(category, nextVal);
      setDbState((prev) => {
        const exists = prev.settings_options.some((o) => o.id === saved.id);
        const nextOpts = exists
          ? prev.settings_options.map((o) => (o.id === saved.id ? saved : o))
          : [...prev.settings_options, saved];
        return { ...prev, settings_options: nextOpts };
      });
      pushToast(
        "success",
        `"${category}" deduct_from_profit set to ${nextVal ? "Yes" : "No"}.`
      );
    } catch (err) {
      pushToast("error", err instanceof Error ? err.message : "Failed updating category.");
    }
  }

  // Handle 1-Click Browser Seed from Excel Snapshot
  async function handleSeedFromExcel() {
    setSeeding(true);
    try {
      await seedDatabaseFromExcelSnapshot();
      await loadData(false);
      pushToast("success", "Successfully seeded all NCS Account.xlsx data into Supabase!");
    } catch (err) {
      pushToast(
        "error",
        err instanceof Error ? err.message : "Failed seeding Supabase database."
      );
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-zinc-100 flex">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* ====================================================================
          LEFT SIDEBAR PANEL (Fixed & Collapsible)
         ==================================================================== */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-white/[0.08] bg-[#101014] transition-all duration-200 ${
          collapsed ? "lg:w-20" : "lg:w-68"
        } w-72 ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <Image
              src="/logo.png"
              alt="NCS Logo"
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded-xl ring-1 ring-[#EAB308]/40"
            />
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-zinc-100">
                  Nitish Construction
                </p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      connectionMode === "connected"
                        ? "bg-emerald-400 shadow-[0_0_8px_#10B981]"
                        : "bg-amber-400"
                    }`}
                  />
                  <span className="truncate text-[11px] font-medium text-zinc-400">
                    {connectionMode === "connected"
                      ? "NCS Account · Live DB"
                      : "NCS Account · Preview"}
                  </span>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-7 w-7 shrink-0 place-items-center rounded-lg border border-white/10 text-zinc-400 hover:bg-white/5 hover:text-white lg:grid"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="grid h-7 w-7 place-items-center rounded-lg border border-white/10 text-zinc-400 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sheet Navigation List */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.group}>
              {!collapsed && (
                <p className="mb-1.5 px-2.5 text-[10px] font-bold tracking-[0.18em] text-zinc-500 uppercase">
                  {group.group}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeSheet === item.key;
                  const badge = item.getBadgeCount
                    ? item.getBadgeCount(dbState, analytics)
                    : null;

                  return (
                    <button
                      key={item.key}
                      type="button"
                      title={collapsed ? item.label : undefined}
                      onClick={() => {
                        setActiveSheet(item.key);
                        setSearch("");
                        setMobileOpen(false);
                      }}
                      className={`group flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition sm:text-[13px] ${
                        active
                          ? "bg-[#EAB308] text-black font-semibold shadow-md shadow-[#EAB308]/15"
                          : "text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active
                              ? "text-black"
                              : "text-zinc-400 group-hover:text-[#EAB308]"
                          }`}
                        />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </span>
                      {!collapsed && badge !== null && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                            active
                              ? "bg-black/15 text-black"
                              : "bg-white/[0.06] text-zinc-400"
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer: Signed-in Admin + Public Website + Sign Out */}
        <div className="border-t border-white/[0.08] p-3 space-y-2">
          {!collapsed && adminEmail && (
            <div className="rounded-xl border border-white/[0.06] bg-[#0B0B0D] px-3 py-2">
              <p className="text-[10px] font-semibold tracking-wider text-zinc-500 uppercase">
                Signed in as
              </p>
              <p className="truncate text-xs font-medium text-[#EAB308]">
                {adminEmail}
              </p>
            </div>
          )}
          <div className={`flex ${collapsed ? "flex-col" : "items-center"} gap-2`}>
            <Link
              href="/"
              title="Public Website"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2 text-xs font-medium text-zinc-300 transition hover:border-[#EAB308]/40 hover:text-[#EAB308]"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              {!collapsed && <span>Website</span>}
            </Link>
            <button
              type="button"
              disabled={signingOut}
              title="Sign Out"
              onClick={async () => {
                setSigningOut(true);
                try {
                  const sb = getSupabase();
                  if (sb) await sb.auth.signOut();
                  await fetch("/api/auth/signout", {
                    method: "POST",
                    credentials: "same-origin",
                  });
                } finally {
                  window.location.replace("/");
                }
              }}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-2 text-xs font-semibold text-rose-300 transition hover:border-rose-500/60 hover:bg-rose-500/20 disabled:opacity-50"
            >
              {signingOut ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5 shrink-0" />
              )}
              {!collapsed && <span>Sign Out</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* ====================================================================
          MAIN CONTENT AREA
         ==================================================================== */}
      <div
        className={`flex min-w-0 flex-1 flex-col transition-all duration-200 ${
          collapsed ? "lg:pl-20" : "lg:pl-68"
        }`}
      >
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0B0B0D]/90 px-4 py-3.5 backdrop-blur-xl sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Title + Summary */}
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/12 text-zinc-300 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <h1 className="truncate font-display text-lg font-bold text-zinc-100 sm:text-xl">
                    {activeMeta.label}
                  </h1>
                  {loading && (
                    <Loader2 className="h-4 w-4 animate-spin text-[#EAB308]" />
                  )}
                </div>
                <p className="hidden truncate text-xs text-zinc-400 md:block">
                  {activeMeta.summary}
                </p>
              </div>
            </div>

            {/* Search + Refresh + Export .xlsx + Primary + Add Entry CTA */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={`Search ${activeMeta.label}...`}
                  className="w-40 rounded-xl border border-white/12 bg-[#141418] py-2 pr-3 pl-8 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:w-56 focus:border-[#EAB308] sm:w-52"
                />
              </div>

              <button
                type="button"
                onClick={() => loadData(true)}
                disabled={refreshing}
                title="Refresh from Supabase"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#141418] px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.05] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-[#EAB308]" : ""}`}
                />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  exportNcsWorkbook(dbState, selectedLabourMonth);
                  pushToast("success", "Downloaded multi-sheet .xlsx backup!");
                }}
                title="Export full workbook backup (.xlsx)"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#141418] px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-[#EAB308]/50 hover:text-[#EAB308]"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Export .xlsx</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setModalReq({ entity: activeMeta.defaultEntity, initialData: null })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#EAB308] px-4 py-2 text-xs font-bold text-black shadow-lg shadow-[#EAB308]/20 transition hover:bg-[#FACC15]"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                <span>+ Add Entry</span>
              </button>
            </div>
          </div>
        </header>

        {/* Connection / RLS Notice Banner */}
        {connectionMode !== "connected" && !loading && (
          <div className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs sm:mx-6">
            <div className="flex items-center gap-2.5 text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
              <span>
                <strong>Database Access Check:</strong> Could not query NCS tables with
                current session. Ensure{" "}
                <code className="rounded bg-black/40 px-1.5 py-0.5 text-amber-300">
                  supabase/schema.sql
                </code>{" "}
                and{" "}
                <code className="rounded bg-black/40 px-1.5 py-0.5 text-amber-300">
                  supabase/lockdown_rls.sql
                </code>{" "}
                (with your admin email) have been executed in Supabase SQL Editor.{" "}
                {connError ? `(${connError})` : ""}
              </span>
            </div>
            <button
              type="button"
              onClick={() => loadData(true)}
              className="rounded-xl bg-[#EAB308] px-3 py-1.5 text-xs font-bold text-black hover:bg-[#FACC15]"
            >
              Retry Connection
            </button>
          </div>
        )}

        {connectionMode === "connected" && isEmptyDb && (
          <div className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EAB308]/40 bg-[#EAB308]/10 px-4 py-3.5 text-xs sm:mx-6">
            <div className="flex items-center gap-2.5 text-zinc-100">
              <Database className="h-4 w-4 shrink-0 text-[#EAB308]" />
              <span>
                <strong>Supabase Connected (Empty Tables):</strong> Click to seed all
                records from <code>NCS Account.xlsx</code> directly into your Supabase
                PostgreSQL database.
              </span>
            </div>
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedFromExcel}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EAB308] px-4 py-2 text-xs font-bold text-black hover:bg-[#FACC15] disabled:opacity-60"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              {seeding ? "Seeding Database..." : "Seed NCS Account.xlsx Now"}
            </button>
          </div>
        )}

        {/* Active Sheet Content */}
        <main className="flex-1 p-4 sm:p-6">
          {activeSheet === "dashboard" && (
            <DashboardView
              analytics={analytics}
              onNavigate={(s) => {
                setActiveSheet(s);
                setSearch("");
              }}
              onOpenModal={(req) => setModalReq(req)}
            />
          )}

          {activeSheet === "cash_flow" && (
            <CashFlowView
              analytics={analytics}
              search={search}
              onSaveConfig={handleSaveConfig}
            />
          )}

          {activeSheet === "site_pnl" && (
            <SitePnlView analytics={analytics} search={search} />
          )}

          {activeSheet === "partner_tracker" && (
            <PartnerTrackerView
              state={dbState}
              analytics={analytics}
              search={search}
              onSaveConfig={handleSaveConfig}
              onToggleCategoryDeduct={handleToggleCategoryDeduct}
              onOpenModal={(req) => setModalReq(req)}
              onDeleteRow={requestDeleteRow}
            />
          )}

          {activeSheet === "sites" && (
            <SitesView
              state={dbState}
              search={search}
              onOpenModal={(req) => setModalReq(req)}
              onDeleteRow={requestDeleteRow}
            />
          )}

          {activeSheet === "receipts" && (
            <ReceiptsView
              state={dbState}
              search={search}
              onOpenModal={(req) => setModalReq(req)}
              onDeleteRow={requestDeleteRow}
            />
          )}

          {activeSheet === "expenses" && (
            <ExpensesView
              state={dbState}
              analytics={analytics}
              search={search}
              onOpenModal={(req) => setModalReq(req)}
              onDeleteRow={requestDeleteRow}
            />
          )}

          {activeSheet === "labour_wages" && (
            <LabourWagesView
              state={dbState}
              search={search}
              selectedMonth={selectedLabourMonth}
              onChangeMonth={setSelectedLabourMonth}
              onOpenModal={(req) => setModalReq(req)}
              onDeleteWorker={requestDeleteRow}
            />
          )}

          {activeSheet === "rambol_expenses" && (
            <RambolView
              analytics={analytics}
              search={search}
              onOpenModal={(req) => setModalReq(req)}
              onDeleteRow={requestDeleteRow}
            />
          )}

          {activeSheet === "loans" && (
            <LoansView
              analytics={analytics}
              search={search}
              onOpenModal={(req) => setModalReq(req)}
              onDeleteRow={requestDeleteRow}
            />
          )}

          {activeSheet === "loan_repayments" && (
            <LoanRepaymentsView
              state={dbState}
              analytics={analytics}
              search={search}
              onOpenModal={(req) => setModalReq(req)}
              onDeleteRow={requestDeleteRow}
            />
          )}

          {activeSheet === "partner_ledger" && (
            <PartnerLedgerView
              state={dbState}
              analytics={analytics}
              search={search}
              onOpenModal={(req) => setModalReq(req)}
              onDeleteRow={requestDeleteRow}
            />
          )}

          {activeSheet === "other_received" && (
            <OtherReceivedView
              state={dbState}
              search={search}
              onOpenModal={(req) => setModalReq(req)}
              onDeleteOther={requestDeleteRow}
              onDeleteParty={requestDeleteRow}
            />
          )}

          {activeSheet === "settings" && (
            <SettingsView
              state={dbState}
              search={search}
              connectionMode={connectionMode}
              seeding={seeding}
              onSeedFromExcel={handleSeedFromExcel}
              onOpenModal={(req) => setModalReq(req)}
              onToggleDeduct={handleToggleCategoryDeduct}
              onDeleteOption={requestDeleteRow}
            />
          )}

          {activeSheet === "read_me" && <ReadMeView state={dbState} />}
        </main>
      </div>

      {/* Pop-up Entry / Edit Modal */}
      <EntryModal
        open={Boolean(modalReq)}
        entity={modalReq?.entity ?? activeMeta.defaultEntity}
        initialData={modalReq?.initialData}
        state={dbState}
        computedLoans={analytics.loans.rows}
        onClose={() => setModalReq(null)}
        onChangeEntity={(next) => setModalReq({ entity: next, initialData: null })}
        onSubmitRecord={handleSubmitModal}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDeleteModal
        item={deletePrompt}
        onCancel={() => setDeletePrompt(null)}
        onConfirm={async () => {
          if (deletePrompt) await deletePrompt.onConfirm();
        }}
      />

      {/* Toast Notifications */}
      <div className="fixed right-4 bottom-4 z-50 flex flex-col gap-2 max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl backdrop-blur-md ${
              t.type === "success"
                ? "border-emerald-500/35 bg-[#121815]/95 text-emerald-200"
                : "border-rose-500/35 bg-[#1A1214]/95 text-rose-200"
            }`}
          >
            {t.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            )}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
