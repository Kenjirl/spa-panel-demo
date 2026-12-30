import { isSignedIn, loadSpa, storeSpa, withCommission } from "./data";
import type {
  Customer,
  Expense,
  Resource,
  ResourceInput,
  Settings,
  SpaData,
  Therapist,
  Treatment,
  Visit,
} from "./types";

export type Saved<T> = { data: T } | { error: string };

const NOT_SAVED = "Browser ini tidak mengizinkan penyimpanan, jadi perubahan tidak tersimpan.";

/** Reads the latest data first, so a change made in another tab is not lost. */
function store(change: Partial<SpaData>) {
  try {
    if (!isSignedIn()) return "Sesi Anda sudah berakhir. Masuk lagi, lalu ulangi.";
    storeSpa({ ...loadSpa(), ...change });
    return null;
  } catch {
    return NOT_SAVED;
  }
}

async function save<T extends { id: string }>(
  table: Exclude<keyof SpaData, "settings">,
  values: Partial<T>,
  id: string = crypto.randomUUID(),
): Promise<Saved<T>> {
  const rows = loadSpa()[table] as unknown as T[];
  const previous = rows.find((row) => row.id === id);
  const data = { ...previous, ...values, id } as T;
  const error = store({ [table]: previous ? rows.map((row) => (row.id === id ? data : row)) : [...rows, data] });
  return error ? { error } : { data };
}

export const saveCustomer = (customer: Omit<Customer, "id">, id?: string) => save<Customer>("customers", customer, id);

export const saveTreatment = (treatment: Omit<Treatment, "id">, id?: string) =>
  save<Treatment>("treatments", treatment, id);

/** Only hides the record. */
export const setDeleted = (kind: "customers" | "treatments" | "expenses", id: string, deleted: boolean) =>
  save<Customer | Treatment | Expense>(kind, { deleted_at: deleted ? new Date().toISOString() : null }, id);

export function saveResource(kind: "therapists" | "rooms", resource: ResourceInput, id?: string) {
  const { name, active, commission_percent } = resource;
  if (kind === "rooms") return save<Resource>(kind, { name, active }, id);
  const previous = loadSpa().therapists.find((therapist) => therapist.id === id);
  const commission = commission_percent ?? previous?.commission_percent ?? 0;
  return save<Therapist>(kind, { name, active, commission_percent: commission }, id);
}

export const saveExpense = (expense: Omit<Expense, "id">, id?: string) => save<Expense>("expenses", expense, id);

function changeVisit({ commission_percent: _, ...change }: Partial<Visit>, id?: string) {
  const { visits, therapists } = loadSpa();
  const previous = visits.find((visit) => visit.id === id);
  return save<Visit>("visits", withCommission({ ...previous, ...change } as Visit, previous, therapists), id);
}

export const saveVisit = (visit: Omit<Visit, "id">, id?: string) => changeVisit(visit, id);

export const saveVisitStatus = (id: string, change: Pick<Visit, "status" | "next_visit_date">) =>
  changeVisit(change, id);

export const savePayment = (id: string, payment_method: Visit["payment_method"]) => changeVisit({ payment_method }, id);

export async function saveSettings(settings: Settings): Promise<Saved<null>> {
  const error = store({ settings });
  return error ? { error } : { data: null };
}
