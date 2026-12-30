"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dateOf, formatDate, timeOf } from "@/lib/spa/dates";
import type { Visit } from "@/lib/spa/types";
import { formatRupiah } from "@/lib/utils";

import { useNames } from "./use-names";
import { useVisitDialog } from "./visit-dialog-store";
import { StatusSelect } from "./visit-status";

interface VisitListProps {
  visits: Visit[];
  warnings: Map<string, string[]>;
  showCustomer?: boolean;
}

export function VisitList({ visits, warnings, showCustomer = false }: VisitListProps) {
  const names = useNames();
  const openEdit = useVisitDialog((state) => state.openEdit);

  const rows = visits.map((visit) => ({
    visit,
    customer: names.customer(visit.customer_id),
    customerUrl: `/dashboard/pelanggan/detail?id=${encodeURIComponent(visit.customer_id)}`,
    treatment: names.treatment(visit.treatment_id),
    place: `${names.therapist(visit.therapist_id)}, ${names.room(visit.room_id)}`,
    when: `${formatDate(dateOf(visit.starts_at))}, ${timeOf(visit.starts_at)}`,
    messages: warnings.get(visit.id) ?? [],
  }));

  return (
    <>
      <div className="bg-card hidden rounded-lg border lg:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Waktu</TableHead>
              {showCustomer && <TableHead>Pelanggan</TableHead>}
              <TableHead>Perawatan</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Harga</TableHead>
              <TableHead>Berikutnya</TableHead>
              <TableHead>
                <span className="sr-only">Tindakan</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ visit, customer, customerUrl, treatment, place, when, messages }) => (
              <TableRow key={visit.id}>
                <TableCell className="tabular-nums">{when}</TableCell>
                {showCustomer && (
                  <TableCell>
                    <Link href={customerUrl} className="font-semibold hover:underline">
                      {customer}
                    </Link>
                  </TableCell>
                )}
                <TableCell className="whitespace-normal">
                  {treatment}
                  <span className="text-muted-foreground block text-xs">{place}</span>
                  {visit.notes && <span className="text-muted-foreground block text-xs">{visit.notes}</span>}
                </TableCell>
                <TableCell className="whitespace-normal">
                  <StatusSelect visit={visit} customerName={customer} />
                  <Messages messages={messages} />
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(visit.price)}</TableCell>
                <TableCell className="tabular-nums">
                  {visit.next_visit_date && formatDate(visit.next_visit_date)}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    onClick={() => openEdit(visit)}
                    aria-label={`Ubah kunjungan ${customer}, ${when}`}
                  >
                    Ubah
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="divide-y border-y lg:hidden">
        {rows.map(({ visit, customer, customerUrl, treatment, place, when, messages }) => (
          <li key={visit.id} className="flex flex-col gap-2 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-muted-foreground text-sm tabular-nums">{when}</p>
                {showCustomer && (
                  <Link href={customerUrl} className="font-semibold hover:underline">
                    {customer}
                  </Link>
                )}
                <p>{treatment}</p>
                <p className="text-muted-foreground text-sm">{place}</p>
                {visit.notes && <p className="text-muted-foreground text-sm">{visit.notes}</p>}
              </div>
              <p className="shrink-0 tabular-nums">{formatRupiah(visit.price)}</p>
            </div>
            <Messages messages={messages} />
            <div className="flex flex-wrap items-center gap-2">
              <StatusSelect visit={visit} customerName={customer} />
              <Button
                variant="outline"
                onClick={() => openEdit(visit)}
                aria-label={`Ubah kunjungan ${customer}, ${when}`}
              >
                Ubah
              </Button>
              {visit.next_visit_date && (
                <p className="text-muted-foreground ml-auto text-right text-xs">
                  Berikutnya
                  <span className="text-foreground block">{formatDate(visit.next_visit_date)}</span>
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function Messages({ messages }: { messages: string[] }) {
  return messages.map((message) => (
    <p key={message} className="text-destructive mt-1 text-xs font-medium">
      {message}
    </p>
  ));
}
