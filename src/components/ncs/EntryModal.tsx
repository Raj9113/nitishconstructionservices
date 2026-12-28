"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Loader2, Save, X } from "lucide-react";
import { getDropdownList, suggestNextLoanId } from "@/lib/ncs/calculations";
import { formatINR, todayIso } from "@/lib/ncs/format";
import type { ComputedLoanItem } from "@/lib/ncs/calculations";
import type {
  ModalEntityType,
  NcsDatabaseState,
  SettingsListType,
} from "@/lib/ncs/types";

export const ENTITY_LABELS: Array<{ type: ModalEntityType; label: string }> = [
  { type: "expense", label: "Expense" },
  { type: "receipt", label: "Receipt" },
  { type: "site", label: "Site" },
  { type: "loan", label: "Loan" },
  { type: "loan_repayment", label: "Loan Repayment" },
  { type: "partner_ledger", label: "Partner Ledger" },
  { type: "fund_transfer", label: "Fund Transfer" },
  { type: "labour_attendance", label: "Labour Attendance" },
  { type: "labour_worker", label: "Labour Worker" },
  { type: "rambol_expense", label: "Rambol Entry" },
  { type: "other_received", label: "Other Received" },
  { type: "party_balance", label: "Party Balance" },
  { type: "setting_option", label: "Setting Option" },
];

const INPUT_CLS =
  "w-full min-h-11 rounded-xl border border-white/12 bg-[#0B0B0D] px-3.5 py-2.5 text-base sm:text-sm text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-[#EAB308] focus:ring-2 focus:ring-[#EAB308]/20";
const LABEL_CLS = "mb-1.5 block text-xs font-medium text-zinc-300";

export function EntryModal({
  open,
  entity,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialData,
  state,
  computedLoans,
  onClose,
  onChangeEntity,
  onSubmitRecord,
}: {
  open: boolean;
  entity: ModalEntityType;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialData?: Record<string, any> | null;
  state: NcsDatabaseState;
  computedLoans: ComputedLoanItem[];
  onClose: () => void;
  onChangeEntity: (next: ModalEntityType) => void;
  onSubmitRecord: (
    entity: ModalEntityType,
    payload: Record<string, unknown>,
    editId?: string
  ) => Promise<void>;
}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [form, setForm] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const isEditing = Boolean(initialData?.id);

  useEffect(() => {
    if (!open) return;
    setErr("");
    if (initialData) {
      setForm({ ...initialData });
      return;
    }

    const today = todayIso();
    const nextLoanId = suggestNextLoanId(state.loans);
    const maxSNo = state.labour_workers.reduce((m, w) => Math.max(m, w.s_no ?? 0), 0);
    const maxSort = state.rambol_expenses.reduce(
      (m, r) => Math.max(m, r.sort_order ?? 0),
      0
    );

    const defaults: Record<ModalEntityType, Record<string, unknown>> = {
      site: {
        site_name: "",
        client_name: "",
        location: "",
        contract_value: "",
        start_date: today,
        expected_completion: "",
        actual_completion: "",
        status: "Ongoing",
        notes: "",
      },
      receipt: {
        date: today,
        site_name: state.sites[0]?.site_name ?? "",
        amount: "",
        payment_mode: "Cash",
        received_by: "Manager",
        reference_no: "",
        notes: "",
      },
      expense: {
        date: today,
        site_name: "",
        category: "Labour Wages",
        description: "",
        amount: "",
        payment_mode: "Cash",
        paid_by: "Manager",
        vendor_labour_name: "",
        notes: "",
      },
      loan: {
        loan_id: nextLoanId,
        lender: "",
        loan_type: "Private Loan",
        amount_taken: "",
        date_taken: today,
        interest_rate: "0",
        notes: "",
      },
      loan_repayment: {
        date: today,
        loan_id:
          computedLoans.find((l) => l.status === "Active")?.loan_id ??
          computedLoans[0]?.loan_id ??
          "",
        amount_paid: "",
        paid_by: "Investor",
        payment_mode: "UPI",
        notes: "",
      },
      partner_ledger: {
        date: today,
        partner: "Investor",
        transaction_type: "Capital Introduced",
        amount: "",
        payment_mode: "Cash",
        notes: "",
      },
      fund_transfer: {
        date: today,
        from_partner: "Investor",
        to_partner: "Manager",
        amount: "",
        payment_mode: "Cash",
        notes: "",
      },
      labour_attendance: {
        worker_id: state.labour_workers[0]?.id ?? "",
        work_date: today,
        hours_worked: "8",
        advance_taken: "0",
      },
      labour_worker: {
        s_no: String(maxSNo + 1),
        name: "",
        designation: "Mistri",
        daily_rate: "600",
      },
      rambol_expense: {
        date: today,
        description: "",
        by_whom: "Manager",
        receipts: "0",
        expenses: "",
        sort_order: String(maxSort + 1),
      },
      other_received: {
        date: today,
        source: "",
        amount: "",
      },
      party_balance: {
        name: "",
        amount: "",
        notes: "",
      },
      setting_option: {
        list_type: "expense_category",
        value: "",
        deduct_from_profit: true,
      },
    };

    setForm(defaults[entity] ?? {});
  }, [open, entity, initialData, state.loans, state.sites, state.labour_workers, state.rambol_expenses, computedLoans]);

  // When switching worker or work_date in labour_attendance mode (when not explicitly editing an id), prefill existing hours/advance!
  useEffect(() => {
    if (!open || entity !== "labour_attendance" || initialData?.id) return;
    if (!form.worker_id || !form.work_date) return;
    const match = state.labour_attendance.find(
      (a) => a.worker_id === form.worker_id && a.work_date === form.work_date
    );
    if (match) {
      setForm((prev) => ({
        ...prev,
        hours_worked: String(match.hours_worked ?? 0),
        advance_taken: String(match.advance_taken ?? 0),
      }));
    }
  }, [open, entity, form.worker_id, form.work_date, initialData?.id, state.labour_attendance]);

  if (!open) return null;

  const setField = (k: string, v: unknown) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  const categories = getDropdownList(state, "expense_category");
  const paymentModes = getDropdownList(state, "payment_mode");
  const partners = getDropdownList(state, "partner");
  const siteStatuses = getDropdownList(state, "site_status");
  const loanTypes = getDropdownList(state, "loan_type");
  const ledgerTypes = getDropdownList(state, "ledger_txn_type");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setSaving(true);
    try {
      let payload: Record<string, unknown> = {};
      const cleanStr = (v: unknown) => {
        const s = String(v ?? "").trim();
        return s === "" ? null : s;
      };
      const reqNum = (v: unknown, label: string) => {
        const n = Number(v);
        if (!Number.isFinite(n)) throw new Error(`Please enter a valid ${label}.`);
        return n;
      };

      switch (entity) {
        case "site": {
          const site_name = cleanStr(form.site_name);
          if (!site_name) throw new Error("Site Name is required.");
          payload = {
            site_name,
            client_name: cleanStr(form.client_name),
            location: cleanStr(form.location),
            contract_value: Number(form.contract_value || 0),
            start_date: cleanStr(form.start_date),
            expected_completion: cleanStr(form.expected_completion),
            actual_completion: cleanStr(form.actual_completion),
            status: cleanStr(form.status) || "Ongoing",
            notes: cleanStr(form.notes),
          };
          break;
        }
        case "receipt": {
          const date = cleanStr(form.date);
          if (!date) throw new Error("Date is required.");
          payload = {
            date,
            site_name: cleanStr(form.site_name),
            amount: reqNum(form.amount, "Amount"),
            payment_mode: cleanStr(form.payment_mode),
            received_by: cleanStr(form.received_by),
            reference_no: cleanStr(form.reference_no),
            notes: cleanStr(form.notes),
          };
          break;
        }
        case "expense": {
          const date = cleanStr(form.date);
          const category = cleanStr(form.category);
          if (!date) throw new Error("Date is required.");
          if (!category) throw new Error("Category is required.");
          payload = {
            date,
            site_name: cleanStr(form.site_name),
            category,
            description: cleanStr(form.description),
            amount: reqNum(form.amount, "Amount"),
            payment_mode: cleanStr(form.payment_mode),
            paid_by: cleanStr(form.paid_by),
            vendor_labour_name: cleanStr(form.vendor_labour_name),
            notes: cleanStr(form.notes),
          };
          break;
        }
        case "loan": {
          const loan_id = cleanStr(form.loan_id);
          const lender = cleanStr(form.lender);
          if (!loan_id || !lender) throw new Error("Loan ID and Lender are required.");
          payload = {
            loan_id,
            lender,
            loan_type: cleanStr(form.loan_type),
            amount_taken: reqNum(form.amount_taken, "Amount Taken"),
            date_taken: cleanStr(form.date_taken),
            interest_rate: Number(form.interest_rate || 0),
            notes: cleanStr(form.notes),
          };
          break;
        }
        case "loan_repayment": {
          const date = cleanStr(form.date);
          const loan_id = cleanStr(form.loan_id);
          if (!date || !loan_id) throw new Error("Date and Loan ID are required.");
          payload = {
            date,
            loan_id,
            amount_paid: reqNum(form.amount_paid, "Amount Paid"),
            paid_by: cleanStr(form.paid_by),
            payment_mode: cleanStr(form.payment_mode),
            notes: cleanStr(form.notes),
          };
          break;
        }
        case "partner_ledger": {
          const date = cleanStr(form.date);
          const partner = cleanStr(form.partner);
          const transaction_type = cleanStr(form.transaction_type);
          if (!date || !partner || !transaction_type) {
            throw new Error("Date, Partner, and Transaction Type are required.");
          }
          payload = {
            date,
            partner,
            transaction_type,
            amount: reqNum(form.amount, "Amount"),
            payment_mode: cleanStr(form.payment_mode),
            notes: cleanStr(form.notes),
          };
          break;
        }
        case "fund_transfer": {
          const from_partner = cleanStr(form.from_partner);
          const to_partner = cleanStr(form.to_partner);
          if (!from_partner || !to_partner) {
            throw new Error("From and To partners are required.");
          }
          payload = {
            date: cleanStr(form.date),
            from_partner,
            to_partner,
            amount: reqNum(form.amount, "Amount"),
            payment_mode: cleanStr(form.payment_mode),
            notes: cleanStr(form.notes),
          };
          break;
        }
        case "labour_attendance": {
          const worker_id = cleanStr(form.worker_id);
          const work_date = cleanStr(form.work_date);
          if (!worker_id || !work_date) {
            throw new Error("Worker and Work Date are required.");
          }
          payload = {
            worker_id,
            work_date,
            hours_worked: Number(form.hours_worked || 0),
            advance_taken: Number(form.advance_taken || 0),
          };
          break;
        }
        case "labour_worker": {
          const name = cleanStr(form.name);
          if (!name) throw new Error("Worker Name is required.");
          payload = {
            s_no: form.s_no ? Number(form.s_no) : null,
            name,
            designation: cleanStr(form.designation),
            daily_rate: reqNum(form.daily_rate, "Daily Rate"),
          };
          break;
        }
        case "rambol_expense": {
          payload = {
            date: cleanStr(form.date),
            description: cleanStr(form.description),
            by_whom: cleanStr(form.by_whom),
            receipts: Number(form.receipts || 0),
            expenses: Number(form.expenses || 0),
            sort_order: form.sort_order ? Number(form.sort_order) : null,
          };
          break;
        }
        case "other_received": {
          const source = cleanStr(form.source);
          if (!source) throw new Error("Source is required.");
          payload = {
            date: cleanStr(form.date),
            source,
            amount: reqNum(form.amount, "Amount"),
          };
          break;
        }
        case "party_balance": {
          const name = cleanStr(form.name);
          if (!name) throw new Error("Party / Worker Name is required.");
          payload = {
            name,
            amount: reqNum(form.amount, "Amount"),
            notes: cleanStr(form.notes),
          };
          break;
        }
        case "setting_option": {
          const list_type = cleanStr(form.list_type) as SettingsListType | null;
          const value = cleanStr(form.value);
          if (!list_type || !value) throw new Error("List Type and Value are required.");
          payload = {
            list_type,
            value,
            deduct_from_profit:
              list_type === "expense_category"
                ? Boolean(form.deduct_from_profit)
                : true,
          };
          break;
        }
      }

      await onSubmitRecord(entity, payload, initialData?.id);
      onClose();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Failed to save record.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-5 backdrop-blur-sm">
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-white/15 bg-[#141418] shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="min-w-0 pr-2">
            <h2 className="truncate font-display text-base font-bold text-zinc-100 sm:text-lg">
              {isEditing ? "Edit" : "Add"}{" "}
              {ENTITY_LABELS.find((e) => e.type === entity)?.label}
            </h2>
            <p className="truncate text-[11px] text-zinc-400 sm:text-xs">
              Saves directly to Supabase & updates analytics live.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 text-zinc-400 hover:bg-white/5 hover:text-white touch-manipulation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick Entity Switcher (when adding new entries) */}
        {!isEditing && (
          <div className="flex shrink-0 gap-1.5 overflow-x-auto overscroll-x-contain border-b border-white/[0.07] bg-[#0B0B0D]/60 px-4 py-2.5 sm:px-5 [-webkit-overflow-scrolling:touch]">
            {ENTITY_LABELS.map((item) => {
              const active = item.type === entity;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => onChangeEntity(item.type)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition touch-manipulation ${
                    active
                      ? "bg-[#EAB308] text-black font-semibold"
                      : "border border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto overscroll-y-contain p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-5 space-y-4"
        >
          {err && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{err}</span>
            </div>
          )}

          {entity === "site" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="sm:col-span-2">
                <span className={LABEL_CLS}>Site / Project Name * (Unique Key)</span>
                <input
                  required
                  value={form.site_name ?? ""}
                  onChange={(e) => setField("site_name", e.target.value)}
                  placeholder="e.g. Kopa Mandir"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Client Name</span>
                <input
                  value={form.client_name ?? ""}
                  onChange={(e) => setField("client_name", e.target.value)}
                  placeholder="Client full name"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Location</span>
                <input
                  value={form.location ?? ""}
                  onChange={(e) => setField("location", e.target.value)}
                  placeholder="Village / Town"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Contract Value (₹)</span>
                <input
                  type="number"
                  step="any"
                  value={form.contract_value ?? ""}
                  onChange={(e) => setField("contract_value", e.target.value)}
                  placeholder="0"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Status</span>
                <select
                  value={form.status ?? "Ongoing"}
                  onChange={(e) => setField("status", e.target.value)}
                  className={INPUT_CLS}
                >
                  {siteStatuses.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Start Date</span>
                <input
                  type="date"
                  value={form.start_date ?? ""}
                  onChange={(e) => setField("start_date", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Expected Completion</span>
                <input
                  type="date"
                  value={form.expected_completion ?? ""}
                  onChange={(e) => setField("expected_completion", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Actual Completion</span>
                <input
                  type="date"
                  value={form.actual_completion ?? ""}
                  onChange={(e) => setField("actual_completion", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label className="sm:col-span-2">
                <span className={LABEL_CLS}>Notes</span>
                <input
                  value={form.notes ?? ""}
                  onChange={(e) => setField("notes", e.target.value)}
                  placeholder="Optional site notes"
                  className={INPUT_CLS}
                />
              </label>
            </div>
          )}

          {entity === "receipt" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className={LABEL_CLS}>Date *</span>
                <input
                  type="date"
                  required
                  value={form.date ?? ""}
                  onChange={(e) => setField("date", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Site / Project</span>
                <select
                  value={form.site_name ?? ""}
                  onChange={(e) => setField("site_name", e.target.value)}
                  className={INPUT_CLS}
                >
                  <option value="">— General / Untagged —</option>
                  {state.sites.map((s) => (
                    <option key={s.id} value={s.site_name}>
                      {s.site_name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Amount Received (₹) *</span>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.amount ?? ""}
                  onChange={(e) => setField("amount", e.target.value)}
                  placeholder="e.g. 25000"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Payment Mode</span>
                <select
                  value={form.payment_mode ?? "Cash"}
                  onChange={(e) => setField("payment_mode", e.target.value)}
                  className={INPUT_CLS}
                >
                  {paymentModes.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Received By</span>
                <select
                  value={form.received_by ?? "Manager"}
                  onChange={(e) => setField("received_by", e.target.value)}
                  className={INPUT_CLS}
                >
                  {partners.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Reference / Cheque No.</span>
                <input
                  value={form.reference_no ?? ""}
                  onChange={(e) => setField("reference_no", e.target.value)}
                  placeholder="UTR / Cheque #"
                  className={INPUT_CLS}
                />
              </label>
              <label className="sm:col-span-2">
                <span className={LABEL_CLS}>Notes</span>
                <input
                  value={form.notes ?? ""}
                  onChange={(e) => setField("notes", e.target.value)}
                  placeholder="Optional payment remarks"
                  className={INPUT_CLS}
                />
              </label>
            </div>
          )}

          {entity === "expense" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className={LABEL_CLS}>Date *</span>
                <input
                  type="date"
                  required
                  value={form.date ?? ""}
                  onChange={(e) => setField("date", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Site / Project (Blank = Shared/General)</span>
                <select
                  value={form.site_name ?? ""}
                  onChange={(e) => setField("site_name", e.target.value)}
                  className={INPUT_CLS}
                >
                  <option value="">Shared / General Business</option>
                  {state.sites.map((s) => (
                    <option key={s.id} value={s.site_name}>
                      {s.site_name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Category *</span>
                <select
                  required
                  value={form.category ?? "Labour Wages"}
                  onChange={(e) => setField("category", e.target.value)}
                  className={INPUT_CLS}
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Amount (₹) *</span>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.amount ?? ""}
                  onChange={(e) => setField("amount", e.target.value)}
                  placeholder="e.g. 3500"
                  className={INPUT_CLS}
                />
              </label>
              <label className="sm:col-span-2">
                <span className={LABEL_CLS}>Description</span>
                <input
                  value={form.description ?? ""}
                  onChange={(e) => setField("description", e.target.value)}
                  placeholder="What was purchased or paid for?"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Payment Mode</span>
                <select
                  value={form.payment_mode ?? "Cash"}
                  onChange={(e) => setField("payment_mode", e.target.value)}
                  className={INPUT_CLS}
                >
                  {paymentModes.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Paid By</span>
                <select
                  value={form.paid_by ?? "Manager"}
                  onChange={(e) => setField("paid_by", e.target.value)}
                  className={INPUT_CLS}
                >
                  {partners.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Vendor / Labour Name</span>
                <input
                  value={form.vendor_labour_name ?? ""}
                  onChange={(e) => setField("vendor_labour_name", e.target.value)}
                  placeholder="Supplier or worker name"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Notes</span>
                <input
                  value={form.notes ?? ""}
                  onChange={(e) => setField("notes", e.target.value)}
                  placeholder="Optional notes"
                  className={INPUT_CLS}
                />
              </label>
            </div>
          )}

          {entity === "loan" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className={LABEL_CLS}>Loan ID *</span>
                <input
                  required
                  value={form.loan_id ?? ""}
                  onChange={(e) => setField("loan_id", e.target.value)}
                  placeholder="e.g. L011"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Lender / Source *</span>
                <input
                  required
                  value={form.lender ?? ""}
                  onChange={(e) => setField("lender", e.target.value)}
                  placeholder="Lender name"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Loan Type</span>
                <select
                  value={form.loan_type ?? "Private Loan"}
                  onChange={(e) => setField("loan_type", e.target.value)}
                  className={INPUT_CLS}
                >
                  {loanTypes.map((lt) => (
                    <option key={lt} value={lt}>
                      {lt}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Amount Taken (₹) *</span>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.amount_taken ?? ""}
                  onChange={(e) => setField("amount_taken", e.target.value)}
                  placeholder="100000"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Date Taken</span>
                <input
                  type="date"
                  value={form.date_taken ?? ""}
                  onChange={(e) => setField("date_taken", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Interest Rate (% p.a. / month)</span>
                <input
                  type="number"
                  step="0.1"
                  value={form.interest_rate ?? "0"}
                  onChange={(e) => setField("interest_rate", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label className="sm:col-span-2">
                <span className={LABEL_CLS}>Notes</span>
                <input
                  value={form.notes ?? ""}
                  onChange={(e) => setField("notes", e.target.value)}
                  placeholder="EMI terms or agreement details"
                  className={INPUT_CLS}
                />
              </label>
            </div>
          )}

          {entity === "loan_repayment" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className={LABEL_CLS}>Date *</span>
                <input
                  type="date"
                  required
                  value={form.date ?? ""}
                  onChange={(e) => setField("date", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Loan *</span>
                <select
                  required
                  value={form.loan_id ?? ""}
                  onChange={(e) => setField("loan_id", e.target.value)}
                  className={INPUT_CLS}
                >
                  <option value="" disabled>
                    Select Loan
                  </option>
                  {computedLoans.map((l) => (
                    <option key={l.id} value={l.loan_id}>
                      {l.loan_id} — {l.lender} (Rem: {formatINR(l.outstandingBalance)})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Amount Paid (₹) *</span>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.amount_paid ?? ""}
                  onChange={(e) => setField("amount_paid", e.target.value)}
                  placeholder="8274"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Paid By</span>
                <select
                  value={form.paid_by ?? "Investor"}
                  onChange={(e) => setField("paid_by", e.target.value)}
                  className={INPUT_CLS}
                >
                  {partners.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Payment Mode</span>
                <select
                  value={form.payment_mode ?? "UPI"}
                  onChange={(e) => setField("payment_mode", e.target.value)}
                  className={INPUT_CLS}
                >
                  {paymentModes.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Notes</span>
                <input
                  value={form.notes ?? ""}
                  onChange={(e) => setField("notes", e.target.value)}
                  placeholder="Optional note"
                  className={INPUT_CLS}
                />
              </label>
            </div>
          )}

          {entity === "partner_ledger" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className={LABEL_CLS}>Date *</span>
                <input
                  type="date"
                  required
                  value={form.date ?? ""}
                  onChange={(e) => setField("date", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Partner *</span>
                <select
                  value={form.partner ?? "Investor"}
                  onChange={(e) => setField("partner", e.target.value)}
                  className={INPUT_CLS}
                >
                  {partners.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Transaction Type *</span>
                <select
                  value={form.transaction_type ?? "Capital Introduced"}
                  onChange={(e) => setField("transaction_type", e.target.value)}
                  className={INPUT_CLS}
                >
                  {ledgerTypes.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Amount (₹) *</span>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.amount ?? ""}
                  onChange={(e) => setField("amount", e.target.value)}
                  placeholder="50000"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Payment Mode</span>
                <select
                  value={form.payment_mode ?? "Cash"}
                  onChange={(e) => setField("payment_mode", e.target.value)}
                  className={INPUT_CLS}
                >
                  {paymentModes.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Notes</span>
                <input
                  value={form.notes ?? ""}
                  onChange={(e) => setField("notes", e.target.value)}
                  placeholder="Source / Remarks"
                  className={INPUT_CLS}
                />
              </label>
            </div>
          )}

          {entity === "fund_transfer" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className={LABEL_CLS}>Date</span>
                <input
                  type="date"
                  value={form.date ?? ""}
                  onChange={(e) => setField("date", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Amount (₹) *</span>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.amount ?? ""}
                  onChange={(e) => setField("amount", e.target.value)}
                  placeholder="5000"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>From Partner *</span>
                <select
                  value={form.from_partner ?? "Investor"}
                  onChange={(e) => setField("from_partner", e.target.value)}
                  className={INPUT_CLS}
                >
                  {partners.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>To Partner *</span>
                <select
                  value={form.to_partner ?? "Manager"}
                  onChange={(e) => setField("to_partner", e.target.value)}
                  className={INPUT_CLS}
                >
                  {partners.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Payment Mode</span>
                <select
                  value={form.payment_mode ?? "Cash"}
                  onChange={(e) => setField("payment_mode", e.target.value)}
                  className={INPUT_CLS}
                >
                  {paymentModes.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Notes</span>
                <input
                  value={form.notes ?? ""}
                  onChange={(e) => setField("notes", e.target.value)}
                  placeholder="Purpose of transfer"
                  className={INPUT_CLS}
                />
              </label>
            </div>
          )}

          {entity === "labour_attendance" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className={LABEL_CLS}>Worker *</span>
                <select
                  required
                  value={form.worker_id ?? ""}
                  onChange={(e) => setField("worker_id", e.target.value)}
                  className={INPUT_CLS}
                >
                  <option value="" disabled>
                    Select Worker
                  </option>
                  {state.labour_workers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.s_no ? `#${w.s_no} ` : ""}
                      {w.name} ({w.designation || "Worker"} — {formatINR(w.daily_rate)}/day)
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Work Date *</span>
                <input
                  type="date"
                  required
                  value={form.work_date ?? ""}
                  onChange={(e) => setField("work_date", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Hours Worked (8 = 1 Day, &gt;8 = OT)</span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="24"
                  value={form.hours_worked ?? "0"}
                  onChange={(e) => setField("hours_worked", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Cash Advance Taken (₹)</span>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={form.advance_taken ?? "0"}
                  onChange={(e) => setField("advance_taken", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <p className="sm:col-span-2 text-xs text-zinc-400">
                Upserts directly into <code className="text-[#EAB308]">labour_attendance</code> for
                the chosen worker & date. Set both to 0 to clear an entry.
              </p>
            </div>
          )}

          {entity === "labour_worker" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className={LABEL_CLS}>S. No.</span>
                <input
                  type="number"
                  value={form.s_no ?? ""}
                  onChange={(e) => setField("s_no", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Worker Name *</span>
                <input
                  required
                  value={form.name ?? ""}
                  onChange={(e) => setField("name", e.target.value)}
                  placeholder="e.g. Nitish Kumar"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Designation</span>
                <input
                  value={form.designation ?? ""}
                  onChange={(e) => setField("designation", e.target.value)}
                  placeholder="Mistri / Helper"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Daily Rate (₹ for 8 hrs) *</span>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.daily_rate ?? "500"}
                  onChange={(e) => setField("daily_rate", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
            </div>
          )}

          {entity === "rambol_expense" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className={LABEL_CLS}>Date</span>
                <input
                  type="date"
                  value={form.date ?? ""}
                  onChange={(e) => setField("date", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>By Whom</span>
                <select
                  value={form.by_whom ?? "Manager"}
                  onChange={(e) => setField("by_whom", e.target.value)}
                  className={INPUT_CLS}
                >
                  <option value="">— Unspecified —</option>
                  {partners.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
              <label className="sm:col-span-2">
                <span className={LABEL_CLS}>Description</span>
                <input
                  value={form.description ?? ""}
                  onChange={(e) => setField("description", e.target.value)}
                  placeholder="Particulars"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Receipts / Cash In (₹)</span>
                <input
                  type="number"
                  step="any"
                  value={form.receipts ?? "0"}
                  onChange={(e) => setField("receipts", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Expenses / Cash Out (₹)</span>
                <input
                  type="number"
                  step="any"
                  value={form.expenses ?? "0"}
                  onChange={(e) => setField("expenses", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Ledger Sort Order</span>
                <input
                  type="number"
                  value={form.sort_order ?? ""}
                  onChange={(e) => setField("sort_order", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
            </div>
          )}

          {entity === "other_received" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className={LABEL_CLS}>Date</span>
                <input
                  type="date"
                  value={form.date ?? ""}
                  onChange={(e) => setField("date", e.target.value)}
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Source *</span>
                <input
                  required
                  value={form.source ?? ""}
                  onChange={(e) => setField("source", e.target.value)}
                  placeholder="e.g. Home / Rambol"
                  className={INPUT_CLS}
                />
              </label>
              <label className="sm:col-span-2">
                <span className={LABEL_CLS}>Amount (₹) *</span>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.amount ?? ""}
                  onChange={(e) => setField("amount", e.target.value)}
                  placeholder="10000"
                  className={INPUT_CLS}
                />
              </label>
            </div>
          )}

          {entity === "party_balance" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className={LABEL_CLS}>Party / Worker Name *</span>
                <input
                  required
                  value={form.name ?? ""}
                  onChange={(e) => setField("name", e.target.value)}
                  placeholder="e.g. Nitish / Fudin"
                  className={INPUT_CLS}
                />
              </label>
              <label>
                <span className={LABEL_CLS}>Balance Amount (₹) *</span>
                <input
                  type="number"
                  step="any"
                  required
                  value={form.amount ?? ""}
                  onChange={(e) => setField("amount", e.target.value)}
                  placeholder="e.g. 12905 or -1840"
                  className={INPUT_CLS}
                />
              </label>
              <label className="sm:col-span-2">
                <span className={LABEL_CLS}>Notes / Calculation Breakdown</span>
                <input
                  value={form.notes ?? ""}
                  onChange={(e) => setField("notes", e.target.value)}
                  placeholder="Optional breakdown notes"
                  className={INPUT_CLS}
                />
              </label>
            </div>
          )}

          {entity === "setting_option" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className={LABEL_CLS}>Dropdown List Type *</span>
                <select
                  value={form.list_type ?? "expense_category"}
                  onChange={(e) => setField("list_type", e.target.value)}
                  className={INPUT_CLS}
                >
                  <option value="expense_category">Expense Category</option>
                  <option value="payment_mode">Payment Mode</option>
                  <option value="partner">Partner</option>
                  <option value="site_status">Site Status</option>
                  <option value="loan_type">Loan Type</option>
                  <option value="ledger_txn_type">Ledger Txn Type</option>
                </select>
              </label>
              <label>
                <span className={LABEL_CLS}>Option Value *</span>
                <input
                  required
                  value={form.value ?? ""}
                  onChange={(e) => setField("value", e.target.value)}
                  placeholder="New dropdown value"
                  className={INPUT_CLS}
                />
              </label>
              {form.list_type === "expense_category" && (
                <label className="sm:col-span-2 flex items-center gap-3 rounded-xl border border-white/10 bg-[#0B0B0D] px-4 py-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.deduct_from_profit)}
                    onChange={(e) => setField("deduct_from_profit", e.target.checked)}
                    className="h-4 w-4 accent-[#EAB308]"
                  />
                  <div>
                    <p className="text-sm font-medium text-zinc-100">
                      Deduct from Operating Profit (Running Expense)
                    </p>
                    <p className="text-xs text-zinc-400">
                      Uncheck for capital/asset purchases (e.g., Shuttering Material - Purchase,
                      Equipment Purchase).
                    </p>
                  </div>
                </label>
              )}
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 w-full rounded-xl border border-white/12 px-4 py-2.5 text-sm font-medium text-zinc-300 hover:bg-white/5 sm:w-auto touch-manipulation"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#EAB308] px-5 py-2.5 text-sm font-semibold text-black shadow-lg shadow-[#EAB308]/20 transition hover:bg-[#FACC15] disabled:opacity-60 sm:w-auto touch-manipulation"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {isEditing ? "Save Changes" : "Create Entry"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ConfirmDeleteModal({
  item,
  onCancel,
  onConfirm,
}: {
  item: { label: string; onConfirm: () => Promise<void> } | null;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-t-3xl border border-rose-500/30 bg-[#141418] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-500/15 text-rose-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-zinc-100">
              Confirm Deletion
            </h3>
            <p className="mt-1 break-words text-sm text-zinc-400">
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold text-zinc-200">{item.label}</span> from
              Supabase?
            </p>
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="min-h-11 w-full rounded-xl border border-white/12 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-white/5 sm:w-auto touch-manipulation"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
              } finally {
                setBusy(false);
              }
            }}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-60 sm:w-auto touch-manipulation"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Delete Permanently
          </button>
        </div>
      </div>
    </div>
  );
}
