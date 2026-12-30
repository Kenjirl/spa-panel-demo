import { nowIn, startOfWeek } from "./dates.ts";
import { buildVisit, fillMessage, findWarnings, followUps, isFree, type VisitInput, whatsappNumber } from "./rules.ts";
import { createSampleData } from "./sample-data.ts";
import assert from "node:assert/strict";
import { test } from "node:test";

const TODAY = "2026-12-28";
const data = createSampleData(TODAY);
const facial = data.treatments[0];

const input = (over: Partial<VisitInput> = {}): VisitInput => ({
  customer_id: "Ani Wijaya",
  treatment_id: "Facial",
  therapist_id: "Sari",
  room_id: "Ruang 1",
  starts_at: "2027-02-01T10:00",
  status: "booking",
  price: 250_000,
  payment_method: null,
  notes: "",
  ...over,
});
const warn = (over: Partial<VisitInput>, others = [buildVisit("a", input(), facial)]) =>
  findWarnings(buildVisit("b", input(over), facial), others, data.settings, TODAY);

test("follow-up list matches the sample data", () => {
  assert.deepEqual(
    followUps(data.customers, data.visits, TODAY).map((f) => [f.customer.name, f.dueDate, f.daysLeft, f.status]),
    [
      ["Hendra Gunawan", "2026-12-21", -7, "terlambat"],
      ["Nadia Putri", "2026-12-22", -6, "terlambat"],
      ["Rina Kusuma", "2026-12-29", 1, "minggu_ini"],
      ["Yuni Pratiwi", "2026-12-30", 2, "minggu_ini"],
      ["Wulan Sari", "2027-01-18", 21, "mendatang"],
      ["Maya Lestari", "2026-12-23", -5, "sudah_booking"],
      ["Sinta Maharani", "2026-12-23", -5, "sudah_booking"],
      ["Tika Rahma", "2026-12-26", -2, "sudah_booking"],
      ["Ani Wijaya", "2026-12-27", -1, "sudah_booking"],
      ["Budi Santoso", "2027-01-01", 4, "sudah_booking"],
      ["Citra Dewanti", "2027-01-06", 9, "sudah_booking"],
      ["Lina Hartono", "2027-01-13", 16, "sudah_booking"],
    ],
  );
});

test("a deleted customer is not followed up", () => {
  const customers = data.customers.map((c) => (c.name === "Hendra Gunawan" ? { ...c, deleted_at: "2026-12-28" } : c));
  const names = followUps(customers, data.visits, TODAY).map((row) => row.customer.name);
  assert.equal(names.length, 11);
  assert.ok(!names.includes("Hendra Gunawan"));
});

test("several treatments on the last day: the earliest next visit counts", () => {
  const facialVisit = buildVisit("a", input({ status: "hadir", starts_at: "2026-12-20T10:00" }), facial);
  const massage = data.treatments[1];
  const massageVisit = buildVisit(
    "b",
    input({ status: "hadir", starts_at: "2026-12-20T11:00", treatment_id: massage.id }),
    massage,
  );
  const [row] = followUps([data.customers[0]], [facialVisit, massageVisit], TODAY);
  assert.equal(row.dueDate, "2027-01-03");
  assert.equal(row.status, "minggu_ini");
});

test("clashes are caught, back-to-back bookings are not", () => {
  assert.deepEqual(warn({ starts_at: "2027-02-01T10:30" }), [
    "Terapis sudah ada janji di jam ini",
    "Ruangan sudah terpakai di jam ini",
  ]);
  assert.deepEqual(warn({ starts_at: "2027-02-01T10:30", therapist_id: "Dewi" }), [
    "Ruangan sudah terpakai di jam ini",
  ]);
  assert.deepEqual(warn({ starts_at: "2027-02-01T11:00" }), []);
  assert.deepEqual(warn({ starts_at: "2027-02-01T09:00" }), []);
  assert.deepEqual(warn({ status: "batal" }), []);
  assert.deepEqual(warn({}, [buildVisit("a", input({ status: "tidak_datang" }), facial)]), []);
});

test("opening hours include the end of the treatment", () => {
  assert.deepEqual(warn({ starts_at: "2027-02-01T08:30" }), ["Di luar jam buka"]);
  assert.deepEqual(warn({ starts_at: "2027-02-01T17:00" }), []);
  assert.deepEqual(warn({ starts_at: "2027-02-01T17:15" }), ["Di luar jam buka"]);
  assert.deepEqual(warn({ starts_at: "2027-02-01T23:30" }), ["Di luar jam buka"]);
});

test("a past booking asks for a result, today's does not", () => {
  assert.deepEqual(warn({ starts_at: "2026-12-27T10:00" }), ["Sudah lewat, pilih hasilnya"]);
  assert.deepEqual(warn({ starts_at: "2026-12-28T10:00" }), []);
});

test("next visit follows the treatment, unless staff typed a date", () => {
  const booked = buildVisit("a", input(), facial);
  assert.equal(booked.next_visit_date, null);

  const attended = buildVisit("a", input({ status: "hadir" }), facial, booked);
  assert.equal(attended.next_visit_date, "2027-03-03");

  const manual = buildVisit("a", input({ status: "hadir", next_visit_date: "2027-02-20" }), facial, attended);
  assert.equal(buildVisit("a", input({ status: "hadir", notes: "x" }), facial, manual).next_visit_date, "2027-02-20");
  assert.equal(buildVisit("a", input({ status: "hadir" }), { ...facial, revisit_days: null }).next_visit_date, null);
});

test("changing the menu leaves an existing visit's duration and price alone", () => {
  const booked = buildVisit("a", input(), facial);
  const edited = buildVisit(
    "a",
    { ...booked, notes: "x" },
    { ...facial, price: 999_000, duration_minutes: 90 },
    booked,
  );
  assert.equal(edited.ends_at, "2027-02-01T11:00");
  assert.equal(edited.price, 250_000);
});

test("today is the spa's date, not the server's", () => {
  const lateUtc = new Date("2026-12-27T18:30:00Z");
  assert.equal(nowIn("Asia/Jakarta", lateUtc), "2026-12-28T01:30");
  assert.equal(nowIn("Asia/Jayapura", lateUtc), "2026-12-28T03:30");
  assert.equal(startOfWeek("2027-01-03"), "2026-12-28");
});

test("WhatsApp numbers get the Indonesian country code", () => {
  assert.equal(whatsappNumber("0812-3456-7890"), "6281234567890");
  assert.equal(whatsappNumber("+62 812 3456 7890"), "6281234567890");
  assert.equal(whatsappNumber("-"), null);
});

test("a time is free when every half hour it touches is free and inside opening hours", () => {
  const slots = [
    { time: "09:00", state: "tersedia" },
    { time: "09:30", state: "tersedia" },
    { time: "10:00", state: "penuh" },
    { time: "10:30", state: "tersedia" },
  ];
  assert.equal(isFree(slots, "09:00", 60), true);
  assert.equal(isFree(slots, "09:15", 45), true);
  assert.equal(isFree(slots, "09:15", 60), false);
  assert.equal(isFree(slots, "10:30", 30), true);
  assert.equal(isFree(slots, "10:30", 60), false);
  assert.equal(isFree(slots, "08:45", 30), false);
  assert.equal(isFree(slots, "20:00", 30), false);
});

test("placeholders are filled, unknown ones stay", () => {
  assert.equal(fillMessage("{jam} {jam} {lain}", { jam: "10:00" }), "10:00 10:00 {lain}");
});
