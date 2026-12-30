"use client";

import { useState } from "react";

import Link from "next/link";

import { cn } from "cn";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { dateOf, formatDuration } from "@/lib/spa/dates";
import { workOf } from "@/lib/spa/finance";
import { useNow, useSpa } from "@/lib/spa/store";
import { formatRupiah } from "@/lib/utils";

import { MonthNav } from "./month-nav";
import { PageHeader } from "./page-header";
import { ResourceDialog, type ResourceKind } from "./resource-dialog";

/** Therapists or rooms, with how much each was used in a month. */
export function ResourceTable({ kind }: { kind: ResourceKind }) {
  const { [kind]: items, visits } = useSpa();
  const thisMonth = dateOf(useNow()).slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const isTherapist = kind === "therapists";

  const inMonth = visits.filter((visit) => visit.starts_at.startsWith(month));
  const rows = items
    .toSorted((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name, "id"))
    .map((item) => ({
      item,
      work: workOf(inMonth.filter((visit) => (isTherapist ? visit.therapist_id : visit.room_id) === item.id)),
    }));

  return (
    <>
      <PageHeader
        title={isTherapist ? "Terapis" : "Ruangan"}
        description="Yang tidak aktif tetap ada di riwayat, tapi tidak bisa dipilih untuk booking."
      >
        <ResourceDialog kind={kind} />
      </PageHeader>
      <MonthNav month={month} thisMonth={thisMonth} onChange={setMonth} />
      {rows.length === 0 ? (
        <p className="text-muted-foreground">Belum ada ruangan. Kunjungan tetap bisa dicatat tanpa ruangan.</p>
      ) : (
        <div className="bg-card rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead className="hidden text-right md:table-cell">Kunjungan hadir</TableHead>
                <TableHead className="hidden text-right md:table-cell">
                  {isTherapist ? "Jam kerja" : "Jam terpakai"}
                </TableHead>
                {isTherapist && (
                  <>
                    <TableHead className="hidden text-right md:table-cell">Pemasukan</TableHead>
                    <TableHead className="text-right">Komisi</TableHead>
                  </>
                )}
                <TableHead>
                  <span className="sr-only">Tindakan</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ item, work }) => (
                <TableRow key={item.id}>
                  <TableCell className="whitespace-normal">
                    {isTherapist ? (
                      <Link
                        href={`/dashboard/terapis/detail?id=${encodeURIComponent(item.id)}`}
                        className="inline-flex min-h-11 items-center font-semibold break-words hover:underline md:min-h-0"
                      >
                        {item.name}
                      </Link>
                    ) : (
                      <span className="font-semibold break-words">{item.name}</span>
                    )}
                    {!item.active && <span className="text-muted-foreground"> (tidak aktif)</span>}
                    <span className="text-muted-foreground block text-xs md:hidden">
                      {work.visits} kunjungan, {formatDuration(work.minutes)}
                    </span>
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums md:table-cell">{work.visits}</TableCell>
                  <TableCell className="hidden text-right tabular-nums md:table-cell">
                    {formatDuration(work.minutes)}
                  </TableCell>
                  {isTherapist && (
                    <>
                      <TableCell className="hidden text-right tabular-nums md:table-cell">
                        {formatRupiah(work.income)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatRupiah(work.commission)}
                        {"commission_percent" in item && (
                          <span className="text-muted-foreground block text-xs">
                            sekarang {String(item.commission_percent)}%
                          </span>
                        )}
                      </TableCell>
                    </>
                  )}
                  <TableCell className={cn("text-right", !isTherapist && "py-3")}>
                    <ResourceDialog kind={kind} item={item} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <p className="text-muted-foreground mt-3 text-sm">
        {isTherapist ? "Jam kerja" : "Jam terpakai"} dijumlahkan dari lama perawatan pada kunjungan Hadir.
      </p>
    </>
  );
}
