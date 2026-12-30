import { useSyncExternalStore } from "react";

import { addDays, dateOf, minutesOfDay, nowIn, toTime } from "./dates.ts";
import { createSampleData } from "./sample-data.ts";
import type { SpaData, Therapist, Treatment, Visit } from "./types.ts";

// The demo has no database. It starts from sample-data.ts, and changes stay in the visitor's own browser.

const DATA_KEY = "spa-panel-demo";
const SIGNED_IN_KEY = "spa-panel-demo-masuk";

let shown: { saved: string | null; data: SpaData } | undefined;

export function loadSpa(): SpaData {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(DATA_KEY);
  } catch {
    // Some browsers block storage. The demo can still be looked at.
  }
  if (!shown || shown.saved !== saved) {
    let data: SpaData | null = null;
    try {
      data = JSON.parse(saved ?? "null");
    } catch {
      // Unreadable, so start again from the sample.
    }
    shown = { saved, data: data ? upgrade(data) : createSampleData() };
  }
  return shown.data;
}

/** Data saved before Keuangan existed has no expenses, payments or commission. */
function upgrade(data: SpaData): SpaData {
  if (data.expenses) return data;
  const sample = createSampleData();
  const therapists = data.therapists.map((therapist) => ({
    ...therapist,
    commission_percent: sample.therapists.find(({ id }) => id === therapist.id)?.commission_percent ?? 0,
  }));
  const visits = data.visits.map((visit) => withCommission({ ...visit, payment_method: null }, undefined, therapists));
  return { ...data, therapists, visits, expenses: sample.expenses };
}

/** Throws when the browser blocks or has run out of storage. */
export function storeSpa(data: SpaData) {
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
}

export const resetSpa = () => localStorage.removeItem(DATA_KEY);

/** Only shows how signing in works. It protects nothing. */
export function isSignedIn() {
  try {
    return localStorage.getItem(SIGNED_IN_KEY) !== null;
  } catch {
    return false;
  }
}
export const setSignedIn = (signedIn: boolean) =>
  signedIn ? localStorage.setItem(SIGNED_IN_KEY, "ya") : localStorage.removeItem(SIGNED_IN_KEY);

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

/** Null until the page runs in a browser. Follows changes made in another tab. */
export const useSpaData = () => useSyncExternalStore(subscribe, loadSpa, () => null);

// The rest does what the database does on the main branch.

/** Keeps the therapist's percentage from the moment a visit became Hadir. */
export function withCommission(visit: Visit, previous: Visit | undefined, therapists: Therapist[]): Visit {
  if (visit.status !== "hadir") return { ...visit, payment_method: null, commission_percent: null };
  const kept = previous?.therapist_id === visit.therapist_id ? previous.commission_percent : null;
  const current = therapists.find(({ id }) => id === visit.therapist_id)?.commission_percent ?? 0;
  return { ...visit, commission_percent: kept ?? current };
}

export type PublicTreatment = Pick<Treatment, "name" | "price" | "duration_minutes">;

export const publicTreatments = (data: SpaData): PublicTreatment[] =>
  data.treatments.filter(({ active, deleted_at }) => active && !deleted_at);

export interface PublicSchedule {
  today: string;
  day: string;
  slots: { time: string; state: "lewat" | "penuh" | "tersedia" }[];
}

/** One day in half hours. "penuh" means every active therapist is busy. Only today and the next 30 days. */
export function publicSchedule(data: SpaData, day?: string, now = nowIn(data.settings.time_zone)): PublicSchedule {
  const { opening_time, closing_time } = data.settings;
  const today = dateOf(now);
  const shownDay = day && day >= today && day <= addDays(today, 30) ? day : today;
  const therapists = data.therapists.filter(({ active }) => active);
  const isBusy = ({ therapist_id, status, starts_at, ends_at }: Visit, id: string, start: string, end: string) =>
    therapist_id === id && (status === "booking" || status === "hadir") && starts_at < end && ends_at > start;

  const slots: PublicSchedule["slots"] = [];
  for (let minute = minutesOfDay(opening_time); minute + 30 <= minutesOfDay(closing_time); minute += 30) {
    const start = `${shownDay}T${toTime(minute)}`;
    const end = `${shownDay}T${toTime(minute + 30)}`;
    const free = therapists.some(({ id }) => !data.visits.some((visit) => isBusy(visit, id, start, end)));
    const state = free ? "tersedia" : "penuh";
    // The database counts seconds, so a slot has passed as soon as its minute has begun.
    slots.push({ time: toTime(minute), state: start <= now ? "lewat" : state });
  }
  return { today, day: shownDay, slots };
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
export function publicBooking({ settings }: SpaData): PublicBooking | null {
  if (!settings.booking_enabled) return null;
  const { spa_name, time_zone, opening_time, closing_time, booking_phone, booking_message } = settings;
  return { spa_name, time_zone, opening_time, closing_time, phone: booking_phone, message: booking_message };
}
