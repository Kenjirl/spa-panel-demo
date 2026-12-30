"use client";

import { useState } from "react";

import Link from "next/link";

import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { addMonths, dateOf, formatDate } from "@/lib/spa/dates";
import { CATEGORY_LABELS, monthSummary, PAYMENT_LABELS } from "@/lib/spa/finance";
import { useNow, useSpa } from "@/lib/spa/store";
import type { Expense, ExpenseCategory, PaymentMethod } from "@/lib/spa/types";
import { formatRupiah } from "@/lib/utils";

import { DeleteButton, DeletedList, expenseName } from "../../_components/delete-button";
import { MonthNav } from "../../_components/month-nav";
import { PageHeader } from "../../_components/page-header";
import { PanelTabs } from "../../_components/panel-tabs";
import { PaymentSelect } from "../../_components/payment-select";
import { Totals } from "../../_components/totals";
import { useNames } from "../../_components/use-names";
import { ExpenseForm } from "./expense-form";

export function Keuangan() {
  const { visits, expenses } = useSpa();
  const names = useNames();
  const today = dateOf(useNow());
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const [tab, setTab] = useState<"ringkasan" | "bayar" | "terapis" | "perawatan" | "pengeluaran">("ringkasan");
  const [editing, setEditing] = useState<Expense | "new" | null>(null);

  const current = monthSummary(visits, expenses, month);
  const previous = monthSummary(visits, expenses, addMonths(month, -1));
  const monthName = formatDate(`${month}-01`, "month");
  const previousName = formatDate(`${addMonths(month, -1)}-01`, "month");

  return (
    <>
      <PageHeader title="Keuangan" description="Pemasukan dihitung dari kunjungan Hadir, sesuai tanggal kunjungannya.">
        <Button size="lg" onClick={() => setEditing("new")}>
          Catat pengeluaran
        </Button>
      </PageHeader>

      <MonthNav month={month} thisMonth={thisMonth} onChange={setMonth} />
      <PanelTabs
        label="Rincian keuangan"
        value={tab}
        onChange={setTab}
        tabs={[
          {
            value: "ringkasan",
            label: "Ringkasan",
            content: (
              <>
                {" "}
                <div className="bg-card rounded-lg border p-4 md:p-6">
                  <table className="w-full tabular-nums">
                    <caption className="sr-only">
                      Laba {monthName}, dibandingkan dengan {previousName}
                    </caption>
                    <thead>
                      <tr className="text-muted-foreground text-sm">
                        <td />
                        <th scope="col" className="pb-2 text-right font-normal">
                          {monthName}
                        </th>
                        <th scope="col" className="hidden pb-2 text-right font-normal sm:table-cell">
                          {previousName}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <StatementRow label="Pemasukan" amount={current.income} before={previous.income} />
                      <StatementRow label="Komisi terapis" amount={-current.commission} before={-previous.commission} />
                      <StatementRow label="Pengeluaran" amount={-current.expense} before={-previous.expense} />
                    </tbody>
                    <tfoot>
                      <tr className="border-t">
                        <th scope="row" className="font-heading pt-3 text-left text-xl font-normal">
                          {current.profit < 0 ? "Rugi" : "Laba"}
                        </th>
                        <td
                          className={cn(
                            "font-heading pt-3 text-right text-2xl sm:text-3xl",
                            current.profit < 0 && "text-destructive",
                          )}
                        >
                          {formatRupiah(current.profit)}
                        </td>
                        <td className="text-muted-foreground hidden pt-3 text-right sm:table-cell">
                          {formatRupiah(previous.profit)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                  <p className="text-muted-foreground mt-3 text-sm">
                    <span className="sm:hidden">
                      {previousName}: {formatRupiah(previous.profit)}.{" "}
                    </span>
                    {month === thisMonth && "Bulan ini belum selesai, jadi angkanya masih bisa berubah."}
                  </p>
                </div>
                {current.unrecorded.length > 0 && (
                  <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                    {current.unrecorded.length} kunjungan belum dicatat cara bayarnya.
                    <Button variant="outline" size="lg" onClick={() => setTab("bayar")}>
                      Lengkapi
                    </Button>
                  </p>
                )}
              </>
            ),
          },
          {
            value: "bayar",
            label: "Cara bayar",
            content: (
              <>
                <Totals
                  totals={current.byPayment}
                  nameOf={(key) => (key ? PAYMENT_LABELS[key as PaymentMethod] : "Belum dicatat")}
                />
                {current.unrecorded.length > 0 && (
                  <section aria-labelledby="unrecorded" className="mt-8">
                    <h3 id="unrecorded" className="font-heading mb-3 text-xl">
                      Belum dicatat
                    </h3>
                    <ul className="divide-y border-y">
                      {current.unrecorded.map((visit) => (
                        <li key={visit.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                          <div className="min-w-0">
                            <p>{names.customer(visit.customer_id)}</p>
                            <p className="text-muted-foreground text-sm tabular-nums">
                              {formatDate(dateOf(visit.starts_at), "short")}, {formatRupiah(visit.price)}
                            </p>
                          </div>
                          <PaymentSelect visit={visit} customerName={names.customer(visit.customer_id)} />
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </>
            ),
          },
          {
            value: "terapis",
            label: "Terapis",
            content: (
              <Totals
                totals={current.byTherapist}
                nameOf={(id) => (
                  <Link
                    href={`/dashboard/terapis/detail?id=${encodeURIComponent(id)}`}
                    className="font-semibold hover:underline"
                  >
                    {names.therapist(id)}
                  </Link>
                )}
                showCommission
              />
            ),
          },
          {
            value: "perawatan",
            label: "Perawatan",
            content: <Totals totals={current.byTreatment} nameOf={names.treatment} />,
          },
          {
            value: "pengeluaran",
            label: "Pengeluaran",
            content: (
              <>
                {current.expenses.length === 0 && (
                  <p className="text-muted-foreground">Belum ada pengeluaran yang dicatat di bulan ini.</p>
                )}
                {current.byCategory.length > 1 && (
                  <p className="text-muted-foreground mb-2 text-sm">
                    {current.byCategory
                      .map(({ key, amount }) => `${CATEGORY_LABELS[key as ExpenseCategory]} ${formatRupiah(amount)}`)
                      .join(", ")}
                  </p>
                )}
                {current.expenses.length > 0 && (
                  <ul className="divide-y border-y">
                    {current.expenses.map((expense) => (
                      <li key={expense.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                        <div className="min-w-40 flex-1">
                          <p>{CATEGORY_LABELS[expense.category]}</p>
                          <p className="text-muted-foreground text-sm break-words">
                            {formatDate(expense.spent_on, "short")}
                            {expense.notes && `, ${expense.notes}`}
                          </p>
                        </div>
                        <p className="tabular-nums">{formatRupiah(expense.amount)}</p>
                        <div className="ml-auto flex gap-2">
                          <Button
                            variant="outline"
                            size="lg"
                            aria-label={`Ubah ${expenseName(expense)}`}
                            onClick={() => setEditing(expense)}
                          >
                            Ubah
                          </Button>
                          <DeleteButton kind="expenses" item={{ id: expense.id, name: expenseName(expense) }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                <DeletedList kind="expenses" />
              </>
            ),
          },
        ]}
      />

      {editing && (
        <ExpenseForm
          expense={editing === "new" ? undefined : editing}
          today={today}
          onSaved={(expense) => {
            setMonth(expense.spent_on.slice(0, 7));
            setTab("pengeluaran");
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function StatementRow({ label, amount, before }: { label: string; amount: number; before: number }) {
  return (
    <tr>
      <th scope="row" className="py-1.5 text-left font-normal">
        {label}
      </th>
      {/* Adding 0 turns -0 into 0, which would otherwise show as "-Rp 0". */}
      <td className="py-1.5 text-right">{formatRupiah(amount + 0)}</td>
      <td className="text-muted-foreground hidden py-1.5 text-right sm:table-cell">{formatRupiah(before + 0)}</td>
    </tr>
  );
}
