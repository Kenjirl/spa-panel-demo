"use client";

import { useState } from "react";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { MonthNav } from "@/app/(main)/dashboard/_components/month-nav";
import { NewVisitButton } from "@/app/(main)/dashboard/_components/new-visit-button";
import { PageHeader } from "@/app/(main)/dashboard/_components/page-header";
import { Pager, usePages } from "@/app/(main)/dashboard/_components/pager";
import { PanelTabs } from "@/app/(main)/dashboard/_components/panel-tabs";
import { ResourceDialog } from "@/app/(main)/dashboard/_components/resource-dialog";
import { Totals } from "@/app/(main)/dashboard/_components/totals";
import { useNames } from "@/app/(main)/dashboard/_components/use-names";
import { VisitList } from "@/app/(main)/dashboard/_components/visit-list";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { addMonths, dateOf, diffMinutes, formatDate, formatDuration, timeOf } from "@/lib/spa/dates";
import { commissionOf, monthSummary, workOf } from "@/lib/spa/finance";
import { warningsByVisit } from "@/lib/spa/rules";
import { useNow, useSpa } from "@/lib/spa/store";
import type { Visit } from "@/lib/spa/types";
import { formatRupiah } from "@/lib/utils";

const MONTHS_SHOWN = 6;

export function TherapistDetail() {
  const id = useSearchParams().get("id");
  const { therapists, visits, settings } = useSpa();
  const names = useNames();
  const today = dateOf(useNow());
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const [tab, setTab] = useState<"kunjungan" | "perawatan" | "bulanan" | "booking">("kunjungan");
  const therapist = therapists.find((item) => item.id === id);

  if (!therapist) {
    return (
      <div className="flex flex-col items-start gap-3">
        <h1 className="font-heading text-2xl">Terapis tidak ditemukan</h1>
        <Button asChild variant="outline">
          <Link href="/dashboard/terapis">Lihat semua terapis</Link>
        </Button>
      </div>
    );
  }

  const own = visits.filter((visit) => visit.therapist_id === id);
  const inMonth = own.filter((visit) => visit.starts_at.startsWith(month));
  const work = workOf(inMonth);
  const attended = inMonth
    .filter((visit) => visit.status === "hadir")
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  const upcoming = own
    .filter((visit) => visit.status === "booking" && dateOf(visit.starts_at) >= today)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));

  const facts = [
    ["Jam kerja", formatDuration(work.minutes)],
    ["Hari kerja", `${work.days} hari`],
    ["Kunjungan hadir", String(work.visits)],
    ["Tidak datang", String(inMonth.filter((visit) => visit.status === "tidak_datang").length)],
    ["Pemasukan", formatRupiah(work.income)],
    ["Komisi", formatRupiah(work.commission)],
  ];

  return (
    <>
      <PageHeader
        title={therapist.name}
        description={
          therapist.active
            ? `Komisi sekarang ${therapist.commission_percent}% dari harga kunjungan.`
            : "Tidak aktif, jadi tidak bisa dipilih untuk booking."
        }
      >
        <ResourceDialog kind="therapists" item={therapist} />
        {therapist.active && <NewVisitButton draft={{ therapist_id: therapist.id }} />}
      </PageHeader>

      <MonthNav month={month} thisMonth={thisMonth} onChange={setMonth} />
      <dl className="mb-8 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 xl:grid-cols-6">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground text-sm">{label}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <PanelTabs
        label={`Rincian ${therapist.name}`}
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "kunjungan", label: "Kunjungan", content: <AttendedVisits visits={attended} month={month} /> },
          {
            value: "perawatan",
            label: "Perawatan",
            content: (
              <Totals totals={monthSummary(inMonth, [], month).byTreatment} nameOf={names.treatment} showCommission />
            ),
          },
          { value: "bulanan", label: "Per bulan", content: <MonthlyWork visits={own} until={month} /> },
          {
            value: "booking",
            label: `Booking (${upcoming.length})`,
            content:
              upcoming.length === 0 ? (
                <p className="text-muted-foreground">Tidak ada booking mulai hari ini.</p>
              ) : (
                <VisitList visits={upcoming} warnings={warningsByVisit(visits, settings, today)} showCustomer />
              ),
          },
        ]}
      />
    </>
  );
}

function AttendedVisits({ visits, month }: { visits: Visit[]; month: string }) {
  const names = useNames();
  const { shown, pager } = usePages(visits, month);
  if (visits.length === 0) return <p className="text-muted-foreground">Belum ada kunjungan Hadir di bulan ini.</p>;
  return (
    <>
      <div className="bg-card rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kunjungan</TableHead>
              <TableHead className="hidden text-right md:table-cell">Lama</TableHead>
              <TableHead className="hidden text-right md:table-cell">Harga</TableHead>
              <TableHead className="text-right">Komisi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((visit) => {
              const duration = formatDuration(diffMinutes(visit.starts_at, visit.ends_at));
              return (
                <TableRow key={visit.id}>
                  <TableCell className="whitespace-normal">
                    <Link
                      href={`/dashboard/pelanggan/detail?id=${encodeURIComponent(visit.customer_id)}`}
                      className="font-semibold hover:underline"
                    >
                      {names.customer(visit.customer_id)}
                    </Link>
                    <span className="text-muted-foreground block text-xs">
                      {formatDate(dateOf(visit.starts_at), "short")}, {timeOf(visit.starts_at)},{" "}
                      {names.treatment(visit.treatment_id)}
                    </span>
                    <span className="text-muted-foreground block text-xs md:hidden">
                      {duration}, {formatRupiah(visit.price)}
                    </span>
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums md:table-cell">{duration}</TableCell>
                  <TableCell className="hidden text-right tabular-nums md:table-cell">
                    {formatRupiah(visit.price)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatRupiah(commissionOf(visit))}
                    <span className="text-muted-foreground block text-xs">{visit.commission_percent ?? 0}%</span>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <Pager {...pager} />
    </>
  );
}

function MonthlyWork({ visits, until }: { visits: Visit[]; until: string }) {
  const months = Array.from({ length: MONTHS_SHOWN }, (_, index) => addMonths(until, -index));
  return (
    <div className="bg-card rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Bulan</TableHead>
            <TableHead className="hidden text-right md:table-cell">Kunjungan hadir</TableHead>
            <TableHead className="hidden text-right md:table-cell">Jam kerja</TableHead>
            <TableHead className="hidden text-right md:table-cell">Pemasukan</TableHead>
            <TableHead className="text-right">Komisi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {months.map((month) => {
            const work = workOf(visits.filter((visit) => visit.starts_at.startsWith(month)));
            return (
              <TableRow key={month}>
                <TableCell className="whitespace-normal">
                  {formatDate(`${month}-01`, "month")}
                  <span className="text-muted-foreground block text-xs md:hidden">
                    {work.visits} kunjungan, {formatDuration(work.minutes)}, {formatRupiah(work.income)}
                  </span>
                </TableCell>
                <TableCell className="hidden text-right tabular-nums md:table-cell">{work.visits}</TableCell>
                <TableCell className="hidden text-right tabular-nums md:table-cell">
                  {formatDuration(work.minutes)}
                </TableCell>
                <TableCell className="hidden text-right tabular-nums md:table-cell">
                  {formatRupiah(work.income)}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(work.commission)}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
