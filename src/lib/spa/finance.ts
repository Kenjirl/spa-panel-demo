import { dateOf, diffMinutes } from "./dates.ts";
import type { Expense, ExpenseCategory, PaymentMethod, Visit } from "./types.ts";

export const PAYMENT_LABELS: Record<PaymentMethod, string> = { tunai: "Tunai", qris: "QRIS", transfer: "Transfer" };

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  bahan: "Bahan & produk",
  sewa: "Sewa",
  utilitas: "Listrik & air",
  gaji: "Gaji",
  peralatan: "Peralatan",
  lainnya: "Lainnya",
};

export const commissionOf = ({ price, commission_percent }: Visit) =>
  Math.round((price * (commission_percent ?? 0)) / 100);

/** What was done in these visits. Only the ones marked Hadir count. */
export function workOf(visits: Visit[]) {
  const attended = visits.filter((visit) => visit.status === "hadir");
  return {
    visits: attended.length,
    days: new Set(attended.map((visit) => dateOf(visit.starts_at))).size,
    minutes: attended.reduce((sum, visit) => sum + diffMinutes(visit.starts_at, visit.ends_at), 0),
    income: attended.reduce((sum, visit) => sum + visit.price, 0),
    commission: attended.reduce((sum, visit) => sum + commissionOf(visit), 0),
  };
}

export interface Total {
  key: string;
  count: number;
  amount: number;
  commission: number;
}

/** Adds up per key, the largest amount first. */
function totals<T>(items: T[], keyOf: (item: T) => string, amountOf: (item: T) => number, extra?: (item: T) => number) {
  return [...Map.groupBy(items, keyOf)]
    .map(
      ([key, own]): Total => ({
        key,
        count: own.length,
        amount: own.reduce((sum, item) => sum + amountOf(item), 0),
        commission: extra ? own.reduce((sum, item) => sum + extra(item), 0) : 0,
      }),
    )
    .sort((a, b) => b.amount - a.amount);
}

/** One month, "YYYY-MM". Only visits marked Hadir bring in money. An empty payment key means it was not recorded. */
export function monthSummary(visits: Visit[], expenses: Expense[], month: string) {
  const paid = visits.filter((visit) => visit.status === "hadir" && visit.starts_at.startsWith(month));
  const spent = expenses.filter((expense) => !expense.deleted_at && expense.spent_on.startsWith(month));
  const price = (visit: Visit) => visit.price;

  const { income, commission } = workOf(paid);
  const expense = spent.reduce((sum, item) => sum + item.amount, 0);
  return {
    income,
    commission,
    expense,
    profit: income - commission - expense,
    byPayment: totals(paid, (visit) => visit.payment_method ?? "", price),
    byTreatment: totals(paid, (visit) => visit.treatment_id, price, commissionOf),
    byTherapist: totals(paid, (visit) => visit.therapist_id, price, commissionOf),
    byCategory: totals(
      spent,
      (item) => item.category,
      (item) => item.amount,
    ),
    unrecorded: paid.filter((visit) => !visit.payment_method),
    expenses: spent.toSorted((a, b) => b.spent_on.localeCompare(a.spent_on)),
  };
}
