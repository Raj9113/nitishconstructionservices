export type SheetKey =
  | "dashboard"
  | "cash_flow"
  | "site_pnl"
  | "partner_tracker"
  | "sites"
  | "receipts"
  | "expenses"
  | "labour_wages"
  | "rambol_expenses"
  | "loans"
  | "loan_repayments"
  | "partner_ledger"
  | "other_received"
  | "settings"
  | "read_me";

export type ModalEntityType =
  | "site"
  | "receipt"
  | "expense"
  | "loan"
  | "loan_repayment"
  | "partner_ledger"
  | "fund_transfer"
  | "labour_attendance"
  | "labour_worker"
  | "rambol_expense"
  | "other_received"
  | "party_balance"
  | "setting_option";

export type SettingsListType =
  | "expense_category"
  | "payment_mode"
  | "partner"
  | "site_status"
  | "loan_type"
  | "ledger_txn_type";

export interface SiteRow {
  id: string;
  created_at?: string;
  site_name: string;
  client_name: string | null;
  location: string | null;
  contract_value: number;
  start_date: string | null;
  expected_completion: string | null;
  actual_completion: string | null;
  status: string;
  notes: string | null;
}

export interface ReceiptRow {
  id: string;
  created_at?: string;
  date: string;
  site_name: string | null;
  amount: number;
  payment_mode: string | null;
  received_by: string | null;
  reference_no: string | null;
  notes: string | null;
}

export interface ExpenseRow {
  id: string;
  created_at?: string;
  date: string;
  site_name: string | null;
  category: string;
  description: string | null;
  amount: number;
  payment_mode: string | null;
  paid_by: string | null;
  vendor_labour_name: string | null;
  notes: string | null;
}

export interface LoanRow {
  id: string;
  created_at?: string;
  loan_id: string;
  lender: string;
  loan_type: string | null;
  amount_taken: number;
  date_taken: string | null;
  interest_rate: number;
  notes: string | null;
}

export interface LoanRepaymentRow {
  id: string;
  created_at?: string;
  date: string;
  loan_id: string;
  amount_paid: number;
  paid_by: string | null;
  payment_mode: string | null;
  notes: string | null;
}

export interface PartnerLedgerRow {
  id: string;
  created_at?: string;
  date: string;
  partner: string;
  transaction_type: string;
  amount: number;
  payment_mode: string | null;
  notes: string | null;
}

export interface FundTransferRow {
  id: string;
  created_at?: string;
  date: string | null;
  from_partner: string;
  to_partner: string;
  amount: number;
  payment_mode: string | null;
  notes: string | null;
}

export interface RambolExpenseRow {
  id: string;
  created_at?: string;
  date: string | null;
  description: string | null;
  by_whom: string | null;
  receipts: number;
  expenses: number;
  sort_order: number | null;
}

export interface LabourWorkerRow {
  id: string;
  created_at?: string;
  s_no: number | null;
  name: string;
  designation: string | null;
  daily_rate: number;
}

export interface LabourAttendanceRow {
  id: string;
  created_at?: string;
  worker_id: string;
  work_date: string;
  hours_worked: number;
  advance_taken: number;
}

export interface OtherReceivedRow {
  id: string;
  created_at?: string;
  date: string | null;
  source: string;
  amount: number;
}

export interface PartyBalanceRow {
  id: string;
  created_at?: string;
  name: string;
  amount: number;
  notes: string | null;
}

export interface SettingsOptionRow {
  id: string;
  created_at?: string;
  list_type: SettingsListType;
  value: string;
  deduct_from_profit: boolean;
}

export interface AppConfigRow {
  key: string;
  value: string;
}

export interface NcsDatabaseState {
  sites: SiteRow[];
  receipts: ReceiptRow[];
  expenses: ExpenseRow[];
  loans: LoanRow[];
  loan_repayments: LoanRepaymentRow[];
  partner_ledger: PartnerLedgerRow[];
  fund_transfers: FundTransferRow[];
  rambol_expenses: RambolExpenseRow[];
  labour_workers: LabourWorkerRow[];
  labour_attendance: LabourAttendanceRow[];
  other_received: OtherReceivedRow[];
  party_balances: PartyBalanceRow[];
  settings_options: SettingsOptionRow[];
  app_config: Record<string, string>;
}

export type ConnectionMode = "connected" | "schema_missing" | "offline_preview";

export interface EditModalRequest {
  entity: ModalEntityType;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialData?: Record<string, any> | null;
}
