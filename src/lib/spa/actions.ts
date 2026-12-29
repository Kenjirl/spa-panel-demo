import { isSignedIn, loadSpa, storeSpa } from "./data";
import type { Customer, Resource, Settings, SpaData, Treatment, Visit } from "./types";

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

/** Only hides the record, because visits point to it. */
export const setDeleted = (kind: "customers" | "treatments", id: string, deleted: boolean) =>
  save<Customer | Treatment>(kind, { deleted_at: deleted ? new Date().toISOString() : null }, id);

export const saveResource = (kind: "therapists" | "rooms", resource: Omit<Resource, "id">, id?: string) =>
  save<Resource>(kind, resource, id);

export const saveVisit = (visit: Omit<Visit, "id">, id?: string) => save<Visit>("visits", visit, id);

export const saveVisitStatus = (id: string, change: Pick<Visit, "status" | "next_visit_date">) =>
  save<Visit>("visits", change, id);

export async function saveSettings(settings: Settings): Promise<Saved<null>> {
  const error = store({ settings });
  return error ? { error } : { data: null };
}
