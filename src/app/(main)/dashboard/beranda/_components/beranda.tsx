"use client";

import Link from "next/link";

import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { dateOf, formatDate, timeOf } from "@/lib/spa/dates";
import { followUps, needsResult, occupiesSlot } from "@/lib/spa/rules";
import { useNow, useSpa } from "@/lib/spa/store";

import { NewVisitButton } from "../../_components/new-visit-button";
import { useNames } from "../../_components/use-names";
import { useVisitDialog } from "../../_components/visit-dialog-store";
import { StatusSelect } from "../../_components/visit-status";
import { WhatsappButton } from "../../_components/whatsapp-button";
import { dueText } from "../../tindak-lanjut/_components/due-text";

export function Beranda() {
  const { customers, visits } = useSpa();
  const now = useNow();
  const today = dateOf(now);
  const names = useNames();
  const openEdit = useVisitDialog((state) => state.openEdit);

  const appointments = visits
    .filter((visit) => dateOf(visit.starts_at) === today && occupiesSlot(visit))
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const attended = appointments.filter((visit) => visit.status === "hadir").length;
  const nextUp = appointments.find((visit) => visit.status === "booking" && visit.ends_at > now);
  const toContact = followUps(customers, visits, today).filter(
    ({ status }) => status === "terlambat" || status === "minggu_ini",
  );
  const withoutResult = visits
    .filter((visit) => needsResult(visit, today))
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));

  return (
    <>
      <div className="mb-8 flex items-center justify-between gap-6 border-b pb-6">
        <div className="flex flex-col items-start gap-4">
          <div>
            <h1 className="font-heading text-3xl md:text-5xl">{formatDate(today, "long")}</h1>
            <p className="text-muted-foreground mt-2 md:text-lg">
              {appointments.length === 0
                ? "Belum ada janji hari ini."
                : `${appointments.length} janji hari ini, ${attended} sudah hadir.`}
            </p>
          </div>
          <NewVisitButton />
        </div>
      </div>

      <div className="grid gap-10 xl:grid-cols-[3fr_2fr]">
        <section aria-labelledby="hari-ini">
          <h2 id="hari-ini" className="font-heading mb-3 text-2xl">
            Janji hari ini
          </h2>
          {appointments.length === 0 && (
            <p className="text-muted-foreground">Tekan Booking baru untuk mengisi jadwal hari ini.</p>
          )}
          <ol className="divide-y border-y empty:hidden">
            {appointments.map((visit) => {
              const isNext = visit.id === nextUp?.id;
              return (
                <li
                  key={visit.id}
                  className={cn(
                    "flex flex-wrap items-center gap-x-4 gap-y-2 py-3",
                    isNext && "bg-accent -mx-3 rounded-md px-3",
                  )}
                >
                  <p className="font-heading w-16 text-xl tabular-nums">{timeOf(visit.starts_at)}</p>
                  <button
                    type="button"
                    onClick={() => openEdit(visit)}
                    className="focus-visible:outline-ring min-h-11 min-w-0 flex-1 rounded-sm text-left hover:underline focus-visible:outline-2"
                  >
                    <span className="block font-semibold">{names.customer(visit.customer_id)}</span>
                    <span className="text-muted-foreground block text-sm">
                      {names.treatment(visit.treatment_id)}, {names.therapist(visit.therapist_id)}
                    </span>
                    {isNext && (
                      <span className="text-primary block text-sm font-semibold">
                        {visit.starts_at <= now ? "Sedang berlangsung" : "Berikutnya"}
                      </span>
                    )}
                  </button>
                  <StatusSelect visit={visit} customerName={names.customer(visit.customer_id)} />
                </li>
              );
            })}
          </ol>
        </section>

        <div className="flex flex-col gap-10">
          <section aria-labelledby="hubungi">
            <h2 id="hubungi" className="font-heading mb-3 text-2xl">
              Perlu dihubungi
            </h2>
            {toContact.length === 0 && (
              <p className="text-muted-foreground">Tidak ada yang jatuh tempo dalam 7 hari ke depan.</p>
            )}
            <ul className="divide-y border-y empty:hidden">
              {toContact.slice(0, 5).map((row) => (
                <li key={row.customer.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <Link
                      href={`/dashboard/pelanggan/detail?id=${encodeURIComponent(row.customer.id)}`}
                      className="font-semibold hover:underline"
                    >
                      {row.customer.name}
                    </Link>
                    <p className={cn("text-sm", row.daysLeft < 0 ? "text-destructive" : "text-muted-foreground")}>
                      {names.treatment(row.lastVisit.treatment_id)}, {dueText(row.daysLeft)}
                    </p>
                  </div>
                  <WhatsappButton customer={row.customer} treatmentName={names.treatment(row.lastVisit.treatment_id)} />
                </li>
              ))}
            </ul>
            <Button asChild variant="link" className="mt-1 px-0">
              <Link href="/dashboard/tindak-lanjut">
                {toContact.length > 5 ? `Lihat semua (${toContact.length})` : "Buka Tindak Lanjut"}
              </Link>
            </Button>
          </section>

          <section aria-labelledby="belum-hasil">
            <h2 id="belum-hasil" className="font-heading mb-3 text-2xl">
              Belum ada hasil
            </h2>
            {withoutResult.length === 0 ? (
              <p className="text-muted-foreground">Semua booking yang lewat sudah diberi hasil.</p>
            ) : (
              <ul className="divide-y border-y">
                {withoutResult.map((visit) => (
                  <li key={visit.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="font-semibold">{names.customer(visit.customer_id)}</p>
                      <p className="text-muted-foreground text-sm">
                        {formatDate(dateOf(visit.starts_at), "short")}, {names.treatment(visit.treatment_id)}
                      </p>
                    </div>
                    <StatusSelect visit={visit} customerName={names.customer(visit.customer_id)} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
