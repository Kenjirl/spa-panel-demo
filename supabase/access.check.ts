// Attacks the local database's API directly, the way someone skipping the website would.
// Run with "npm run test:access" while the local Supabase is on. It refuses to run against anything else.
import { createClient } from "@supabase/supabase-js";

import assert from "node:assert/strict";
import { test } from "node:test";

const url = process.env.SUPABASE_URL ?? "";
const key = process.env.SUPABASE_PUBLISHABLE_KEY ?? "";
assert.match(url, /^http:\/\/(127\.0\.0\.1|localhost):/, "Only run this against a local Supabase");

const PASSWORD = "contoh-lokal-saja"; // From seed.sql, local only.
const PRIVATE_TABLES = ["customers", "treatments", "therapists", "rooms", "visits", "settings"];
const NOBODY = "00000000-0000-0000-0000-000000000000";

const visitor = () => createClient(url, key, { auth: { persistSession: false } });
async function signedIn(email: string) {
  const client = visitor();
  const { error } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  assert.equal(error, null);
  return client;
}

test("a visitor cannot read or change any table", async () => {
  const client = visitor();
  for (const table of [...PRIVATE_TABLES, "staff"]) {
    assert.equal((await client.from(table).select("*")).error?.code, "42501", `read ${table}`);
    assert.equal((await client.from(table).insert({})).error?.code, "42501", `insert ${table}`);
    const filter = table === "settings" ? "id" : table === "staff" ? "user_id" : "id";
    const value = table === "settings" ? true : NOBODY;
    assert.equal((await client.from(table).delete().eq(filter, value)).error?.code, "42501", `delete ${table}`);
  }
  assert.ok((await client.from("treatments").update({ price: 1 }).neq("id", NOBODY)).error);
  assert.ok((await client.from("settings").update({ spa_name: "x" }).eq("id", true)).error);
});

test("a visitor cannot create an account", async () => {
  const { data, error } = await visitor().auth.signUp({
    email: "penyusup@contoh.test",
    password: "kata-sandi-panjang",
  });
  assert.ok(error);
  assert.equal(data.user, null);
  assert.ok((await visitor().auth.signInAnonymously()).error);
});

test("the public schedule holds only times and states, for today up to 30 days ahead", async () => {
  const client = visitor();
  const { data } = await client.rpc("public_schedule");
  assert.deepEqual(Object.keys(data).sort(), ["day", "slots", "today"]);
  assert.ok(data.slots.length > 0);
  for (const slot of data.slots) {
    assert.deepEqual(Object.keys(slot).sort(), ["state", "time"]);
    assert.match(slot.state, /^(lewat|penuh|tersedia)$/);
  }
  for (const day of ["2020-01-01", "2099-01-01"]) {
    assert.equal((await client.rpc("public_schedule", { day })).data.day, data.today);
  }
});

test("the public price list holds only name, price and duration", async () => {
  const { data } = await visitor().rpc("public_treatments");
  assert.ok(data.length > 0);
  for (const row of data) assert.deepEqual(Object.keys(row).sort(), ["duration_minutes", "name", "price"]);
});

test("the backup needs its own secret, and being signed in does not help", async () => {
  const client = visitor();
  for (const secret of ["", "salah", null]) {
    assert.equal((await client.rpc("backup", { secret })).error?.code, "42501");
  }
  assert.ok((await client.schema("private").from("backup_access").select("*")).error);
  const staff = await signedIn("owner@contoh.test");
  assert.equal((await staff.rpc("backup", { secret: "cadangan-lokal-saja" })).error?.code, "42501");
  const { data } = await client.rpc("backup", { secret: "cadangan-lokal-saja" }); // From seed.sql, local only.
  assert.deepEqual(Object.keys(data).sort(), [...PRIVATE_TABLES].sort());
});

test("an account that is not staff sees nothing, changes nothing and cannot promote itself", async () => {
  const client = await signedIn("outsider@contoh.test");
  const { data: session } = await client.auth.getUser();
  for (const table of [...PRIVATE_TABLES, "staff"]) {
    assert.deepEqual((await client.from(table).select("*")).data, [], `read ${table}`);
  }
  assert.equal((await client.from("staff").insert({ user_id: session.user?.id })).error?.code, "42501");
  assert.equal((await client.from("customers").insert({ name: "x" })).error?.code, "42501");
  assert.deepEqual((await client.from("treatments").update({ price: 1 }).neq("id", NOBODY).select("id")).data, []);
  // Accounts can edit their own metadata, so it must never grant access.
  await client.auth.updateUser({ data: { role: "staff", is_staff: true } });
  await client.auth.refreshSession();
  assert.deepEqual((await client.from("customers").select("id")).data, []);
});

test("staff can work, but cannot delete, fake who made a visit, or add staff", async () => {
  const client = await signedIn("owner@contoh.test");
  for (const table of PRIVATE_TABLES) {
    assert.ok((await client.from(table).select("*")).data?.length, `read ${table}`);
    if (table !== "settings") {
      assert.equal((await client.from(table).delete().eq("id", NOBODY)).error?.code, "42501", `delete ${table}`);
    }
  }
  const { data: visits } = await client.from("visits").select("id").limit(1);
  const visit = client.from("visits");
  assert.equal((await visit.update({ created_by: NOBODY }).eq("id", visits?.[0].id)).error?.code, "42501");
  assert.equal((await client.from("staff").insert({ user_id: NOBODY })).error?.code, "42501");
  assert.equal(
    (await client.from("treatments").insert({ name: "x", price: -1, duration_minutes: 60 })).error?.code,
    "23514",
  );
});

test("a deleted treatment leaves the public price list, keeps its visits, and can come back", async () => {
  const staff = await signedIn("owner@contoh.test");
  const { data: visit } = await staff.from("visits").select("treatment_id, treatments(name)").limit(1).single();
  assert.ok(visit);
  const seen = async () => (await visitor().rpc("public_treatments")).data.length;
  const set = async (deleted_at: string | null) =>
    (await staff.from("treatments").update({ deleted_at }).eq("id", visit.treatment_id)).error;
  const before = await seen();
  try {
    assert.equal(await set(new Date().toISOString()), null);
    assert.equal(await seen(), before - 1);
    const { data: same } = await staff
      .from("visits")
      .select("treatment_id, treatments(name)")
      .eq("treatment_id", visit.treatment_id)
      .limit(1)
      .single();
    assert.deepEqual(same, visit);
  } finally {
    assert.equal(await set(null), null);
  }
});

test("the WhatsApp number is public only while booking is on, and needs a real number", async () => {
  const staff = await signedIn("owner@contoh.test");
  const columns = "booking_enabled, booking_phone, booking_message";
  const { data: before } = await staff.from("settings").select(columns).single();
  assert.ok(before);
  const set = async (values: object) => (await staff.from("settings").update(values).eq("id", true)).error;
  const seen = async () => (await visitor().rpc("public_booking")).data;
  try {
    assert.equal(await set({ booking_enabled: false, booking_phone: "0800-0000-0000" }), null);
    assert.equal(await seen(), null);
    assert.equal(await set({ booking_enabled: true }), null);
    assert.deepEqual(Object.keys(await seen()).sort(), [
      "closing_time",
      "message",
      "opening_time",
      "phone",
      "spa_name",
      "time_zone",
    ]);
    assert.equal((await set({ booking_phone: "abc" }))?.code, "23514");
    assert.ok((await visitor().from("settings").update({ booking_phone: "0" }).eq("id", true)).error);
  } finally {
    assert.equal(await set(before), null);
  }
});
