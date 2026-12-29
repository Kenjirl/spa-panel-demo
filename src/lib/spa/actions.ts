"use server";

import { CUSTOMER_COLUMNS, RESOURCE_COLUMNS, staffClient, TREATMENT_COLUMNS, toVisit, VISIT_COLUMNS } from "./data";
import type { Customer, Resource, Settings, Treatment, Visit } from "./types";

export type Saved<T> = { data: T } | { error: string };

// Anyone can call these functions directly, so each one checks for staff, picks its own columns,
// and leaves the values to the database's checks.
async function save<T>(table: string, values: object, columns: string, id?: string): Promise<Saved<T>> {
  const supabase = await staffClient();
  if (!supabase) return { error: "Sesi Anda sudah berakhir. Masuk lagi, lalu ulangi." };
  const query =
    id === undefined ? supabase.from(table).insert(values) : supabase.from(table).update(values).eq("id", id);
  const { data, error } = await query.select(columns).single();
  if (error) {
    console.error(`Saving ${table} failed: ${error.code}`);
    return { error: "Tidak tersimpan. Periksa isiannya, lalu coba lagi." };
  }
  return { data: data as T };
}

export async function saveCustomer({ name, phone, birthday, notes }: Omit<Customer, "id">, id?: string) {
  return save<Customer>("customers", { name, phone, birthday, notes }, CUSTOMER_COLUMNS, id);
}

export async function saveTreatment(treatment: Omit<Treatment, "id">, id?: string) {
  const { name, price, duration_minutes, revisit_days, active } = treatment;
  return save<Treatment>("treatments", { name, price, duration_minutes, revisit_days, active }, TREATMENT_COLUMNS, id);
}

/** Only hides the record. Nothing in the panel can really delete one. */
export async function setDeleted(kind: "customers" | "treatments", id: string, deleted: boolean) {
  const values = { deleted_at: deleted ? new Date().toISOString() : null };
  return kind === "treatments"
    ? save<Treatment>("treatments", values, TREATMENT_COLUMNS, String(id))
    : save<Customer>("customers", values, CUSTOMER_COLUMNS, String(id));
}

export async function saveResource(kind: "therapists" | "rooms", { name, active }: Omit<Resource, "id">, id?: string) {
  return save<Resource>(kind === "rooms" ? "rooms" : "therapists", { name, active }, RESOURCE_COLUMNS, id);
}

export async function saveVisit(visit: Omit<Visit, "id">, id?: string): Promise<Saved<Visit>> {
  const {
    customer_id,
    treatment_id,
    therapist_id,
    room_id,
    starts_at,
    ends_at,
    status,
    price,
    next_visit_date,
    notes,
  } = visit;
  const saved = await save<Visit>(
    "visits",
    { customer_id, treatment_id, therapist_id, room_id, starts_at, ends_at, status, price, next_visit_date, notes },
    VISIT_COLUMNS,
    id,
  );
  return "error" in saved ? saved : { data: toVisit(saved.data) };
}

/** Changes only these two columns, so it cannot undo what a colleague just changed on the same visit. */
export async function saveVisitStatus(
  id: string,
  { status, next_visit_date }: Pick<Visit, "status" | "next_visit_date">,
): Promise<Saved<Visit>> {
  const saved = await save<Visit>("visits", { status, next_visit_date }, VISIT_COLUMNS, String(id));
  return "error" in saved ? saved : { data: toVisit(saved.data) };
}

export async function saveSettings(settings: Settings): Promise<Saved<null>> {
  const { spa_name, opening_time, closing_time, time_zone, whatsapp_message } = settings;
  const { booking_enabled, booking_phone, booking_message } = settings;
  const supabase = await staffClient();
  if (!supabase) return { error: "Sesi Anda sudah berakhir. Masuk lagi, lalu ulangi." };
  const { data, error } = await supabase
    .from("settings")
    .update({
      spa_name,
      opening_time,
      closing_time,
      time_zone,
      whatsapp_message,
      booking_enabled,
      booking_phone,
      booking_message,
    })
    .eq("id", true)
    .select("spa_name");
  if (error || data.length !== 1) return { error: "Tidak tersimpan. Periksa isiannya, lalu coba lagi." };
  return { data: null };
}
