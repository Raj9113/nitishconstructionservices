import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/ncs/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import snapshotRaw from "@/data/excel-seed-snapshot.json";

export async function POST() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    // Return generic 404 so unauthorized probes learn nothing
    return NextResponse.json({ error: "Not Found" }, { status: 404 });
  }

  try {
    const supabase = await createSupabaseServerClient();

    const clearSteps = [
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

    for (const s of clearSteps) {
      const q = supabase.from(s.table).delete();
      const { error } =
        s.op === "gte" ? await q.gte(s.col, s.val) : await q.neq(s.col, s.val);
      if (error) throw new Error(`Failed clearing ${s.table}: ${error.message}`);
    }

    const chunkInsert = async (table: string, rows: Record<string, unknown>[]) => {
      for (let i = 0; i < rows.length; i += 100) {
        const { error } = await supabase.from(table).insert(rows.slice(i, i + 100));
        if (error) throw new Error(`Failed seeding ${table}: ${error.message}`);
      }
    };

    const { error: setErr } = await supabase
      .from("settings_options")
      .upsert(snapshotRaw.settings_options, { onConflict: "list_type,value" });
    if (setErr) throw new Error(setErr.message);

    const { error: cfgErr } = await supabase
      .from("app_config")
      .upsert(snapshotRaw.app_config, { onConflict: "key" });
    if (cfgErr) throw new Error(cfgErr.message);

    await chunkInsert("sites", snapshotRaw.sites);
    await chunkInsert("receipts", snapshotRaw.receipts);
    await chunkInsert("expenses", snapshotRaw.expenses);
    await chunkInsert("loans", snapshotRaw.loans);
    await chunkInsert("loan_repayments", snapshotRaw.loan_repayments);
    await chunkInsert("partner_ledger", snapshotRaw.partner_ledger);
    await chunkInsert("fund_transfers", snapshotRaw.fund_transfers);
    await chunkInsert("rambol_expenses", snapshotRaw.rambol_expenses);
    await chunkInsert("other_received", snapshotRaw.other_received);
    await chunkInsert("party_balances", snapshotRaw.party_balances);

    const { data: insertedWorkers, error: wErr } = await supabase
      .from("labour_workers")
      .insert(snapshotRaw.labour_workers)
      .select("id, name");
    if (wErr) throw new Error(wErr.message);

    const wMap = new Map<string, string>();
    for (const w of insertedWorkers ?? []) wMap.set(w.name, w.id);

    const attRows = snapshotRaw.labour_attendance
      .map((a) => {
        const worker_id = wMap.get(a.worker_name);
        if (!worker_id) return null;
        return {
          worker_id,
          work_date: a.work_date,
          hours_worked: a.hours_worked,
          advance_taken: a.advance_taken,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    await chunkInsert("labour_attendance", attRows);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Seed failed" },
      { status: 500 }
    );
  }
}
