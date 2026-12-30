import { dateOf } from "../src/lib/spa/dates.ts";
import { monthSummary } from "../src/lib/spa/finance.ts";
import { followUps } from "../src/lib/spa/rules.ts";
import { createSampleData } from "../src/lib/spa/sample-data.ts";
import { restoreSql, TABLES } from "./restore.ts";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const TODAY = "2026-12-28";
const { settings, ...sample } = createSampleData(TODAY);
const data = { ...sample, settings: [settings] };
type Cell = string | number;
type Sheet = { title: string; formats: string[]; rows: Cell[][] };
const code = readFileSync(new URL("./google-drive.gs", import.meta.url), "utf8");
const build = (input: object): Sheet[] =>
  JSON.parse(
    runInNewContext(`${code}; JSON.stringify(buatLembar(JSON.parse(input), "${TODAY}T02:10"))`, {
      input: JSON.stringify(input),
    }),
  );
const sheets = build(data);
const rowsOf = (title: string, from = sheets) => from.find((sheet) => sheet.title === title)?.rows.slice(1) ?? [];
const serial = (date: string | null | undefined) => (date ? Date.parse(`${date}T00:00Z`) / 86_400_000 + 25_569 : "");

test("the script avoids newer syntax that Google Apps Script refuses", () => {
  const withoutComments = code.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(withoutComments, /\d_\d|\?\.|\?\?|\.at\(|replaceAll|[|&]{2}=/);
});

test("every row fills every column", () => {
  for (const { rows, formats } of sheets) for (const row of rows) assert.equal(row.length, formats.length);
});

test("Tindak Lanjut in the backup matches the panel", () => {
  const labels = {
    terlambat: "Terlambat",
    minggu_ini: "Minggu Ini",
    mendatang: "Mendatang",
    sudah_booking: "Sudah Booking",
  };
  const expected = followUps(data.customers, data.visits, TODAY).map((row) => [
    row.customer.name,
    row.customer.phone,
    serial(dateOf(row.lastVisit.starts_at)),
    row.lastVisit.treatment_id,
    serial(row.dueDate),
    row.daysLeft,
    labels[row.status],
    serial(row.bookedFor && dateOf(row.bookedFor)),
  ]);
  assert.ok(expected.length > 0);
  assert.deepEqual(rowsOf("Tindak Lanjut"), expected);
});

test("dates and times are the numbers Excel uses, and typed formulas stay text", () => {
  // Excel stores 31 October 2026 as 46326.
  assert.equal(serial("2026-10-31"), 46_326);
  assert.equal(rowsOf("Kunjungan")[0][1], 10 / 24);
  const customers = [{ ...data.customers[0], name: "=1+1", phone: "+62 812-0000", notes: "+HYPERLINK(1)" }];
  const [row] = rowsOf("Pelanggan", build({ ...data, customers, visits: [] }));
  assert.deepEqual([row[0], row[1], row[3]], [" =1+1", "+62 812-0000", " +HYPERLINK(1)"]);
});

test("deleted records leave the readable lists, but stay on old visits and in the Data sheet", () => {
  const remove = <T extends object>([first, ...rest]: T[]) => [{ ...first, deleted_at: "2026-12-28" }, ...rest];
  const after = build({ ...data, customers: remove(data.customers), treatments: remove(data.treatments) });
  for (const title of ["Pelanggan", "Perawatan"]) assert.equal(rowsOf(title, after).length, rowsOf(title).length - 1);
  assert.ok(!rowsOf("Tindak Lanjut", after).some(([name]) => name === data.customers[0].name));
  assert.deepEqual(rowsOf("Kunjungan", after), rowsOf("Kunjungan"));
  assert.equal(rowsOf("Data", after).length, rowsOf("Data").length);
});

test("the Data sheet holds every record, and a missing row is noticed", () => {
  const rows = rowsOf("Data") as [string, string][];
  for (const table of TABLES) {
    const own = rows.filter(([name]) => name === table).map(([, json]) => JSON.parse(json));
    assert.deepEqual(own, data[table as keyof typeof data]);
  }
  assert.throws(() => restoreSql(rows.slice(0, -1)), /expenses: some records are missing/);
});

test("Keuangan in the backup matches the panel, and an older database still gets a backup", () => {
  const rows = rowsOf("Keuangan");
  assert.ok(rows.length >= 3);
  for (const [month, ...amounts] of rows) {
    const { income, commission, expense, profit } = monthSummary(data.visits, data.expenses, String(month));
    assert.deepEqual(amounts, [income, commission, expense, profit]);
  }
  assert.equal(rowsOf("Pengeluaran").length, data.expenses.length);
  assert.deepEqual(rowsOf("Pengeluaran", build({ ...data, expenses: undefined })), []);
});

test("a backup from before commissions can still be restored", () => {
  const record = JSON.stringify({ id: "a", name: "Owner" });
  const sql = restoreSql([
    ["jumlah", JSON.stringify({ settings: 0, customers: 0, treatments: 0, therapists: 1, rooms: 0, visits: 0 })],
    ["therapists", record],
  ]);
  assert.match(sql, /"commission_percent":0/);
});
