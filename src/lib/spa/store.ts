"use client";

import { useEffect, useState } from "react";

import { create } from "zustand";

import * as actions from "./actions";
import { nowIn } from "./dates";
import { buildVisit, type VisitInput } from "./rules";
import type { Customer, Expense, Resource, Settings, SpaData, Treatment, Visit, VisitStatus } from "./types";

export type Deletable = "customers" | "treatments" | "expenses";

interface SpaState extends SpaData {
  /** Counts saves, so a refresh that started before one is not shown over it. */
  writes: number;
  saveCustomer: (customer: Omit<Customer, "id">, id?: string) => Promise<Customer>;
  saveVisit: (visit: VisitInput, id?: string) => Promise<Visit>;
  setVisitStatus: (id: string, status: VisitStatus) => Promise<Visit>;
  setPayment: (id: string, method: Visit["payment_method"]) => Promise<Visit>;
  saveExpense: (expense: Omit<Expense, "id">, id?: string) => Promise<Expense>;
  saveCommission: (therapistId: string, percent: number) => Promise<Resource>;
  saveTreatment: (treatment: Omit<Treatment, "id">, id?: string) => Promise<Treatment>;
  saveResource: (kind: "therapists" | "rooms", resource: Omit<Resource, "id">, id?: string) => Promise<Resource>;
  setDeleted: (kind: Deletable, id: string, deleted: boolean) => Promise<void>;
  saveSettings: (settings: Settings) => Promise<void>;
}

function upsert<T extends { id: string }>(items: T[], item: T) {
  return items.some(({ id }) => id === item.id)
    ? items.map((existing) => (existing.id === item.id ? item : existing))
    : [...items, item];
}

/** Gives the saved row, or throws a message staff can read. */
async function saved<T>(request: Promise<actions.Saved<T>>) {
  const result = await request.catch(() => ({
    error: "Tidak bisa tersambung, jadi belum tersimpan. Periksa internet, lalu coba lagi.",
  }));
  if ("error" in result) throw new Error(result.error);
  return result.data;
}

/** What the screens show and change. DataGate fills it from the server, and every change is saved there first. */
export const useSpa = create<SpaState>()((set, get) => {
  const build = (input: VisitInput, previous?: Visit) => {
    const treatment = get().treatments.find((item) => item.id === input.treatment_id);
    if (!treatment) throw new Error("Perawatan tidak ditemukan");
    return buildVisit("", input, treatment, previous);
  };
  const keep = <T extends { id: string }>(key: keyof SpaData, item: T) => {
    set((state) => ({ [key]: upsert(state[key] as unknown as T[], item), writes: state.writes + 1 }));
    return item;
  };

  return {
    customers: [],
    treatments: [],
    therapists: [],
    rooms: [],
    visits: [],
    expenses: [],
    settings: {
      spa_name: "",
      opening_time: "",
      closing_time: "",
      time_zone: "Asia/Jakarta",
      whatsapp_message: "",
      booking_enabled: false,
      booking_phone: "",
      booking_message: "",
    },
    writes: 0,
    saveVisit: async (input, id) => {
      const previous = get().visits.find((visit) => visit.id === id);
      return keep("visits", await saved(actions.saveVisit(build(input, previous), id)));
    },
    setVisitStatus: async (id, status) => {
      const previous = get().visits.find((visit) => visit.id === id);
      if (!previous) throw new Error("Kunjungan tidak ditemukan");
      const { next_visit_date } = build({ ...previous, status, next_visit_date: undefined }, previous);
      return keep("visits", await saved(actions.saveVisitStatus(id, { status, next_visit_date })));
    },
    setPayment: async (id, method) => keep("visits", await saved(actions.savePayment(id, method))),
    saveExpense: async (expense, id) => keep("expenses", await saved(actions.saveExpense(expense, id))),
    saveCommission: async (id, percent) => keep("therapists", await saved(actions.saveCommission(id, percent))),
    saveCustomer: async (customer, id) => keep("customers", await saved(actions.saveCustomer(customer, id))),
    saveTreatment: async (treatment, id) => keep("treatments", await saved(actions.saveTreatment(treatment, id))),
    saveResource: async (kind, resource, id) =>
      keep(kind, await saved<Resource>(actions.saveResource(kind, resource, id))),
    setDeleted: async (kind, id, deleted) => {
      keep(kind, await saved<Customer | Treatment | Expense>(actions.setDeleted(kind, id, deleted)));
    },
    saveSettings: async (settings) => {
      await saved(actions.saveSettings(settings));
      set((state) => ({ settings, writes: state.writes + 1 }));
    },
  };
});

/** Current time in the spa's time zone, refreshed twice a minute. */
export function useNow() {
  const timeZone = useSpa((state) => state.settings.time_zone);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return nowIn(timeZone, now);
}
