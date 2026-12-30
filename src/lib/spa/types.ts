export type VisitStatus = "booking" | "hadir" | "tidak_datang" | "batal";

export type PaymentMethod = "tunai" | "qris" | "transfer";
export type ExpenseCategory = "bahan" | "sewa" | "utilitas" | "gaji" | "peralatan" | "lainnya";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  birthday: string | null;
  notes: string;
  /** Set when deleted. The record stays, because visits point to it. */
  deleted_at?: string | null;
}

export interface Treatment {
  id: string;
  name: string;
  price: number;
  duration_minutes: number;
  revisit_days: number | null;
  active: boolean;
  /** Set when deleted. The record stays, because visits point to it. */
  deleted_at?: string | null;
}

/** A therapist or a room. */
export interface Resource {
  id: string;
  name: string;
  active: boolean;
}

export interface Therapist extends Resource {
  commission_percent: number;
}

/** A new commission is only for visits from now on: the database keeps the old one on past visits. */
export type ResourceInput = Omit<Resource, "id"> & Partial<Pick<Therapist, "commission_percent">>;

/** Dates are "YYYY-MM-DD" and times "YYYY-MM-DDTHH:mm", both in the spa's own time zone. */
export interface Visit {
  id: string;
  customer_id: string;
  treatment_id: string;
  therapist_id: string;
  room_id: string | null;
  starts_at: string;
  ends_at: string;
  status: VisitStatus;
  price: number;
  /** Null until the visit is Hadir and staff recorded it. */
  payment_method: PaymentMethod | null;
  /** The therapist's percentage when the visit became Hadir. Set by the database. */
  commission_percent: number | null;
  next_visit_date: string | null;
  notes: string;
}

export interface Expense {
  id: string;
  spent_on: string;
  category: ExpenseCategory;
  amount: number;
  notes: string;
  deleted_at?: string | null;
}

export interface Settings {
  spa_name: string;
  opening_time: string;
  closing_time: string;
  time_zone: string;
  whatsapp_message: string;
  booking_enabled: boolean;
  booking_phone: string;
  booking_message: string;
}

export interface SpaData {
  customers: Customer[];
  treatments: Treatment[];
  therapists: Therapist[];
  rooms: Resource[];
  visits: Visit[];
  expenses: Expense[];
  settings: Settings;
}
