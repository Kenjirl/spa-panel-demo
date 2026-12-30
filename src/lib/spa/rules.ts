import { addDays, addMinutes, dateOf, diffDays, diffMinutes, minutesOfDay, timeOf } from "./dates.ts";
import type { Customer, Settings, Treatment, Visit, VisitStatus } from "./types.ts";

export const STATUS_LABELS: Record<VisitStatus, string> = {
  booking: "Booking",
  hadir: "Hadir",
  tidak_datang: "Tidak Datang",
  batal: "Batal",
};

export type VisitInput = Omit<Visit, "id" | "ends_at" | "next_visit_date" | "commission_percent"> & {
  /** Leave out to let the treatment's interval decide. */
  next_visit_date?: string | null;
};

/** Fills in the end time and next visit date. A visit keeps its own values until its date or treatment changes. */
export function buildVisit(id: string, input: VisitInput, treatment: Treatment, previous?: Visit): Visit {
  const sameTreatment = previous?.treatment_id === input.treatment_id;
  const duration =
    previous && sameTreatment ? diffMinutes(previous.starts_at, previous.ends_at) : treatment.duration_minutes;
  const visitDate = dateOf(input.starts_at);

  let nextVisit: string | null = null;
  if (input.status === "hadir") {
    const unchanged = previous?.status === "hadir" && sameTreatment && dateOf(previous.starts_at) === visitDate;
    const automatic = treatment.revisit_days ? addDays(visitDate, treatment.revisit_days) : null;
    if (input.next_visit_date !== undefined) nextVisit = input.next_visit_date;
    else nextVisit = unchanged ? previous.next_visit_date : automatic;
  }

  return {
    ...input,
    id,
    ends_at: addMinutes(input.starts_at, duration),
    next_visit_date: nextVisit,
    payment_method: input.status === "hadir" ? input.payment_method : null,
    commission_percent: previous?.commission_percent ?? null,
  };
}

/** Tidak Datang and Batal free up the slot. */
export const occupiesSlot = (visit: Visit) => visit.status === "booking" || visit.status === "hadir";

export const needsResult = (visit: Visit, today: string) =>
  visit.status === "booking" && dateOf(visit.starts_at) < today;

export function findWarnings(visit: Visit, visits: Visit[], settings: Settings, today: string): string[] {
  const warnings: string[] = [];

  if (occupiesSlot(visit)) {
    const clashes = visits.filter(
      (other) =>
        other.id !== visit.id &&
        occupiesSlot(other) &&
        other.starts_at < visit.ends_at &&
        other.ends_at > visit.starts_at,
    );
    if (clashes.some((other) => other.therapist_id === visit.therapist_id)) {
      warnings.push("Terapis sudah ada janji di jam ini");
    }
    if (visit.room_id && clashes.some((other) => other.room_id === visit.room_id)) {
      warnings.push("Ruangan sudah terpakai di jam ini");
    }
    const day = dateOf(visit.starts_at);
    if (timeOf(visit.starts_at) < settings.opening_time || visit.ends_at > `${day}T${settings.closing_time}`) {
      warnings.push("Di luar jam buka");
    }
  }

  if (needsResult(visit, today)) warnings.push("Sudah lewat, pilih hasilnya");
  return warnings;
}

export function warningsByVisit(visits: Visit[], settings: Settings, today: string) {
  const byDay = Map.groupBy(visits, (visit) => dateOf(visit.starts_at));
  return new Map(
    visits.map((visit) => [visit.id, findWarnings(visit, byDay.get(dateOf(visit.starts_at)) ?? [], settings, today)]),
  );
}

export type FollowUpStatus = "terlambat" | "minggu_ini" | "mendatang" | "sudah_booking";

export interface FollowUp {
  customer: Customer;
  lastVisit: Visit;
  dueDate: string;
  daysLeft: number;
  status: FollowUpStatus;
  bookedFor: string | null;
}

/** One row per customer who is not deleted, most urgent first, Sudah Booking at the bottom. */
export function followUps(customers: Customer[], visits: Visit[], today: string): FollowUp[] {
  const byCustomer = Map.groupBy(visits, (visit) => visit.customer_id);

  const rows = customers.flatMap((customer): FollowUp[] => {
    if (customer.deleted_at) return [];
    const own = byCustomer.get(customer.id) ?? [];
    const attended = own.filter((visit) => visit.status === "hadir");
    const lastDay = attended.map((visit) => dateOf(visit.starts_at)).reduce((a, b) => (a > b ? a : b), "");
    const due = attended
      .filter((visit) => dateOf(visit.starts_at) === lastDay && visit.next_visit_date)
      .sort((a, b) => (a.next_visit_date ?? "").localeCompare(b.next_visit_date ?? ""))[0];
    if (!due?.next_visit_date) return [];

    const bookedFor =
      own
        .filter((visit) => visit.status === "booking" && dateOf(visit.starts_at) >= today)
        .map((visit) => visit.starts_at)
        .sort()[0] ?? null;
    const daysLeft = diffDays(today, due.next_visit_date);

    let status: FollowUpStatus = "mendatang";
    if (bookedFor) status = "sudah_booking";
    else if (daysLeft < 0) status = "terlambat";
    else if (daysLeft <= 7) status = "minggu_ini";

    return [{ customer, lastVisit: due, dueDate: due.next_visit_date, daysLeft, status, bookedFor }];
  });

  return rows.sort(
    (a, b) => Number(a.bookedFor !== null) - Number(b.bookedFor !== null) || a.dueDate.localeCompare(b.dueDate),
  );
}

/** wa.me needs the country code without "+" or a leading zero. Returns null when there is no usable number. */
export function whatsappNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 9) return null;
  if (digits.startsWith("62")) return digits;
  return `62${digits.replace(/^0/, "")}`;
}

/** The invented sample numbers. They could belong to real people, so never message them. */
export const isSamplePhone = (phone: string) => phone.startsWith("0812-0000-00");

/** Replaces {nama} and the like. Unknown placeholders stay as typed. */
export const fillMessage = (message: string, values: Record<string, string>) =>
  message.replace(/\{(\w+)\}/g, (placeholder, key) => values[key] ?? placeholder);

/** Whether every half hour the treatment touches is free, from opening to closing. */
export function isFree(slots: { time: string; state: string }[], time: string, durationMinutes: number) {
  const start = minutesOfDay(time);
  const end = start + durationMinutes;
  const touched = slots.filter((slot) => minutesOfDay(slot.time) < end && minutesOfDay(slot.time) + 30 > start);
  return (
    touched.length > 0 &&
    minutesOfDay(touched[0].time) <= start &&
    minutesOfDay(touched[touched.length - 1].time) + 30 >= end &&
    touched.every((slot) => slot.state === "tersedia")
  );
}
