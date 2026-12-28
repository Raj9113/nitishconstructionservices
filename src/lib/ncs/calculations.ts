import {
  addMonthsToKey,
  daysInMonth,
  formatMonthKey,
  formatMonthLabel,
} from "./format";
import type {
  LoanRow,
  NcsDatabaseState,
  RambolExpenseRow,
  SettingsListType,
} from "./types";

export interface SitePnlItem {
  siteId: string;
  siteName: string;
  clientName: string | null;
  location: string | null;
  contractValue: number;
  totalReceived: number;
  totalExpenses: number;
  balanceReceivable: number;
  profitLoss: number;
  investorShare50: number;
  managerShare50: number;
  status: string;
}

export interface MonthlyCashFlowItem {
  monthKey: string;
  monthLabel: string;
  openingBalance: number;
  receipts: number;
  expenses: number;
  loansReceived: number;
  loansRepaid: number;
  netCashFlow: number;
  closingBalance: number;
  hasActivity: boolean;
}

export interface ComputedLoanItem extends LoanRow {
  repaidTillDate: number;
  outstandingBalance: number;
  status: "Active" | "Closed";
  repaidPct: number;
}

export interface PartnerSummaryItem {
  partner: string;
  capitalIntroduced: number;
  drawings: number;
  profitShare50: number;
  netPosition: number;
}

export interface CategorySpendItem {
  category: string;
  optionId: string | null;
  deductFromProfit: boolean;
  paidByInvestor: number;
  paidByManager: number;
  paidByUntagged: number;
  total: number;
}

export interface MonthlyPartnerExpenseItem {
  monthKey: string;
  monthLabel: string;
  runningExpenses: number;
  paidByInvestor: number;
  paidByManager: number;
  total: number;
}

export interface WorkerMonthlyWageItem {
  workerId: string;
  sNo: number;
  name: string;
  designation: string | null;
  dailyRate: number;
  presentDays: number;
  otHours: number;
  totalHours: number;
  wagesEarned: number;
  advanceTaken: number;
  netPayable: number;
  dailyMap: Record<number, { id?: string; hours: number; advance: number; workDate: string }>;
}

export interface RambolComputedRow extends RambolExpenseRow {
  cashRolling: number;
}

export function getDropdownList(
  state: NcsDatabaseState,
  listType: SettingsListType
): string[] {
  return state.settings_options
    .filter((o) => o.list_type === listType)
    .map((o) => o.value);
}

export function suggestNextLoanId(loans: LoanRow[]): string {
  let maxNum = 0;
  for (const l of loans) {
    const m = l.loan_id.match(/(\d+)/);
    if (m) {
      const n = Number(m[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `L${String(maxNum + 1).padStart(3, "0")}`;
}

export function computeAnalytics(state: NcsDatabaseState) {
  const num = (v: unknown) => {
    const n = Number(v ?? 0);
    return Number.isFinite(n) ? n : 0;
  };

  // --------------------------------------------------------------------------
  // 1. Settings & Category Deduction Map
  // --------------------------------------------------------------------------
  const categoryOptionMap = new Map<string, { id: string; deduct: boolean }>();
  for (const opt of state.settings_options) {
    if (opt.list_type === "expense_category") {
      categoryOptionMap.set(opt.value, {
        id: opt.id,
        deduct: opt.deduct_from_profit !== false,
      });
    }
  }

  const isRunningCategory = (cat: string) => {
    const found = categoryOptionMap.get(cat);
    if (found) return found.deduct;
    return cat !== "Shuttering Material - Purchase" && cat !== "Equipment Purchase";
  };

  // --------------------------------------------------------------------------
  // 2. Site P&L (Contract Basis)
  // --------------------------------------------------------------------------
  const receiptsBySite = new Map<string, number>();
  let totalReceived = 0;
  for (const r of state.receipts) {
    const amt = num(r.amount);
    totalReceived += amt;
    if (r.site_name) {
      receiptsBySite.set(r.site_name, (receiptsBySite.get(r.site_name) ?? 0) + amt);
    }
  }

  const expensesBySite = new Map<string, number>();
  let totalExpenses = 0;
  let siteTaggedExpenses = 0;
  let untaggedSharedExpenses = 0;

  const knownSiteNames = new Set(state.sites.map((s) => s.site_name));

  for (const e of state.expenses) {
    const amt = num(e.amount);
    totalExpenses += amt;
    if (e.site_name && e.site_name.trim() !== "") {
      const sName = e.site_name.trim();
      expensesBySite.set(sName, (expensesBySite.get(sName) ?? 0) + amt);
      if (knownSiteNames.has(sName)) {
        siteTaggedExpenses += amt;
      } else {
        // Tagged to a site name not in sites table yet -> still site-tagged
        siteTaggedExpenses += amt;
      }
    } else {
      untaggedSharedExpenses += amt;
    }
  }

  const sitePnlRows: SitePnlItem[] = state.sites.map((s) => {
    const contractValue = num(s.contract_value);
    const rec = receiptsBySite.get(s.site_name) ?? 0;
    const exp = expensesBySite.get(s.site_name) ?? 0;
    const balanceReceivable = contractValue - rec;
    const profitLoss = contractValue - exp;
    return {
      siteId: s.id,
      siteName: s.site_name,
      clientName: s.client_name,
      location: s.location,
      contractValue,
      totalReceived: rec,
      totalExpenses: exp,
      balanceReceivable,
      profitLoss,
      investorShare50: profitLoss * 0.5,
      managerShare50: profitLoss * 0.5,
      status: s.status || "Ongoing",
    };
  });

  const totalContractValue = sitePnlRows.reduce((a, r) => a + r.contractValue, 0);
  const totalReceivable = sitePnlRows.reduce((a, r) => a + r.balanceReceivable, 0);
  const totalTaggedProfit = sitePnlRows.reduce((a, r) => a + r.profitLoss, 0);
  const netBusinessProfit = totalContractValue - totalExpenses;
  const investorBusinessShare50 = netBusinessProfit * 0.5;
  const managerBusinessShare50 = netBusinessProfit * 0.5;

  // --------------------------------------------------------------------------
  // 3. Loans & Loan Repayments
  // --------------------------------------------------------------------------
  const repaidByLoan = new Map<string, number>();
  let totalLoansRepaid = 0;
  for (const rep of state.loan_repayments) {
    const amt = num(rep.amount_paid);
    totalLoansRepaid += amt;
    repaidByLoan.set(rep.loan_id, (repaidByLoan.get(rep.loan_id) ?? 0) + amt);
  }

  const computedLoans: ComputedLoanItem[] = state.loans.map((l) => {
    const taken = num(l.amount_taken);
    const repaid = repaidByLoan.get(l.loan_id) ?? 0;
    const outstanding = taken - repaid;
    const repaidPct = taken > 0 ? Math.min(100, Math.round((repaid / taken) * 1000) / 10) : 100;
    return {
      ...l,
      amount_taken: taken,
      interest_rate: num(l.interest_rate),
      repaidTillDate: repaid,
      outstandingBalance: outstanding,
      status: outstanding <= 0.005 ? "Closed" : "Active",
      repaidPct,
    };
  });

  const totalLoansBorrowed = computedLoans.reduce((a, l) => a + l.amount_taken, 0);
  const totalLoansOutstanding = computedLoans.reduce((a, l) => a + l.outstandingBalance, 0);

  // --------------------------------------------------------------------------
  // 4. Monthly Cash Flow Statement
  // --------------------------------------------------------------------------
  const startMonthRaw = state.app_config.cash_flow_start_month || "2026-04-01";
  const startMonthKey = formatMonthKey(startMonthRaw) || "2026-04";
  const openingCashBalance = num(state.app_config.opening_cash_balance || "0");

  const monthReceipts = new Map<string, number>();
  const monthExpenses = new Map<string, number>();
  const monthLoansIn = new Map<string, number>();
  const monthLoansOut = new Map<string, number>();
  let maxActiveMonth = startMonthKey;

  const trackMax = (mk: string | null) => {
    if (mk && mk > maxActiveMonth) maxActiveMonth = mk;
  };

  for (const r of state.receipts) {
    const mk = formatMonthKey(r.date);
    if (mk) {
      monthReceipts.set(mk, (monthReceipts.get(mk) ?? 0) + num(r.amount));
      trackMax(mk);
    }
  }
  for (const e of state.expenses) {
    const mk = formatMonthKey(e.date);
    if (mk) {
      monthExpenses.set(mk, (monthExpenses.get(mk) ?? 0) + num(e.amount));
      trackMax(mk);
    }
  }
  for (const l of state.loans) {
    const mk = formatMonthKey(l.date_taken);
    if (mk) {
      monthLoansIn.set(mk, (monthLoansIn.get(mk) ?? 0) + num(l.amount_taken));
      trackMax(mk);
    }
  }
  for (const lr of state.loan_repayments) {
    const mk = formatMonthKey(lr.date);
    if (mk) {
      monthLoansOut.set(mk, (monthLoansOut.get(mk) ?? 0) + num(lr.amount_paid));
      trackMax(mk);
    }
  }

  // Generate at least 18 months from startMonthKey, extending past maxActiveMonth + 3
  const cashFlowRows: MonthlyCashFlowItem[] = [];
  let runningOpen = openingCashBalance;
  let currentKey = startMonthKey;
  const minEndKey = addMonthsToKey(startMonthKey, 17);
  const targetEndKey = maxActiveMonth > minEndKey ? addMonthsToKey(maxActiveMonth, 2) : minEndKey;

  let guard = 0;
  while (currentKey <= targetEndKey && guard < 120) {
    const rec = monthReceipts.get(currentKey) ?? 0;
    const exp = monthExpenses.get(currentKey) ?? 0;
    const lIn = monthLoansIn.get(currentKey) ?? 0;
    const lOut = monthLoansOut.get(currentKey) ?? 0;
    const net = rec - exp + lIn - lOut;
    const close = runningOpen + net;
    const hasActivity = rec !== 0 || exp !== 0 || lIn !== 0 || lOut !== 0;

    cashFlowRows.push({
      monthKey: currentKey,
      monthLabel: formatMonthLabel(currentKey),
      openingBalance: runningOpen,
      receipts: rec,
      expenses: exp,
      loansReceived: lIn,
      loansRepaid: lOut,
      netCashFlow: net,
      closingBalance: close,
      hasActivity,
    });

    runningOpen = close;
    currentKey = addMonthsToKey(currentKey, 1);
    guard++;
  }

  // Latest closing balance (matches Cash Flow current month closing balance)
  const currentCashBalance =
    cashFlowRows.length > 0
      ? cashFlowRows[cashFlowRows.length - 1].closingBalance
      : openingCashBalance;

  const netCashProfit = totalReceived - totalExpenses;

  // --------------------------------------------------------------------------
  // 5. Partner Ledger (50-50 Contract Basis Summary)
  // --------------------------------------------------------------------------
  const partnerNames = Array.from(
    new Set([
      "Investor",
      "Manager",
      ...getDropdownList(state, "partner"),
      ...state.partner_ledger.map((p) => p.partner),
    ])
  );

  const partnerSummaries: PartnerSummaryItem[] = partnerNames.map((pName) => {
    let cap = 0;
    let draw = 0;
    for (const row of state.partner_ledger) {
      if (row.partner === pName) {
        if (row.transaction_type === "Capital Introduced") cap += num(row.amount);
        else if (row.transaction_type === "Drawing") draw += num(row.amount);
      }
    }
    const share =
      pName === "Investor" || pName === "Manager" ? netBusinessProfit * 0.5 : 0;
    return {
      partner: pName,
      capitalIntroduced: cap,
      drawings: draw,
      profitShare50: share,
      netPosition: cap - draw + share,
    };
  });

  // --------------------------------------------------------------------------
  // 6. Partner Expense Tracker (Sheet2) & Category Breakdown
  // --------------------------------------------------------------------------
  const allCategoriesOrdered = Array.from(
    new Set([
      ...state.settings_options
        .filter((o) => o.list_type === "expense_category")
        .map((o) => o.value),
      ...state.expenses.map((e) => e.category || "Uncategorised"),
    ])
  );

  const categoryMap = new Map<string, CategorySpendItem>();
  for (const cat of allCategoriesOrdered) {
    const opt = categoryOptionMap.get(cat);
    categoryMap.set(cat, {
      category: cat,
      optionId: opt?.id ?? null,
      deductFromProfit: isRunningCategory(cat),
      paidByInvestor: 0,
      paidByManager: 0,
      paidByUntagged: 0,
      total: 0,
    });
  }

  let runningExpensesTotal = 0;
  let assetMaterialExpensesTotal = 0;
  let expensesPaidByInvestor = 0;
  let expensesPaidByManager = 0;
  let expensesPaidByUntagged = 0;

  // Monthly expenses breakdown for Sheet2
  const partnerMonthlyMap = new Map<string, MonthlyPartnerExpenseItem>();

  for (const e of state.expenses) {
    const amt = num(e.amount);
    const cat = e.category || "Uncategorised";
    const item = categoryMap.get(cat)!;
    item.total += amt;

    if (e.paid_by === "Investor") {
      item.paidByInvestor += amt;
      expensesPaidByInvestor += amt;
    } else if (e.paid_by === "Manager") {
      item.paidByManager += amt;
      expensesPaidByManager += amt;
    } else {
      item.paidByUntagged += amt;
      expensesPaidByUntagged += amt;
    }

    const isRunning = item.deductFromProfit;
    if (isRunning) runningExpensesTotal += amt;
    else assetMaterialExpensesTotal += amt;

    const mk = formatMonthKey(e.date);
    if (mk) {
      const mRow = partnerMonthlyMap.get(mk) ?? {
        monthKey: mk,
        monthLabel: formatMonthLabel(mk),
        runningExpenses: 0,
        paidByInvestor: 0,
        paidByManager: 0,
        total: 0,
      };
      if (isRunning) mRow.runningExpenses += amt;
      if (e.paid_by === "Investor") mRow.paidByInvestor += amt;
      if (e.paid_by === "Manager") mRow.paidByManager += amt;
      mRow.total += amt;
      partnerMonthlyMap.set(mk, mRow);
    }
  }

  const categoryBreakdown = Array.from(categoryMap.values());
  const partnerMonthlyExpenses = Array.from(partnerMonthlyMap.values()).sort((a, b) =>
    a.monthKey.localeCompare(b.monthKey)
  );

  const managerSharePct = num(state.app_config.manager_profit_share_pct ?? "50");
  const netOperatingProfit = totalReceived - runningExpensesTotal;
  const managerOperatingProfitShare = netOperatingProfit * (managerSharePct / 100);
  const investorOperatingProfitShare = netOperatingProfit - managerOperatingProfitShare;

  const managerDrawings =
    partnerSummaries.find((p) => p.partner === "Manager")?.drawings ?? 0;
  const investorDrawings =
    partnerSummaries.find((p) => p.partner === "Investor")?.drawings ?? 0;
  const investorCapitalIntroduced =
    partnerSummaries.find((p) => p.partner === "Investor")?.capitalIntroduced ?? 0;

  const managerProfitBalancePayable = managerOperatingProfitShare - managerDrawings;

  const loanRepaymentsByInvestor = state.loan_repayments
    .filter((r) => r.paid_by === "Investor")
    .reduce((a, r) => a + num(r.amount_paid), 0);
  const loanRepaymentsByManager = state.loan_repayments
    .filter((r) => r.paid_by === "Manager")
    .reduce((a, r) => a + num(r.amount_paid), 0);

  const cashGivenToManager = state.fund_transfers
    .filter((t) => t.from_partner === "Investor" && t.to_partner === "Manager")
    .reduce((a, t) => a + num(t.amount), 0);

  const cashReturnedByManager = state.fund_transfers
    .filter((t) => t.from_partner === "Manager" && t.to_partner === "Investor")
    .reduce((a, t) => a + num(t.amount), 0);

  const receiptsCollectedByInvestor = state.receipts
    .filter((r) => r.received_by === "Investor")
    .reduce((a, r) => a + num(r.amount), 0);

  const receiptsCollectedByManager = state.receipts
    .filter((r) => r.received_by === "Manager")
    .reduce((a, r) => a + num(r.amount), 0);

  const totalInvestedByInvestor =
    expensesPaidByInvestor + loanRepaymentsByInvestor + cashGivenToManager;

  const netInvestmentOutstanding =
    totalInvestedByInvestor -
    receiptsCollectedByInvestor -
    cashReturnedByManager -
    investorDrawings;

  const totalCashReceivedByManager = receiptsCollectedByManager + cashGivenToManager;
  const cashBalanceWithManager =
    totalCashReceivedByManager -
    expensesPaidByManager -
    cashReturnedByManager -
    managerDrawings;

  // --------------------------------------------------------------------------
  // 7. Rambol Rolling Cash Book
  // --------------------------------------------------------------------------
  const sortedRambol = [...state.rambol_expenses].sort((a, b) => {
    const sa = a.sort_order ?? Number.MAX_SAFE_INTEGER;
    const sb = b.sort_order ?? Number.MAX_SAFE_INTEGER;
    if (sa !== sb) return sa - sb;
    return (a.date || "").localeCompare(b.date || "");
  });

  let rolling = 0;
  let rambolTotalReceipts = 0;
  let rambolTotalExpenses = 0;
  const rambolRows: RambolComputedRow[] = sortedRambol.map((row) => {
    const rec = num(row.receipts);
    const exp = num(row.expenses);
    rambolTotalReceipts += rec;
    rambolTotalExpenses += exp;
    rolling += rec - exp;
    return {
      ...row,
      receipts: rec,
      expenses: exp,
      cashRolling: rolling,
    };
  });

  return {
    dashboard: {
      totalReceived,
      totalExpenses,
      netCashProfit,
      totalLoansOutstanding,
      currentCashBalance,
      totalContractValue,
      siteTaggedExpenses,
      untaggedSharedExpenses,
      totalReceivable,
      netBusinessProfit,
      investorBusinessShare50,
      managerBusinessShare50,
    },
    sitePnl: {
      rows: sitePnlRows,
      totalContractValue,
      totalReceived,
      siteTaggedExpenses,
      untaggedSharedExpenses,
      totalReceivable,
      totalTaggedProfit,
    },
    cashFlow: {
      startMonthKey,
      startMonthRaw,
      openingCashBalance,
      rows: cashFlowRows,
      currentCashBalance,
    },
    loans: {
      rows: computedLoans,
      totalLoansBorrowed,
      totalLoansRepaid,
      totalLoansOutstanding,
      loanRepaymentsByInvestor,
      loanRepaymentsByManager,
      activeCount: computedLoans.filter((l) => l.status === "Active").length,
      closedCount: computedLoans.filter((l) => l.status === "Closed").length,
      nextLoanId: suggestNextLoanId(state.loans),
    },
    partnerLedger: {
      totalBusinessProfit: netBusinessProfit,
      summaries: partnerSummaries,
    },
    partnerTracker: {
      totalClientReceipts: totalReceived,
      runningExpensesTotal,
      assetMaterialExpensesTotal,
      netOperatingProfit,
      managerSharePct,
      investorOperatingProfitShare,
      managerOperatingProfitShare,
      managerDrawings,
      managerProfitBalancePayable,
      expensesPaidByInvestor,
      expensesPaidByManager,
      expensesPaidByUntagged,
      loanRepaymentsByInvestor,
      cashGivenToManager,
      totalInvestedByInvestor,
      receiptsCollectedByInvestor,
      cashReturnedByManager,
      investorDrawings,
      netInvestmentOutstanding,
      investorCapitalIntroduced,
      receiptsCollectedByManager,
      totalCashReceivedByManager,
      cashBalanceWithManager,
      categoryBreakdown,
      partnerMonthlyExpenses,
    },
    rambol: {
      rows: rambolRows,
      totalReceipts: rambolTotalReceipts,
      totalExpenses: rambolTotalExpenses,
      currentRollingBalance: rolling,
    },
  };
}

export function computeLabourMonth(
  state: NcsDatabaseState,
  monthKey: string
): {
  monthKey: string;
  daysCount: number;
  workers: WorkerMonthlyWageItem[];
  totals: {
    totalWorkers: number;
    activeWorkers: number;
    presentDays: number;
    otHours: number;
    wagesEarned: number;
    advanceTaken: number;
    netPayable: number;
  };
} {
  const dCount = daysInMonth(monthKey);
  const attendanceByWorker = new Map<string, Map<number, { id: string; hours: number; advance: number; workDate: string }>>();

  for (const att of state.labour_attendance) {
    if (!att.work_date.startsWith(`${monthKey}-`)) continue;
    const day = Number(att.work_date.slice(8, 10));
    if (!day) continue;
    let wMap = attendanceByWorker.get(att.worker_id);
    if (!wMap) {
      wMap = new Map();
      attendanceByWorker.set(att.worker_id, wMap);
    }
    wMap.set(day, {
      id: att.id,
      hours: Number(att.hours_worked ?? 0),
      advance: Number(att.advance_taken ?? 0),
      workDate: att.work_date,
    });
  }

  const sortedWorkers = [...state.labour_workers].sort(
    (a, b) => (a.s_no ?? 999) - (b.s_no ?? 999) || a.name.localeCompare(b.name)
  );

  let sumPresent = 0;
  let sumOt = 0;
  let sumWages = 0;
  let sumAdv = 0;
  let sumNet = 0;
  let activeWorkers = 0;

  const workers: WorkerMonthlyWageItem[] = sortedWorkers.map((w, idx) => {
    const rate = Number(w.daily_rate ?? 500);
    const wMap = attendanceByWorker.get(w.id);
    const dailyMap: WorkerMonthlyWageItem["dailyMap"] = {};

    let totalHours = 0;
    let otHours = 0;
    let advanceTaken = 0;

    for (let d = 1; d <= dCount; d++) {
      const entry = wMap?.get(d);
      const workDate = `${monthKey}-${String(d).padStart(2, "0")}`;
      const hrs = entry?.hours ?? 0;
      const adv = entry?.advance ?? 0;
      dailyMap[d] = { id: entry?.id, hours: hrs, advance: adv, workDate };
      totalHours += hrs;
      otHours += Math.max(0, hrs - 8);
      advanceTaken += adv;
    }

    const presentDays = (totalHours - otHours) / 8;
    const wagesEarned = presentDays * rate + (rate / 8) * otHours;
    const netPayable = wagesEarned - advanceTaken;

    if (totalHours > 0 || advanceTaken > 0) activeWorkers++;
    sumPresent += presentDays;
    sumOt += otHours;
    sumWages += wagesEarned;
    sumAdv += advanceTaken;
    sumNet += netPayable;

    return {
      workerId: w.id,
      sNo: w.s_no ?? idx + 1,
      name: w.name,
      designation: w.designation,
      dailyRate: rate,
      presentDays,
      otHours,
      totalHours,
      wagesEarned,
      advanceTaken,
      netPayable,
      dailyMap,
    };
  });

  return {
    monthKey,
    daysCount: dCount,
    workers,
    totals: {
      totalWorkers: workers.length,
      activeWorkers,
      presentDays: sumPresent,
      otHours: sumOt,
      wagesEarned: sumWages,
      advanceTaken: sumAdv,
      netPayable: sumNet,
    },
  };
}
