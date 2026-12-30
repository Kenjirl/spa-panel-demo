import { addDays, diffDays, nowIn } from "./dates.ts";
import { buildVisit } from "./rules.ts";
import type {
  Customer,
  Expense,
  ExpenseCategory,
  PaymentMethod,
  Resource,
  Settings,
  Therapist,
  Treatment,
  Visit,
  VisitStatus,
} from "./types.ts";

/** Public on purpose: it only opens the demo in the visitor's own browser. */
export const DEMO_LOGIN = { email: "owner@contoh.test", password: "demo-spa-panel" };

/** The day the sample was written. Every date moves with today, so the sample never looks old. */
const SAMPLE_DAY = "2026-12-28";

const settings: Settings = {
  spa_name: "Spa Panel",
  opening_time: "09:00",
  closing_time: "18:00",
  time_zone: "Asia/Jakarta",
  whatsapp_message: "Halo {nama}, sudah waktunya untuk {perawatan} berikutnya di {spa}. Mau kami bantu jadwalkan?",
  booking_enabled: true,
  booking_phone: "0812-0000-0000",
  booking_message: "Halo {spa}, saya ingin booking {perawatan} pada {tanggal} jam {jam}. Apakah masih tersedia?",
};

const treatments: Treatment[] = (
  [
    ["Facial", 250_000, 60, 30],
    ["Swedish massage", 300_000, 60, 14],
    ["Hot stone massage", 400_000, 90, 21],
    ["Body scrub", 275_000, 60, 30],
    ["Foot reflexology", 150_000, 30, 14],
    ["Hair spa", 200_000, 60, 21],
    ["Acne treatment", 350_000, 60, 14],
    ["Full spa package", 750_000, 120, 45],
  ] as const
).map(([name, price, duration_minutes, revisit_days]) => ({
  id: name,
  name,
  price,
  duration_minutes,
  revisit_days,
  active: true,
}));

const customers: Customer[] = (
  [
    ["Ani Wijaya", "1985-03-12", "Kulit sensitif"],
    ["Rina Kusuma", "1990-07-02", ""],
    ["Maya Lestari", "1978-11-25", "Alergi minyak lavender"],
    ["Lina Hartono", "1995-01-18", ""],
    ["Budi Santoso", "1982-05-09", "Nyeri punggung bawah"],
    ["Citra Dewanti", "1998-09-30", ""],
    ["Tika Rahma", "1988-12-31", "Lebih suka terapis Sari"],
    ["Yuni Pratiwi", "1975-04-04", "Tekanan darah tinggi"],
    ["Nadia Putri", "2000-08-21", ""],
    ["Hendra Gunawan", "1980-02-14", ""],
    ["Sinta Maharani", "1993-06-06", "Alergi kacang"],
    ["Wulan Sari", "1987-10-10", ""],
  ] as const
).map(([name, birthday, notes], index) => ({
  id: name,
  name,
  phone: `0812-0000-00${String(index + 1).padStart(2, "0")}`,
  birthday,
  notes,
}));

// Owner is the real default. Sari and Dewi are only here to test a jadwal with several therapists.
const COMMISSION: Record<string, number> = { Owner: 0, Sari: 40, Dewi: 30 };
const therapists: Therapist[] = Object.entries(COMMISSION).map(([name, commission_percent]) => ({
  id: name,
  name,
  active: true,
  commission_percent,
}));
const rooms: Resource[] = ["Ruang 1", "Ruang 2", "Ruang 3"].map((name) => ({ id: name, name, active: true }));
const ROOM_OF: Record<string, string> = { Sari: "Ruang 1", Dewi: "Ruang 2", Owner: "Ruang 3" };

type Row = [
  start: string,
  customer: string,
  treatment: string,
  therapist: string,
  VisitStatus,
  price?: number,
  notes?: string,
];

const rows: Row[] = [
  ["2026-10-27T10:00", "Ani Wijaya", "Facial", "Dewi", "hadir"],
  ["2026-10-30T10:00", "Lina Hartono", "Facial", "Owner", "hadir"],
  ["2026-11-08T10:00", "Sinta Maharani", "Full spa package", "Sari", "hadir"],
  ["2026-11-10T13:00", "Maya Lestari", "Hot stone massage", "Owner", "hadir"],
  ["2026-11-13T10:00", "Tika Rahma", "Hair spa", "Sari", "hadir"],
  ["2026-11-14T13:00", "Rina Kusuma", "Swedish massage", "Dewi", "hadir"],
  ["2026-11-18T15:00", "Yuni Pratiwi", "Foot reflexology", "Owner", "hadir"],
  ["2026-11-20T11:00", "Budi Santoso", "Swedish massage", "Sari", "hadir"],
  ["2026-11-22T11:00", "Nadia Putri", "Body scrub", "Owner", "hadir"],
  ["2026-11-25T09:00", "Citra Dewanti", "Acne treatment", "Owner", "hadir"],
  ["2026-11-27T09:00", "Ani Wijaya", "Facial", "Owner", "hadir"],
  ["2026-11-28T10:00", "Rina Kusuma", "Swedish massage", "Sari", "hadir"],
  ["2026-11-30T14:00", "Lina Hartono", "Facial", "Dewi", "hadir"],
  ["2026-12-01T16:00", "Yuni Pratiwi", "Foot reflexology", "Dewi", "hadir"],
  ["2026-12-02T11:00", "Maya Lestari", "Hot stone massage", "Sari", "hadir"],
  ["2026-12-04T16:00", "Budi Santoso", "Swedish massage", "Sari", "hadir"],
  ["2026-12-05T11:00", "Tika Rahma", "Hair spa", "Dewi", "hadir"],
  ["2026-12-07T13:00", "Hendra Gunawan", "Swedish massage", "Owner", "hadir"],
  ["2026-12-09T16:00", "Citra Dewanti", "Acne treatment", "Dewi", "hadir"],
  ["2026-12-15T09:00", "Rina Kusuma", "Swedish massage", "Sari", "hadir"],
  ["2026-12-15T14:00", "Nadia Putri", "Facial", "Dewi", "tidak_datang", undefined, "Tidak menjawab telepon"],
  ["2026-12-16T09:00", "Yuni Pratiwi", "Foot reflexology", "Owner", "hadir"],
  ["2026-12-18T11:00", "Budi Santoso", "Swedish massage", "Sari", "hadir"],
  ["2026-12-18T11:00", "Sinta Maharani", "Body scrub", "Owner", "batal", undefined, "Sakit, akan menghubungi lagi"],
  ["2026-12-19T10:00", "Wulan Sari", "Facial", "Dewi", "hadir"],
  ["2026-12-23T15:00", "Lina Hartono", "Hair spa", "Sari", "hadir", 180_000, "Diskon pelanggan setia"],
  ["2026-12-23T16:00", "Citra Dewanti", "Acne treatment", "Dewi", "hadir"],
  ["2026-12-28T09:00", "Wulan Sari", "Hair spa", "Sari", "hadir"],
  ["2026-12-28T10:00", "Ani Wijaya", "Facial", "Sari", "booking"],
  ["2026-12-28T11:00", "Tika Rahma", "Swedish massage", "Dewi", "booking"],
  ["2026-12-28T13:00", "Maya Lestari", "Body scrub", "Sari", "booking"],
  ["2026-12-28T13:00", "Lina Hartono", "Facial", "Dewi", "booking"],
  ["2026-12-28T14:30", "Budi Santoso", "Hot stone massage", "Owner", "booking"],
  ["2026-12-28T16:00", "Citra Dewanti", "Foot reflexology", "Dewi", "booking"],
  ["2026-12-29T10:00", "Citra Dewanti", "Acne treatment", "Dewi", "booking"],
  ["2026-12-29T14:00", "Lina Hartono", "Foot reflexology", "Sari", "booking"],
  ["2026-12-30T09:30", "Tika Rahma", "Hair spa", "Sari", "booking"],
  ["2026-12-30T13:00", "Sinta Maharani", "Full spa package", "Owner", "booking"],
  ["2026-12-31T11:00", "Budi Santoso", "Swedish massage", "Dewi", "booking"],
  ["2027-01-02T10:00", "Lina Hartono", "Facial", "Sari", "booking"],
  ["2027-01-02T10:00", "Budi Santoso", "Swedish massage", "Owner", "booking", 325_000],
  ["2027-01-03T13:00", "Maya Lestari", "Hot stone massage", "Dewi", "booking"],
  ["2027-01-05T11:00", "Ani Wijaya", "Swedish massage", "Sari", "booking", 325_000],
  ["2027-01-08T14:00", "Citra Dewanti", "Acne treatment", "Dewi", "booking"],
];

const PAYMENTS: PaymentMethod[] = ["tunai", "qris", "transfer"];

const expenseRows: [date: string, ExpenseCategory, amount: number, notes: string][] = [
  ["2026-11-02", "sewa", 1_500_000, "Sewa bulan November"],
  ["2026-11-12", "bahan", 320_000, "Minyak pijat dan masker"],
  ["2026-12-01", "sewa", 1_500_000, "Sewa bulan Desember"],
  ["2026-12-08", "bahan", 275_000, "Minyak pijat"],
  ["2026-12-20", "utilitas", 410_000, "Listrik dan air"],
  ["2026-12-27", "peralatan", 180_000, "Handuk"],
];

export function createSampleData(today = nowIn(settings.time_zone).slice(0, 10)) {
  const shift = diffDays(SAMPLE_DAY, today);
  const treatmentByName = new Map(treatments.map((treatment) => [treatment.name, treatment]));

  const visits = rows.map(([start, customer, treatmentName, therapist, status, price, notes = ""], index): Visit => {
    const treatment = treatmentByName.get(treatmentName);
    if (!treatment) throw new Error(`Unknown sample treatment: ${treatmentName}`);
    const visit = buildVisit(
      `sample-${index + 1}`,
      {
        customer_id: customer,
        treatment_id: treatment.id,
        therapist_id: therapist,
        room_id: ROOM_OF[therapist] ?? null,
        starts_at: `${addDays(start.slice(0, 10), shift)}${start.slice(10)}`,
        status,
        price: price ?? treatment.price,
        // The last three are left open, to show what is not recorded yet.
        payment_method: index < 25 ? PAYMENTS[index % 3] : null,
        notes,
      },
      treatment,
    );
    return status === "hadir" ? { ...visit, commission_percent: COMMISSION[therapist] } : visit;
  });
  const expenses = expenseRows.map(
    ([date, category, amount, note], index): Expense => ({
      id: `expense-${index + 1}`,
      spent_on: addDays(date, shift),
      category,
      amount,
      notes: note,
    }),
  );

  return { settings, treatments, customers, therapists, rooms, visits, expenses };
}
