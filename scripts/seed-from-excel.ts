import * as fs from "node:fs";
import * as path from "node:path";
import * as XLSX from "xlsx";
import { createClient } from "@supabase/supabase-js";

// ----------------------------------------------------------------------------
// 1. Load .env.local / .env automatically
// ----------------------------------------------------------------------------
function loadEnvFile(filePath: string) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

const ROOT = process.cwd();
loadEnvFile(path.join(ROOT, ".env.local"));
loadEnvFile(path.join(ROOT, ".env"));

// ----------------------------------------------------------------------------
// 2. Excel Cell & Date Helpers (Timezone-safe UTC parsing)
// ----------------------------------------------------------------------------
function excelSerialToIsoDate(serial: number): string | null {
  if (!Number.isFinite(serial) || serial < 1000 || serial > 100000) return null;
  // Excel epoch: 1899-12-30 UTC (accounts for Excel 1900 leap-year quirk)
  const utcMs = Math.round((serial - 25569) * 86400 * 1000);
  const d = new Date(utcMs);
  if (Number.isNaN(d.getTime())) return null;
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function parseExcelDate(cell: XLSX.CellObject | undefined): string | null {
  if (!cell || cell.v === undefined || cell.v === null || cell.v === "") return null;
  if (typeof cell.v === "number") {
    return excelSerialToIsoDate(cell.v);
  }
  if (cell.v instanceof Date) {
    const yyyy = cell.v.getUTCFullYear();
    const mm = String(cell.v.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(cell.v.getUTCDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }
  const str = String(cell.v).trim();
  if (!str || str.startsWith("#")) return null;

  // Handle M/D/YYYY or DD-MMM-YYYY or YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;

  const mdy = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (mdy) {
    const [, m, d, y] = mdy;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  const parsed = new Date(`${str} UTC`);
  if (!Number.isNaN(parsed.getTime())) {
    const yyyy = parsed.getUTCFullYear();
    const mm = String(parsed.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(parsed.getUTCDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }
  return null;
}

function getCell(sheet: XLSX.WorkSheet, row1: number, col0: number): XLSX.CellObject | undefined {
  const addr = XLSX.utils.encode_cell({ r: row1 - 1, c: col0 });
  return sheet[addr];
}

function getStr(sheet: XLSX.WorkSheet, row1: number, col0: number): string {
  const cell = getCell(sheet, row1, col0);
  if (!cell || cell.v === undefined || cell.v === null) return "";
  if (cell.t === "e") return ""; // skip #REF!, #VALUE!, etc.
  const s = String(cell.v).trim();
  if (s.startsWith("#REF") || s.startsWith("#NAME") || s.startsWith("#VALUE")) return "";
  return s;
}

function getNum(sheet: XLSX.WorkSheet, row1: number, col0: number): number | null {
  const cell = getCell(sheet, row1, col0);
  if (!cell || cell.v === undefined || cell.v === null || cell.v === "") return null;
  if (cell.t === "e") return null;
  if (typeof cell.v === "number") {
    return Number.isFinite(cell.v) ? Math.round(cell.v * 100) / 100 : null;
  }
  const cleaned = String(cell.v)
    .replace(/[₹$,\s]/g, "")
    .replace(/^Rs\.?/i, "")
    .trim();
  if (!cleaned || cleaned === "-") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

function maxRow(sheet: XLSX.WorkSheet): number {
  const ref = sheet["!ref"];
  if (!ref) return 0;
  return XLSX.utils.decode_range(ref).e.r + 1;
}

function colIdx(letters: string): number {
  return XLSX.utils.decode_col(letters);
}

// ----------------------------------------------------------------------------
// 3. Parse Entire NCS Account.xlsx Workbook
// ----------------------------------------------------------------------------
export interface ParsedWorkbookSeed {
  sites: Array<{
    site_name: string;
    client_name: string | null;
    location: string | null;
    contract_value: number;
    start_date: string | null;
    expected_completion: string | null;
    actual_completion: string | null;
    status: string;
    notes: string | null;
  }>;
  receipts: Array<{
    date: string;
    site_name: string | null;
    amount: number;
    payment_mode: string | null;
    received_by: string | null;
    reference_no: string | null;
    notes: string | null;
  }>;
  expenses: Array<{
    date: string;
    site_name: string | null;
    category: string;
    description: string | null;
    amount: number;
    payment_mode: string | null;
    paid_by: string | null;
    vendor_labour_name: string | null;
    notes: string | null;
  }>;
  loans: Array<{
    loan_id: string;
    lender: string;
    loan_type: string | null;
    amount_taken: number;
    date_taken: string | null;
    interest_rate: number;
    notes: string | null;
  }>;
  loan_repayments: Array<{
    date: string;
    loan_id: string;
    amount_paid: number;
    paid_by: string | null;
    payment_mode: string | null;
    notes: string | null;
  }>;
  partner_ledger: Array<{
    date: string;
    partner: string;
    transaction_type: string;
    amount: number;
    payment_mode: string | null;
    notes: string | null;
  }>;
  fund_transfers: Array<{
    date: string | null;
    from_partner: string;
    to_partner: string;
    amount: number;
    payment_mode: string | null;
    notes: string | null;
  }>;
  rambol_expenses: Array<{
    date: string | null;
    description: string | null;
    by_whom: string | null;
    receipts: number;
    expenses: number;
    sort_order: number;
  }>;
  labour_workers: Array<{
    s_no: number;
    name: string;
    designation: string | null;
    daily_rate: number;
  }>;
  labour_attendance: Array<{
    worker_name: string;
    work_date: string;
    hours_worked: number;
    advance_taken: number;
  }>;
  other_received: Array<{
    date: string | null;
    source: string;
    amount: number;
  }>;
  party_balances: Array<{
    name: string;
    amount: number;
    notes: string | null;
  }>;
  settings_options: Array<{
    list_type: string;
    value: string;
    deduct_from_profit: boolean;
  }>;
  app_config: Array<{
    key: string;
    value: string;
  }>;
}

export function parseWorkbook(excelPath: string): ParsedWorkbookSeed {
  const wb = XLSX.readFile(excelPath, {
    cellFormula: true,
    cellNF: true,
    cellDates: false,
  });

  // 1. Settings
  const settingsSheet = wb.Sheets["Settings"];
  const settingsMap = new Map<string, { list_type: string; value: string; deduct_from_profit: boolean }>();
  const nonProfitCategories = new Set(["Shuttering Material - Purchase", "Equipment Purchase"]);

  const settingColumns: Array<{ col: number; type: string }> = [
    { col: 0, type: "expense_category" },
    { col: 2, type: "payment_mode" },
    { col: 4, type: "partner" },
    { col: 6, type: "site_status" },
    { col: 8, type: "loan_type" },
    { col: 10, type: "ledger_txn_type" },
  ];

  if (settingsSheet) {
    const mRow = maxRow(settingsSheet);
    for (let r = 4; r <= mRow; r++) {
      for (const sc of settingColumns) {
        const val = getStr(settingsSheet, r, sc.col);
        if (!val || val.toLowerCase().startsWith("tip:")) continue;
        const deduct = sc.type === "expense_category" ? !nonProfitCategories.has(val) : true;
        settingsMap.set(`${sc.type}::${val}`, {
          list_type: sc.type,
          value: val,
          deduct_from_profit: deduct,
        });
      }
    }
  }
  // Ensure Equipment Maintenance & Repair is included
  settingsMap.set("expense_category::Equipment Maintenance & Repair", {
    list_type: "expense_category",
    value: "Equipment Maintenance & Repair",
    deduct_from_profit: true,
  });

  // 2. Sites
  const sitesSheet = wb.Sheets["Sites"];
  const sites: ParsedWorkbookSeed["sites"] = [];
  if (sitesSheet) {
    const mRow = maxRow(sitesSheet);
    for (let r = 4; r <= mRow; r++) {
      const site_name = getStr(sitesSheet, r, 0);
      if (!site_name || site_name.toUpperCase() === "TOTAL") continue;
      const client_name = getStr(sitesSheet, r, 1) || null;
      const location = getStr(sitesSheet, r, 2) || null;
      const contract_value = getNum(sitesSheet, r, 3) ?? 0;
      const start_date = parseExcelDate(getCell(sitesSheet, r, 4));
      const expected_completion = parseExcelDate(getCell(sitesSheet, r, 5));
      const actual_completion = parseExcelDate(getCell(sitesSheet, r, 6));
      const status = getStr(sitesSheet, r, 7) || "Ongoing";
      const notes = getStr(sitesSheet, r, 8) || null;
      sites.push({
        site_name,
        client_name,
        location,
        contract_value,
        start_date,
        expected_completion,
        actual_completion,
        status,
        notes,
      });
    }
  }

  // 3. Receipts
  const receiptsSheet = wb.Sheets["Receipts"];
  const receipts: ParsedWorkbookSeed["receipts"] = [];
  if (receiptsSheet) {
    const mRow = maxRow(receiptsSheet);
    for (let r = 4; r <= mRow; r++) {
      const date = parseExcelDate(getCell(receiptsSheet, r, 0));
      const site_name = getStr(receiptsSheet, r, 1);
      const amount = getNum(receiptsSheet, r, 2);
      if (!date || amount === null || site_name.toUpperCase().includes("TOTAL")) continue;
      receipts.push({
        date,
        site_name: site_name || null,
        amount,
        payment_mode: getStr(receiptsSheet, r, 3) || null,
        received_by: getStr(receiptsSheet, r, 4) || null,
        reference_no: getStr(receiptsSheet, r, 5) || null,
        notes: getStr(receiptsSheet, r, 6) || null,
      });
    }
  }

  // 4. Expenses
  const expensesSheet = wb.Sheets["Expenses"];
  const expenses: ParsedWorkbookSeed["expenses"] = [];
  if (expensesSheet) {
    const mRow = maxRow(expensesSheet);
    for (let r = 4; r <= mRow; r++) {
      const date = parseExcelDate(getCell(expensesSheet, r, 0));
      const desc = getStr(expensesSheet, r, 3);
      const amount = getNum(expensesSheet, r, 4);
      if (!date || amount === null || desc.toUpperCase().includes("TOTAL SPENT")) continue;
      const category = getStr(expensesSheet, r, 2) || "Other";
      // Also register any novel category in settings_options
      if (!settingsMap.has(`expense_category::${category}`)) {
        settingsMap.set(`expense_category::${category}`, {
          list_type: "expense_category",
          value: category,
          deduct_from_profit: !nonProfitCategories.has(category),
        });
      }
      expenses.push({
        date,
        site_name: getStr(expensesSheet, r, 1) || null,
        category,
        description: desc || null,
        amount,
        payment_mode: getStr(expensesSheet, r, 5) || null,
        paid_by: getStr(expensesSheet, r, 6) || null,
        vendor_labour_name: getStr(expensesSheet, r, 7) || null,
        notes: getStr(expensesSheet, r, 8) || null,
      });
    }
  }

  // 5. Loans
  const loansSheet = wb.Sheets["Loans"];
  const loans: ParsedWorkbookSeed["loans"] = [];
  if (loansSheet) {
    const mRow = maxRow(loansSheet);
    for (let r = 4; r <= mRow; r++) {
      const loan_id = getStr(loansSheet, r, 0);
      const lender = getStr(loansSheet, r, 1);
      const amount_taken = getNum(loansSheet, r, 3);
      if (!loan_id || !lender || amount_taken === null) continue;
      const rawRateCell = getCell(loansSheet, r, 5);
      let interest_rate = 0;
      if (rawRateCell && typeof rawRateCell.v === "number") {
        const nf = String(rawRateCell.z || "");
        // Excel stores 3.0% as 0.03 when number format has %
        interest_rate =
          nf.includes("%") || (rawRateCell.v > 0 && rawRateCell.v < 1)
            ? Math.round(rawRateCell.v * 10000) / 100
            : Math.round(rawRateCell.v * 100) / 100;
      }
      loans.push({
        loan_id,
        lender,
        loan_type: getStr(loansSheet, r, 2) || null,
        amount_taken,
        date_taken: parseExcelDate(getCell(loansSheet, r, 4)),
        interest_rate,
        notes: getStr(loansSheet, r, 9) || null,
      });
    }
  }

  // 6. Loan Repayments
  const repaymentsSheet = wb.Sheets["Loan Repayments"];
  const loan_repayments: ParsedWorkbookSeed["loan_repayments"] = [];
  const validLoanIds = new Set(loans.map((l) => l.loan_id));
  if (repaymentsSheet) {
    const mRow = maxRow(repaymentsSheet);
    for (let r = 4; r <= mRow; r++) {
      const date = parseExcelDate(getCell(repaymentsSheet, r, 0));
      const loan_id = getStr(repaymentsSheet, r, 1);
      const amount_paid = getNum(repaymentsSheet, r, 2);
      if (!date || !loan_id || amount_paid === null || !validLoanIds.has(loan_id)) continue;
      loan_repayments.push({
        date,
        loan_id,
        amount_paid,
        paid_by: getStr(repaymentsSheet, r, 3) || null,
        payment_mode: getStr(repaymentsSheet, r, 4) || null,
        notes: getStr(repaymentsSheet, r, 5) || null,
      });
    }
  }

  // 7. Partner Ledger
  const partnerSheet = wb.Sheets["Partner Ledger"];
  const partner_ledger: ParsedWorkbookSeed["partner_ledger"] = [];
  if (partnerSheet) {
    const mRow = maxRow(partnerSheet);
    for (let r = 13; r <= mRow; r++) {
      const date = parseExcelDate(getCell(partnerSheet, r, 0));
      const partner = getStr(partnerSheet, r, 1);
      const transaction_type = getStr(partnerSheet, r, 2);
      const amount = getNum(partnerSheet, r, 3);
      if (!date || !partner || !transaction_type || amount === null) continue;
      partner_ledger.push({
        date,
        partner,
        transaction_type,
        amount,
        payment_mode: getStr(partnerSheet, r, 4) || null,
        notes: getStr(partnerSheet, r, 5) || null,
      });
    }
  }

  // 8. Sheet2 -> fund_transfers & manager_profit_share_pct
  const sheet2 = wb.Sheets["Sheet2"];
  const fund_transfers: ParsedWorkbookSeed["fund_transfers"] = [];
  let managerProfitSharePct = "50";
  if (sheet2) {
    const pctCell = getCell(sheet2, 9, 1); // B9
    if (pctCell && typeof pctCell.v === "number") {
      const val = pctCell.v <= 1 ? Math.round(pctCell.v * 1000) / 10 : pctCell.v;
      managerProfitSharePct = String(val);
    }
    const mRow = maxRow(sheet2);
    for (let r = 42; r <= mRow; r++) {
      const from_partner = getStr(sheet2, r, 1);
      const to_partner = getStr(sheet2, r, 2);
      const amount = getNum(sheet2, r, 3);
      if (!from_partner || !to_partner || amount === null || amount <= 0) continue;
      fund_transfers.push({
        date: parseExcelDate(getCell(sheet2, r, 0)),
        from_partner,
        to_partner,
        amount,
        payment_mode: getStr(sheet2, r, 4) || null,
        notes: getStr(sheet2, r, 5) || null,
      });
    }
  }

  // 9. Cash Flow -> app_config
  const cashFlowSheet = wb.Sheets["Cash Flow"];
  let cashFlowStartMonth = "2026-04-01";
  let openingCashBalance = "0";
  if (cashFlowSheet) {
    const parsedStart = parseExcelDate(getCell(cashFlowSheet, 4, 1)); // B4
    if (parsedStart) cashFlowStartMonth = parsedStart;
    const parsedOpen = getNum(cashFlowSheet, 4, 4); // E4
    if (parsedOpen !== null) openingCashBalance = String(parsedOpen);
  }

  // 10. Rambol expenses
  const rambolSheet = wb.Sheets["Rambol expenses"];
  const rambol_expenses: ParsedWorkbookSeed["rambol_expenses"] = [];
  if (rambolSheet) {
    const mRow = maxRow(rambolSheet);
    let order = 1;
    for (let r = 2; r <= mRow; r++) {
      const date = parseExcelDate(getCell(rambolSheet, r, 0));
      const description = getStr(rambolSheet, r, 1) || null;
      const by_whom = getStr(rambolSheet, r, 2) || null;
      const rec = getNum(rambolSheet, r, 3) ?? 0;
      const exp = getNum(rambolSheet, r, 4) ?? 0;
      if (!date && !description && !by_whom && rec === 0 && exp === 0) continue;
      rambol_expenses.push({
        date,
        description,
        by_whom,
        receipts: rec,
        expenses: exp,
        sort_order: order++,
      });
    }
  }

  // 11. Labour Wages
  const labourSheet = wb.Sheets["Labour Wages"];
  const labour_workers: ParsedWorkbookSeed["labour_workers"] = [];
  const labour_attendance: ParsedWorkbookSeed["labour_attendance"] = [];
  if (labourSheet) {
    const monthBlocks = [
      { start: colIdx("E"), end: colIdx("AI") },   // Sep 2026
      { start: colIdx("AP"), end: colIdx("BT") },  // Oct 2026
      { start: colIdx("CA"), end: colIdx("DE") },  // Nov 2026
      { start: colIdx("DL"), end: colIdx("EP") },  // Dec 2026
    ];

    // Map column index -> work_date from row 2
    const colDates = new Map<number, string>();
    for (const block of monthBlocks) {
      for (let c = block.start; c <= block.end; c++) {
        const d = parseExcelDate(getCell(labourSheet, 2, c));
        if (d) colDates.set(c, d);
      }
    }

    const mRow = maxRow(labourSheet);
    for (let r = 6; r <= mRow; r += 2) {
      const name = getStr(labourSheet, r, 1);
      if (!name) continue;
      const s_no = getNum(labourSheet, r, 0) ?? Math.floor((r - 4) / 2);
      const designation = getStr(labourSheet, r, 2) || null;
      const daily_rate = getNum(labourSheet, r, 3) ?? 500;
      labour_workers.push({
        s_no,
        name,
        designation,
        daily_rate,
      });

      for (const [col, work_date] of colDates.entries()) {
        const hours_worked = getNum(labourSheet, r, col) ?? 0;
        const advance_taken = getNum(labourSheet, r + 1, col) ?? 0;
        if (hours_worked !== 0 || advance_taken !== 0) {
          labour_attendance.push({
            worker_name: name,
            work_date,
            hours_worked,
            advance_taken,
          });
        }
      }
    }
  }

  // 12. Other Received Amount (other_received & party_balances)
  const otherSheet = wb.Sheets["Other Received Amount"];
  const other_received: ParsedWorkbookSeed["other_received"] = [];
  const party_balances: ParsedWorkbookSeed["party_balances"] = [];
  if (otherSheet) {
    const mRow = maxRow(otherSheet);
    for (let r = 1; r <= mRow; r++) {
      // Left table: cols A(0), B(1), C(2)
      const source = getStr(otherSheet, r, 1);
      const amtLeft = getNum(otherSheet, r, 2);
      if (source && amtLeft !== null) {
        other_received.push({
          date: parseExcelDate(getCell(otherSheet, r, 0)),
          source,
          amount: amtLeft,
        });
      }

      // Right table: cols E(4), F(5)
      const partyName = getStr(otherSheet, r, 4);
      const amtCell = getCell(otherSheet, r, 5);
      const amtRight = getNum(otherSheet, r, 5);
      if (partyName && amtRight !== null) {
        const formulaNote = amtCell?.f ? `Excel formula: =${amtCell.f}` : null;
        party_balances.push({
          name: partyName,
          amount: amtRight,
          notes: formulaNote,
        });
      }
    }
  }

  const app_config: ParsedWorkbookSeed["app_config"] = [
    { key: "cash_flow_start_month", value: cashFlowStartMonth },
    { key: "opening_cash_balance", value: openingCashBalance },
    { key: "manager_profit_share_pct", value: managerProfitSharePct },
  ];

  return {
    sites,
    receipts,
    expenses,
    loans,
    loan_repayments,
    partner_ledger,
    fund_transfers,
    rambol_expenses,
    labour_workers,
    labour_attendance,
    other_received,
    party_balances,
    settings_options: Array.from(settingsMap.values()),
    app_config,
  };
}

// ----------------------------------------------------------------------------
// 4. Chunked Insert Helper & Main Seeder Execution
// ----------------------------------------------------------------------------
async function insertInChunks<T extends Record<string, unknown>>(
  tableName: string,
  rows: T[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  chunkSize = 100
) {
  if (rows.length === 0) return;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const { error } = await supabase.from(tableName).insert(chunk);
    if (error) {
      throw new Error(`Failed inserting into "${tableName}": ${error.message}`);
    }
  }
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const excelPath = path.join(ROOT, "NCS Account.xlsx");

  if (!fs.existsSync(excelPath)) {
    console.error(`❌ Excel file not found at: ${excelPath}`);
    process.exitCode = 1;
    return;
  }

  console.log(`📖 Parsing "${excelPath}"...`);
  const parsed = parseWorkbook(excelPath);

  const sum = <T>(arr: T[], fn: (x: T) => number) =>
    arr.reduce((acc, item) => acc + fn(item), 0);

  console.log("\n📊 Parsed Summary from NCS Account.xlsx:");
  console.log(`  • Sites:             ${parsed.sites.length} rows (Contract Total: ₹${sum(parsed.sites, (s) => s.contract_value).toLocaleString("en-IN")})`);
  console.log(`  • Receipts:          ${parsed.receipts.length} rows (Total Received: ₹${sum(parsed.receipts, (r) => r.amount).toLocaleString("en-IN")})`);
  console.log(`  • Expenses:          ${parsed.expenses.length} rows (Total Spent:    ₹${sum(parsed.expenses, (e) => e.amount).toLocaleString("en-IN")})`);
  console.log(`  • Loans:             ${parsed.loans.length} rows (Total Taken:    ₹${sum(parsed.loans, (l) => l.amount_taken).toLocaleString("en-IN")})`);
  console.log(`  • Loan Repayments:   ${parsed.loan_repayments.length} rows (Total Repaid:   ₹${sum(parsed.loan_repayments, (r) => r.amount_paid).toLocaleString("en-IN")})`);
  console.log(`  • Partner Ledger:    ${parsed.partner_ledger.length} rows`);
  console.log(`  • Fund Transfers:    ${parsed.fund_transfers.length} rows`);
  console.log(`  • Rambol Expenses:   ${parsed.rambol_expenses.length} rows (Rolling Net:    ₹${sum(parsed.rambol_expenses, (r) => r.receipts - r.expenses).toLocaleString("en-IN")})`);
  console.log(`  • Labour Workers:    ${parsed.labour_workers.length} workers`);
  console.log(`  • Labour Attendance: ${parsed.labour_attendance.length} daily records`);
  console.log(`  • Other Received:    ${parsed.other_received.length} rows`);
  console.log(`  • Party Balances:    ${parsed.party_balances.length} rows`);
  console.log(`  • Settings Options:  ${parsed.settings_options.length} options`);
  console.log(`  • App Config:        ${parsed.app_config.map((c) => `${c.key}=${c.value}`).join(", ")}`);

  // Always write JSON snapshot to src/data/excel-seed-snapshot.json for browser 1-click re-seed / initial preview
  const snapshotDir = path.join(ROOT, "src", "data");
  fs.mkdirSync(snapshotDir, { recursive: true });
  const snapshotPath = path.join(snapshotDir, "excel-seed-snapshot.json");
  fs.writeFileSync(snapshotPath, JSON.stringify(parsed, null, 2), "utf8");
  console.log(`\n💾 Saved parsed snapshot to src/data/excel-seed-snapshot.json`);

  if (args.has("--dry-run") || args.has("--dump-json")) {
    console.log("✅ Dry run complete (skipped Supabase database write).");
    return;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey || supabaseUrl.includes("your-project-ref")) {
    console.error(
      "\n⚠️ Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local."
    );
    console.error("   Copy .env.example to .env.local, configure your Supabase credentials,");
    console.error("   run supabase/schema.sql in Supabase SQL Editor, then re-run:");
    console.error("   npx tsx scripts/seed-from-excel.ts");
    process.exitCode = 1;
    return;
  }

  console.log(`\n🔌 Connecting to Supabase (${supabaseUrl})...`);
  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false },
  });

  // Pre-flight check that schema.sql has been applied
  const { error: checkErr } = await supabase.from("app_config").select("key").limit(1);
  if (checkErr) {
    console.error(`\n❌ Supabase table check failed: ${checkErr.message}`);
    console.error(
      "👉 Please open your Supabase Dashboard → SQL Editor, paste and run `supabase/schema.sql`, then re-run `npx tsx scripts/seed-from-excel.ts`."
    );
    process.exitCode = 1;
    return;
  }

  console.log("🧹 Clearing existing NCS Account rows (idempotent reset)...");
  const deleteTablesInOrder = [
    { table: "labour_attendance", col: "work_date", op: "gte", val: "1900-01-01" },
    { table: "labour_workers", col: "name", op: "neq", val: "__none__" },
    { table: "loan_repayments", col: "loan_id", op: "neq", val: "__none__" },
    { table: "loans", col: "loan_id", op: "neq", val: "__none__" },
    { table: "receipts", col: "date", op: "gte", val: "1900-01-01" },
    { table: "expenses", col: "date", op: "gte", val: "1900-01-01" },
    { table: "sites", col: "site_name", op: "neq", val: "__none__" },
    { table: "partner_ledger", col: "partner", op: "neq", val: "__none__" },
    { table: "fund_transfers", col: "from_partner", op: "neq", val: "__none__" },
    { table: "rambol_expenses", col: "sort_order", op: "gte", val: -999999 },
    { table: "other_received", col: "source", op: "neq", val: "__none__" },
    { table: "party_balances", col: "name", op: "neq", val: "__none__" },
  ] as const;

  for (const item of deleteTablesInOrder) {
    const q = supabase.from(item.table).delete();
    const { error } =
      item.op === "gte"
        ? await q.gte(item.col, item.val)
        : await q.neq(item.col, item.val);
    if (error) {
      throw new Error(`Failed clearing "${item.table}": ${error.message}`);
    }
  }

  console.log("🚀 Seeding all tables into Supabase...");

  // Upsert settings_options & app_config
  const { error: settingsErr } = await supabase
    .from("settings_options")
    .upsert(parsed.settings_options, { onConflict: "list_type,value" });
  if (settingsErr) throw new Error(`Failed seeding settings_options: ${settingsErr.message}`);

  const { error: configErr } = await supabase
    .from("app_config")
    .upsert(parsed.app_config, { onConflict: "key" });
  if (configErr) throw new Error(`Failed seeding app_config: ${configErr.message}`);

  await insertInChunks("sites", parsed.sites, supabase);
  await insertInChunks("receipts", parsed.receipts, supabase);
  await insertInChunks("expenses", parsed.expenses, supabase);
  await insertInChunks("loans", parsed.loans, supabase);
  await insertInChunks("loan_repayments", parsed.loan_repayments, supabase);
  await insertInChunks("partner_ledger", parsed.partner_ledger, supabase);
  await insertInChunks("fund_transfers", parsed.fund_transfers, supabase);
  await insertInChunks("rambol_expenses", parsed.rambol_expenses, supabase);
  await insertInChunks("other_received", parsed.other_received, supabase);
  await insertInChunks("party_balances", parsed.party_balances, supabase);

  // Insert workers & retrieve generated UUIDs to link labour_attendance
  const { data: insertedWorkers, error: workersErr } = await supabase
    .from("labour_workers")
    .insert(parsed.labour_workers)
    .select("id, name");
  if (workersErr) throw new Error(`Failed seeding labour_workers: ${workersErr.message}`);

  const workerIdByName = new Map<string, string>();
  for (const w of insertedWorkers ?? []) {
    workerIdByName.set(w.name, w.id);
  }

  const attendanceRows = parsed.labour_attendance
    .map((a) => {
      const worker_id = workerIdByName.get(a.worker_name);
      if (!worker_id) return null;
      return {
        worker_id,
        work_date: a.work_date,
        hours_worked: a.hours_worked,
        advance_taken: a.advance_taken,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  await insertInChunks("labour_attendance", attendanceRows, supabase);

  console.log("\n✅ Successfully migrated NCS Account.xlsx into Supabase!");
}

main().catch((err) => {
  console.error("\n❌ Seed failed:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
