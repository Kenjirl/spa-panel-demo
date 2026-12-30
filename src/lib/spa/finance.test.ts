import { addMonths, formatDuration } from "./dates.ts";
import { monthSummary, workOf } from "./finance.ts";
import { createSampleData } from "./sample-data.ts";
import type { Expense, Visit } from "./types.ts";
import assert from "node:assert/strict";
import { test } from "node:test";

const [sample] = createSampleData("2026-12-28").visits;
const visit = (over: Partial<Visit>): Visit => ({
  ...sample,
  status: "hadir",
  starts_at: "2026-12-10T10:00",
  price: 250_000,
  payment_method: "tunai",
  commission_percent: 40,
  ...over,
});
const expense = (over: Partial<Expense>): Expense => ({
  id: "a",
  spent_on: "2026-12-05",
  category: "sewa",
  amount: 100_000,
  notes: "",
  ...over,
});

test("profit is income minus commission and expenses, for that month only", () => {
  const visits = [
    visit({}),
    visit({ price: 99_999, commission_percent: 33, payment_method: null, therapist_id: "Lain" }),
    visit({ commission_percent: null, payment_method: "qris" }),
    visit({ status: "booking" }),
    visit({ status: "batal" }),
    visit({ status: "tidak_datang" }),
    visit({ starts_at: "2026-11-30T17:00" }),
    visit({ starts_at: "2027-01-01T09:00" }),
  ];
  const expenses = [
    expense({}),
    expense({ category: "bahan", amount: 30_000, spent_on: "2026-12-31" }),
    expense({ deleted_at: "2026-12-06" }),
    expense({ spent_on: "2026-11-30" }),
  ];
  const month = monthSummary(visits, expenses, "2026-12");
  assert.equal(month.income, 599_999);
  assert.equal(month.commission, 100_000 + 33_000);
  assert.equal(month.expense, 130_000);
  assert.equal(month.profit, 336_999);
  assert.deepEqual(
    month.byPayment.map(({ key, amount }) => [key, amount]),
    [
      ["tunai", 250_000],
      ["qris", 250_000],
      ["", 99_999],
    ],
  );
  for (const group of [month.byPayment, month.byTreatment, month.byTherapist]) {
    assert.equal(
      group.reduce((sum, { amount }) => sum + amount, 0),
      month.income,
    );
  }
  for (const group of [month.byTreatment, month.byTherapist]) {
    assert.equal(
      group.reduce((sum, { commission }) => sum + commission, 0),
      month.commission,
    );
  }
  assert.deepEqual(
    month.byCategory.map(({ key }) => key),
    ["sewa", "bahan"],
  );
});

test("a month can end in a loss, and an empty month is all zeros", () => {
  assert.equal(monthSummary([], [expense({})], "2026-12").profit, -100_000);
  const { income, commission, expense: spent, profit } = monthSummary([], [], "2026-12");
  assert.deepEqual([income, commission, spent, profit], [0, 0, 0, 0]);
});

test("months step across the new year", () => {
  assert.equal(addMonths("2026-12", 1), "2027-01");
  assert.equal(addMonths("2027-01", -1), "2026-12");
});

test("work counts only visits marked Hadir, and two on one day are one working day", () => {
  const work = workOf([
    visit({ ends_at: "2026-12-10T11:30" }),
    visit({ starts_at: "2026-12-10T13:00", ends_at: "2026-12-10T13:30" }),
    visit({ starts_at: "2026-12-11T13:00", ends_at: "2026-12-11T14:00" }),
    visit({ status: "tidak_datang", ends_at: "2026-12-10T11:00" }),
  ]);
  assert.deepEqual(work, { visits: 3, days: 2, minutes: 180, income: 750_000, commission: 300_000 });
  assert.deepEqual([0, 45, 180, 90].map(formatDuration), ["0 menit", "45 menit", "3 jam", "1 jam 30 menit"]);
});
