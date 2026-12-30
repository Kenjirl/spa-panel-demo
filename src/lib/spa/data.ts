import "server-only";

import { cache } from "react";

import { sessionClient, visitorClient } from "@/lib/supabase/server";

import type { Customer, Expense, Resource, Settings, SpaData, Therapist, Treatment, Visit } from "./types";

export const VISIT_COLUMNS =
  "id, customer_id, treatment_id, therapist_id, room_id, starts_at, ends_at, status, price, payment_method, commission_percent, next_visit_date, notes";
export const CUSTOMER_COLUMNS = "id, name, phone, birthday, notes, deleted_at";
export const TREATMENT_COLUMNS = "id, name, price, duration_minutes, revisit_days, active, deleted_at";
export const RESOURCE_COLUMNS = "id, name, active";
export const THERAPIST_COLUMNS = "id, name, active, commission_percent";
export const EXPENSE_COLUMNS = "id, spent_on, category, amount, notes, deleted_at";
const SETTINGS_COLUMNS =
  "spa_name, opening_time, closing_time, time_zone, whatsapp_message, booking_enabled, booking_phone, booking_message";

/** The database adds seconds to times, the app does not use them. */
export const toVisit = (row: Visit): Visit => ({
  ...row,
  starts_at: row.starts_at.slice(0, 16),
  ends_at: row.ends_at.slice(0, 16),
});

type Client = Awaited<ReturnType<typeof sessionClient>>;

/** A database client for signed-in staff, or null for anyone else. Every read and write of private data starts here. */
export const staffClient = cache(async (): Promise<Client | null> => {
  const supabase = await sessionClient();
  // getUser asks Supabase itself, so a removed account loses access at once.
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: staff, error } = await supabase
    .from("staff")
    .select("user_id")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (error) throw new Error(`Staff check failed: ${error.code}`);
  return staff ? supabase : null;
});

const PAGE = 1000;

/** Supabase returns at most 1000 rows a time and does not say when it cut some off. */
async function all<T>(supabase: Client, table: string, columns: string): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .order("created_at")
      .order("id")
      .range(rows.length, rows.length + PAGE - 1);
    if (error) throw new Error(`Loading ${table} failed: ${error.code}`);
    rows.push(...(data as T[]));
    if (data.length < PAGE) return rows;
  }
}

/** shortcut: loads every visit at once, load by date range when there are more than about 10,000. */
export async function loadSpa(supabase: Client): Promise<SpaData> {
  const [customers, treatments, therapists, rooms, visits, expenses, settings] = await Promise.all([
    all<Customer>(supabase, "customers", CUSTOMER_COLUMNS),
    all<Treatment>(supabase, "treatments", TREATMENT_COLUMNS),
    all<Therapist>(supabase, "therapists", THERAPIST_COLUMNS),
    all<Resource>(supabase, "rooms", RESOURCE_COLUMNS),
    all<Visit>(supabase, "visits", VISIT_COLUMNS),
    all<Expense>(supabase, "expenses", EXPENSE_COLUMNS),
    supabase.from("settings").select(SETTINGS_COLUMNS).single<Settings>(),
  ]);
  if (settings.error) throw new Error(`Loading settings failed: ${settings.error.code}`);
  const { opening_time, closing_time } = settings.data;
  return {
    customers,
    treatments,
    therapists,
    rooms,
    visits: visits.map(toVisit),
    expenses,
    settings: { ...settings.data, opening_time: opening_time.slice(0, 5), closing_time: closing_time.slice(0, 5) },
  };
}

export type PublicTreatment = Pick<Treatment, "name" | "price" | "duration_minutes">;

export async function loadPublicTreatments() {
  const { data, error } = await visitorClient().rpc("public_treatments", undefined, { get: true });
  if (error) throw new Error(`Loading public treatments failed: ${error.code}`);
  return data as PublicTreatment[];
}

export interface PublicSchedule {
  today: string;
  day: string;
  slots: { time: string; state: "lewat" | "penuh" | "tersedia" }[];
}

/** The database only shows today and the next 30 days, and falls back to today. */
export async function loadPublicSchedule(day?: string) {
  const { data, error } = await visitorClient().rpc("public_schedule", day ? { day } : undefined, { get: true });
  if (error) throw new Error(`Loading public schedule failed: ${error.code}`);
  return data as PublicSchedule;
}

export interface PublicBooking {
  spa_name: string;
  time_zone: string;
  opening_time: string;
  closing_time: string;
  phone: string;
  message: string;
}

/** Null while booking is switched off in Pengaturan. */
export async function loadPublicBooking() {
  const { data, error } = await visitorClient().rpc("public_booking", undefined, { get: true });
  if (error) throw new Error(`Loading public booking failed: ${error.code}`);
  return data as PublicBooking | null;
}
