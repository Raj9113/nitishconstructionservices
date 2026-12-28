import * as XLSX from "xlsx";
import { computeAnalytics, computeLabourMonth } from "./calculations";
import { todayIso } from "./format";
import type { NcsDatabaseState } from "./types";

export function exportNcsWorkbook(state: NcsDatabaseState, selectedLabourMonth = "2026-09") {
  const analytics = computeAnalytics(state);
  const labour = computeLabourMonth(state, selectedLabourMonth);
  const wb = XLSX.utils.book_new();

  // 1. Dashboard
  const dashAoA = [
    ["Nitish Construction Services — Executive Dashboard"],
    [`Exported on ${todayIso()}`],
    [],
    ["CASH POSITION", "Amount (INR)"],
    ["Total Received (all time)", analytics.dashboard.totalReceived],
    ["Total Expenses Paid (all time)", analytics.dashboard.totalExpenses],
    ["Net Cash Profit (Received - Expenses)", analytics.dashboard.netCashProfit],
    ["Total Loans Outstanding", analytics.dashboard.totalLoansOutstanding],
    ["Current Cash Balance (Cash Flow)", analytics.dashboard.currentCashBalance],
    [],
    ["BUSINESS PROFITABILITY (Contract Basis)", "Amount (INR)"],
    ["Total Contract Value (all sites)", analytics.dashboard.totalContractValue],
    ["Total Business Expenses (all)", analytics.dashboard.totalExpenses],
    ["Site-Tagged Expenses", analytics.dashboard.siteTaggedExpenses],
    ["Untagged / Shared Expenses", analytics.dashboard.untaggedSharedExpenses],
    ["Total Receivable (Contract - Received)", analytics.dashboard.totalReceivable],
    ["Net Business Profit (Contract - Total Expenses)", analytics.dashboard.netBusinessProfit],
    ["Investor Share (50%)", analytics.dashboard.investorBusinessShare50],
    ["Manager Share (50%)", analytics.dashboard.managerBusinessShare50],
    [],
    ["EXPENSE BREAKDOWN BY CATEGORY", "Paid by Investor", "Paid by Manager", "Total (INR)"],
    ...analytics.partnerTracker.categoryBreakdown.map((c) => [
      c.category,
      c.paidByInvestor,
      c.paidByManager,
      c.total,
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(dashAoA), "Dashboard");

  // 2. Sites
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.sites.map((s) => ({
        "Site Name": s.site_name,
        "Client Name": s.client_name ?? "",
        Location: s.location ?? "",
        "Contract Value (INR)": s.contract_value,
        "Start Date": s.start_date ?? "",
        "Expected Completion": s.expected_completion ?? "",
        "Actual Completion": s.actual_completion ?? "",
        Status: s.status,
        Notes: s.notes ?? "",
      }))
    ),
    "Sites"
  );

  // 3. Receipts
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.receipts.map((r) => ({
        Date: r.date,
        "Site / Project": r.site_name ?? "",
        "Amount (INR)": r.amount,
        "Payment Mode": r.payment_mode ?? "",
        "Received By": r.received_by ?? "",
        "Reference / Cheque No.": r.reference_no ?? "",
        Notes: r.notes ?? "",
      }))
    ),
    "Receipts"
  );

  // 4. Expenses
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.expenses.map((e) => ({
        Date: e.date,
        "Site / Project": e.site_name ?? "",
        Category: e.category,
        Description: e.description ?? "",
        "Amount (INR)": e.amount,
        "Payment Mode": e.payment_mode ?? "",
        "Paid By": e.paid_by ?? "",
        "Vendor / Labour Name": e.vendor_labour_name ?? "",
        Notes: e.notes ?? "",
      }))
    ),
    "Expenses"
  );

  // 5. Site P&L
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      analytics.sitePnl.rows.map((r) => ({
        "Site / Project": r.siteName,
        "Contract Value (INR)": r.contractValue,
        "Total Received (INR)": r.totalReceived,
        "Total Expenses (Tagged)": r.totalExpenses,
        "Balance Receivable (INR)": r.balanceReceivable,
        "Profit / Loss (INR)": r.profitLoss,
        "Investor Share 50%": r.investorShare50,
        "Manager Share 50%": r.managerShare50,
        Status: r.status,
      }))
    ),
    "Site P&L"
  );

  // 6. Cash Flow
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      analytics.cashFlow.rows.map((r) => ({
        Month: r.monthLabel,
        "Opening Balance": r.openingBalance,
        Receipts: r.receipts,
        Expenses: r.expenses,
        "Loans Received": r.loansReceived,
        "Loans Repaid": r.loansRepaid,
        "Net Cash Flow": r.netCashFlow,
        "Closing Balance": r.closingBalance,
      }))
    ),
    "Cash Flow"
  );

  // 7. Loans
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      analytics.loans.rows.map((l) => ({
        "Loan ID": l.loan_id,
        "Lender / Source": l.lender,
        Type: l.loan_type ?? "",
        "Amount Taken (INR)": l.amount_taken,
        "Date Taken": l.date_taken ?? "",
        "Interest Rate (%)": l.interest_rate,
        "Repaid Till Date": l.repaidTillDate,
        "Outstanding Balance": l.outstandingBalance,
        Status: l.status,
        Notes: l.notes ?? "",
      }))
    ),
    "Loans"
  );

  // 8. Loan Repayments
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.loan_repayments.map((lr) => ({
        Date: lr.date,
        "Loan ID": lr.loan_id,
        "Amount Paid (INR)": lr.amount_paid,
        "Paid By": lr.paid_by ?? "",
        "Payment Mode": lr.payment_mode ?? "",
        Notes: lr.notes ?? "",
      }))
    ),
    "Loan Repayments"
  );

  // 9. Partner Ledger
  const plAoA = [
    ["Partner Ledger — 50-50 Summary"],
    ["Total Business Profit", analytics.partnerLedger.totalBusinessProfit],
    [],
    ["Partner", "Capital Introduced", "Drawings", "Profit Share 50%", "Net Position"],
    ...analytics.partnerLedger.summaries.map((s) => [
      s.partner,
      s.capitalIntroduced,
      s.drawings,
      s.profitShare50,
      s.netPosition,
    ]),
    [],
    ["Date", "Partner", "Transaction Type", "Amount (INR)", "Payment Mode", "Notes"],
    ...state.partner_ledger.map((p) => [
      p.date,
      p.partner,
      p.transaction_type,
      p.amount,
      p.payment_mode ?? "",
      p.notes ?? "",
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(plAoA), "Partner Ledger");

  // 10. Partner Expense Tracker (Sheet2)
  const pt = analytics.partnerTracker;
  const ptAoA = [
    ["Partner Expense Tracker (Sheet2)"],
    [],
    ["1. PROFIT & MANAGER SHARE", "Amount (INR)"],
    ["Total Client Receipts", pt.totalClientReceipts],
    ["Less: Running Expenses", pt.runningExpensesTotal],
    ["NET OPERATING PROFIT", pt.netOperatingProfit],
    ["Manager Profit Share %", `${pt.managerSharePct}%`],
    ["Investor Profit Share", pt.investorOperatingProfitShare],
    ["Manager Profit Share", pt.managerOperatingProfitShare],
    ["Less: Manager Drawings", pt.managerDrawings],
    ["MANAGER PROFIT BALANCE PAYABLE", pt.managerProfitBalancePayable],
    [],
    ["2. INVESTOR MONEY PUT INTO BUSINESS", "Amount (INR)"],
    ["Direct Expenses Paid by Investor", pt.expensesPaidByInvestor],
    ["Loan Repayments Paid by Investor", pt.loanRepaymentsByInvestor],
    ["Cash Given to Manager", pt.cashGivenToManager],
    ["TOTAL INVESTED", pt.totalInvestedByInvestor],
    ["Less: Client Receipts Collected by Investor", pt.receiptsCollectedByInvestor],
    ["Less: Cash Returned by Manager", pt.cashReturnedByManager],
    ["Less: Investor Drawings", pt.investorDrawings],
    ["NET INVESTMENT OUTSTANDING", pt.netInvestmentOutstanding],
    ["Memo: Material & Equipment Assets", pt.assetMaterialExpensesTotal],
    ["Memo: Capital Introduced", pt.investorCapitalIntroduced],
    [],
    ["3. CASH WITH MANAGER", "Amount (INR)"],
    ["Receipts Collected by Manager", pt.receiptsCollectedByManager],
    ["Cash Received from Investor", pt.cashGivenToManager],
    ["TOTAL CASH RECEIVED", pt.totalCashReceivedByManager],
    ["Less: Expenses Paid by Manager", pt.expensesPaidByManager],
    ["Less: Cash Returned to Investor", pt.cashReturnedByManager],
    ["Less: Profit Taken by Manager", pt.managerDrawings],
    ["CASH BALANCE WITH MANAGER", pt.cashBalanceWithManager],
    [],
    ["FUND TRANSFER LOG"],
    ["Date", "From", "To", "Amount (INR)", "Payment Mode", "Notes"],
    ...state.fund_transfers.map((f) => [
      f.date ?? "",
      f.from_partner,
      f.to_partner,
      f.amount,
      f.payment_mode ?? "",
      f.notes ?? "",
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(ptAoA), "Sheet2");

  // 11. Labour Wages (Selected Month Summary + All Raw Attendance)
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      labour.workers.map((w) => ({
        "S No": w.sNo,
        Name: w.name,
        Designation: w.designation ?? "",
        "Daily Rate": w.dailyRate,
        Month: selectedLabourMonth,
        "Present Days": w.presentDays,
        "OT Hours": w.otHours,
        "Wages Earned": w.wagesEarned,
        "Advance Taken": w.advanceTaken,
        "Net Payable": w.netPayable,
      }))
    ),
    "Labour Wages"
  );

  // 12. Rambol expenses
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      analytics.rambol.rows.map((r) => ({
        DATE: r.date ?? "",
        DESCRIPTION: r.description ?? "",
        "By Whom": r.by_whom ?? "",
        RECEIPTS: r.receipts,
        EXPENSES: r.expenses,
        "CASH ROLLING": r.cashRolling,
      }))
    ),
    "Rambol expenses"
  );

  // 13. Other Received Amount
  const otherAoA = [
    ["OTHER RECEIVED", "", "", "", "PARTY / WORKER BALANCES", "", ""],
    ["Date", "Source", "Amount (INR)", "", "Name", "Amount (INR)", "Notes"],
  ];
  const maxLen = Math.max(state.other_received.length, state.party_balances.length);
  for (let i = 0; i < maxLen; i++) {
    const o = state.other_received[i];
    const p = state.party_balances[i];
    otherAoA.push([
      o?.date ?? "",
      o?.source ?? "",
      o ? String(o.amount) : "",
      "",
      p?.name ?? "",
      p ? String(p.amount) : "",
      p?.notes ?? "",
    ]);
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(otherAoA), "Other Received Amount");

  // 14. Settings
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      state.settings_options.map((s) => ({
        "List Type": s.list_type,
        Value: s.value,
        "Deduct From Profit": s.deduct_from_profit ? "Yes" : "No",
      }))
    ),
    "Settings"
  );

  XLSX.writeFile(wb, `NCS_Account_Backup_${todayIso()}.xlsx`);
}
