import { loadSpa, publicBooking, publicSchedule, publicTreatments, resetSpa, storeSpa } from "./data.ts";
import { createSampleData } from "./sample-data.ts";
import assert from "node:assert/strict";
import { test } from "node:test";

const TODAY = "2026-12-28";
const data = createSampleData(TODAY);
const stateAt = (time: string, input = data, day = TODAY) =>
  publicSchedule(input, day, `${TODAY}T10:00`).slots.find((slot) => slot.time === time)?.state;

test("the public schedule shows passed, free and full times", () => {
  assert.equal(stateAt("10:00"), "lewat");
  assert.equal(stateAt("10:30"), "tersedia");
  const onlySari = { ...data, therapists: data.therapists.map((item) => ({ ...item, active: item.name === "Sari" })) };
  assert.equal(stateAt("10:30", onlySari), "penuh");
  assert.equal(stateAt("11:00", onlySari), "tersedia");
  assert.equal(stateAt("17:30"), "tersedia");
  assert.equal(stateAt("18:00"), undefined);
});

test("days outside the next 30 fall back to today", () => {
  for (const day of ["2026-12-27", "2027-01-28"]) assert.equal(publicSchedule(data, day, `${TODAY}T10:00`).day, TODAY);
  assert.equal(publicSchedule(data, "2027-01-27", `${TODAY}T10:00`).day, "2027-01-27");
});

test("a deleted treatment leaves the public price list", () => {
  const [first, ...rest] = data.treatments;
  const treatments = [{ ...first, deleted_at: "2026-12-28" }, ...rest];
  assert.equal(publicTreatments({ ...data, treatments }).length, publicTreatments(data).length - 1);
});

test("booking is only offered while it is switched on", () => {
  assert.ok(publicBooking(data));
  assert.equal(publicBooking({ ...data, settings: { ...data.settings, booking_enabled: false } }), null);
});

test("changes stay in the browser until the demo is reset, and unreadable data gives the sample", () => {
  const items = new Map<string, string>();
  Object.assign(globalThis, {
    localStorage: {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
      removeItem: (key: string) => items.delete(key),
    },
  });
  storeSpa({ ...loadSpa(), rooms: [] });
  assert.equal(loadSpa().rooms.length, 0);
  resetSpa();
  assert.equal(loadSpa().rooms.length, 3);
  items.set("spa-panel-demo", "{rusak");
  assert.equal(loadSpa().rooms.length, 3);
});
