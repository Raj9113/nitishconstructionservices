import { getSupabase } from "@/lib/supabase";
import type {
  AppConfigRow,
  ConnectionMode,
  ExpenseRow,
  FundTransferRow,
  LabourAttendanceRow,
  LabourWorkerRow,
  LoanRepaymentRow,
  LoanRow,
  NcsDatabaseState,
  OtherReceivedRow,
  PartnerLedgerRow,
  PartyBalanceRow,
  RambolExpenseRow,
  ReceiptRow,
  SettingsOptionRow,
  SiteRow,
} from "./types";

export type NcsTableName =
  | "sites"
  | "receipts"
  | "expenses"
  | "loans"
  | "loan_repayments"
  | "partner_ledger"
  | "fund_transfers"
  | "rambol_expenses"
  | "labour_workers"
  | "labour_attendance"
  | "other_received"
  | "party_balances"
  | "settings_options";

/**
 * Clean empty initial state — zero financial data is ever bundled into client JS.
 * All data is loaded exclusively from authenticated Supabase queries.
 */
export function createEmptyNcsState(): NcsDatabaseState {
  return {
    sites: [],
    receipts: [],
    expenses: [],
    loans: [],
    loan_repayments: [],
    partner_ledger: [],
    fund_transfers: [],
    rambol_expenses: [],
    labour_workers: [],
    labour_attendance: [],
    other_received: [],
    party_balances: [],
    settings_options: [],
    app_config: {
      cash_flow_start_month: "2026-04-01",
      opening_cash_balance: "0",
      manager_profit_share_pct: "50",
    },
  };
}

export async function fetchAllNcsData(): Promise<{
  state: NcsDatabaseState;
  mode: ConnectionMode;
  isEmpty: boolean;
  errorMessage?: string;
}> {
  const supabase = getSupabase();
  if (!supabase) {
    return {
      state: createEmptyNcsState(),
      mode: "schema_missing",
      isEmpty: true,
      errorMessage: "Supabase environment variables are not configured.",
    };
  }

  const [
    sitesRes,
    receiptsRes,
    expensesRes,
    loansRes,
    repaymentsRes,
    partnerRes,
    transfersRes,
    rambolRes,
    workersRes,
    attendanceRes,
    otherRes,
    partyRes,
    settingsRes,
    configRes,
  ] = await Promise.all([
    supabase.from("sites").select("*").order("start_date", { ascending: true }).limit(5000),
    supabase.from("receipts").select("*").order("date", { ascending: false }).limit(10000),
    supabase.from("expenses").select("*").order("date", { ascending: false }).limit(10000),
    supabase.from("loans").select("*").order("loan_id", { ascending: true }).limit(5000),
    supabase.from("loan_repayments").select("*").order("date", { ascending: false }).limit(10000),
    supabase.from("partner_ledger").select("*").order("date", { ascending: false }).limit(5000),
    supabase.from("fund_transfers").select("*").order("created_at", { ascending: false }).limit(5000),
    supabase.from("rambol_expenses").select("*").order("sort_order", { ascending: true }).limit(10000),
    supabase.from("labour_workers").select("*").order("s_no", { ascending: true }).limit(5000),
    supabase.from("labour_attendance").select("*").order("work_date", { ascending: true }).limit(20000),
    supabase.from("other_received").select("*").order("created_at", { ascending: true }).limit(5000),
    supabase.from("party_balances").select("*").order("created_at", { ascending: true }).limit(5000),
    supabase.from("settings_options").select("*").order("created_at", { ascending: true }).limit(5000),
    supabase.from("app_config").select("*").limit(500),
  ]);

  const firstError =
    configRes.error ||
    sitesRes.error ||
    receiptsRes.error ||
    expensesRes.error ||
    loansRes.error ||
    repaymentsRes.error ||
    partnerRes.error ||
    transfersRes.error ||
    rambolRes.error ||
    workersRes.error ||
    attendanceRes.error ||
    otherRes.error ||
    partyRes.error ||
    settingsRes.error;

  if (firstError) {
    return {
      state: createEmptyNcsState(),
      mode: "schema_missing",
      isEmpty: true,
      errorMessage: firstError.message,
    };
  }

  const app_config: Record<string, string> = {
    cash_flow_start_month: "2026-04-01",
    opening_cash_balance: "0",
    manager_profit_share_pct: "50",
  };
  for (const row of (configRes.data as AppConfigRow[]) ?? []) {
    app_config[row.key] = row.value;
  }

  const state: NcsDatabaseState = {
    sites: ((sitesRes.data as SiteRow[]) ?? []).map((r) => ({
      ...r,
      contract_value: Number(r.contract_value ?? 0),
    })),
    receipts: ((receiptsRes.data as ReceiptRow[]) ?? []).map((r) => ({
      ...r,
      amount: Number(r.amount ?? 0),
    })),
    expenses: ((expensesRes.data as ExpenseRow[]) ?? []).map((r) => ({
      ...r,
      amount: Number(r.amount ?? 0),
    })),
    loans: ((loansRes.data as LoanRow[]) ?? []).map((r) => ({
      ...r,
      amount_taken: Number(r.amount_taken ?? 0),
      interest_rate: Number(r.interest_rate ?? 0),
    })),
    loan_repayments: ((repaymentsRes.data as LoanRepaymentRow[]) ?? []).map((r) => ({
      ...r,
      amount_paid: Number(r.amount_paid ?? 0),
    })),
    partner_ledger: ((partnerRes.data as PartnerLedgerRow[]) ?? []).map((r) => ({
      ...r,
      amount: Number(r.amount ?? 0),
    })),
    fund_transfers: ((transfersRes.data as FundTransferRow[]) ?? []).map((r) => ({
      ...r,
      amount: Number(r.amount ?? 0),
    })),
    rambol_expenses: ((rambolRes.data as RambolExpenseRow[]) ?? []).map((r) => ({
      ...r,
      receipts: Number(r.receipts ?? 0),
      expenses: Number(r.expenses ?? 0),
    })),
    labour_workers: ((workersRes.data as LabourWorkerRow[]) ?? []).map((r) => ({
      ...r,
      daily_rate: Number(r.daily_rate ?? 500),
    })),
    labour_attendance: ((attendanceRes.data as LabourAttendanceRow[]) ?? []).map((r) => ({
      ...r,
      hours_worked: Number(r.hours_worked ?? 0),
      advance_taken: Number(r.advance_taken ?? 0),
    })),
    other_received: ((otherRes.data as OtherReceivedRow[]) ?? []).map((r) => ({
      ...r,
      amount: Number(r.amount ?? 0),
    })),
    party_balances: ((partyRes.data as PartyBalanceRow[]) ?? []).map((r) => ({
      ...r,
      amount: Number(r.amount ?? 0),
    })),
    settings_options: (settingsRes.data as SettingsOptionRow[]) ?? [],
    app_config,
  };

  const isEmpty =
    state.sites.length === 0 &&
    state.receipts.length === 0 &&
    state.expenses.length === 0 &&
    state.loans.length === 0;

  return {
    state,
    mode: "connected",
    isEmpty,
  };
}

function requireSupabase() {
  const sb = getSupabase();
  if (!sb) {
    throw new Error(
      "Supabase client is not configured. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }
  return sb;
}

export async function saveRecord<T extends Record<string, unknown>>(
  table: NcsTableName,
  payload: Record<string, unknown>,
  id?: string
): Promise<T> {
  const supabase = requireSupabase();
  if (id) {
    const { data, error } = await supabase
      .from(table)
      .update(payload)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as T;
  }
  const { data, error } = await supabase
    .from(table)
    .insert(payload)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as T;
}

export async function removeRecord(table: NcsTableName, id: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function upsertAttendanceRecord(payload: {
  worker_id: string;
  work_date: string;
  hours_worked: number;
  advance_taken: number;
}): Promise<LabourAttendanceRow> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from("labour_attendance")
    .upsert(payload, { onConflict: "worker_id,work_date" })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return {
    ...(data as LabourAttendanceRow),
    hours_worked: Number(data.hours_worked ?? 0),
    advance_taken: Number(data.advance_taken ?? 0),
  };
}

export async function saveAppConfig(key: string, value: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from("app_config")
    .upsert({ key, value }, { onConflict: "key" });
  if (error) throw new Error(error.message);
}

export async function upsertCategoryDeductFlag(
  category: string,
  deduct_from_profit: boolean
): Promise<SettingsOptionRow> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from("settings_options")
    .upsert(
      {
        list_type: "expense_category",
        value: category,
        deduct_from_profit,
      },
      { onConflict: "list_type,value" }
    )
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as SettingsOptionRow;
}

export async function seedDatabaseFromExcelSnapshot(): Promise<void> {
  const res = await fetch("/api/ncs/seed", {
    method: "POST",
    credentials: "same-origin",
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || "Failed seeding database.");
  }
}
