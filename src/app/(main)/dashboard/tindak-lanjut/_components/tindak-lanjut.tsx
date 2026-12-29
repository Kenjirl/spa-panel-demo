"use client";

import Link from "next/link";

import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { dateOf, formatDate, timeOf } from "@/lib/spa/dates";
import { type FollowUpStatus, followUps } from "@/lib/spa/rules";
import { useNow, useSpa } from "@/lib/spa/store";

import { PageHeader } from "../../_components/page-header";
import { useNames } from "../../_components/use-names";
import { useVisitDialog } from "../../_components/visit-dialog-store";
import { WhatsappButton } from "../../_components/whatsapp-button";
import { dueText } from "./due-text";

const GROUPS: { status: FollowUpStatus; title: string; hint: string }[] = [
  { status: "terlambat", title: "Terlambat", hint: "Tanggal kunjungan berikutnya sudah lewat." },
  { status: "minggu_ini", title: "Minggu Ini", hint: "Jatuh tempo dalam 0 sampai 7 hari." },
  { status: "mendatang", title: "Mendatang", hint: "Jatuh tempo lebih dari 7 hari lagi." },
  { status: "sudah_booking", title: "Sudah Booking", hint: "Sudah punya janji, tidak perlu dihubungi." },
];

export function TindakLanjut() {
  const { customers, visits } = useSpa();
  const today = dateOf(useNow());
  const names = useNames();
  const openNew = useVisitDialog((state) => state.openNew);
  const rows = followUps(customers, visits, today);
  const urgent = rows.filter(({ status }) => status === "terlambat" || status === "minggu_ini").length;

  return (
    <>
      <PageHeader
        title="Tindak Lanjut"
        description={
          urgent > 0 ? `${urgent} pelanggan perlu dihubungi, yang paling mendesak di atas.` : "Tidak ada yang mendesak."
        }
      />
      {rows.length === 0 && (
        <p className="text-muted-foreground">
          Daftar ini terisi sendiri setelah ada kunjungan dengan status Hadir dan tanggal kunjungan berikutnya.
        </p>
      )}
      <div className="flex flex-col gap-10">
        {GROUPS.map((group) => {
          const groupRows = rows.filter(({ status }) => status === group.status);
          if (groupRows.length === 0) return null;
          return (
            <section key={group.status} aria-labelledby={group.status}>
              <h2
                id={group.status}
                className={cn("font-heading text-2xl", group.status === "terlambat" && "text-destructive")}
              >
                {group.title} ({groupRows.length})
              </h2>
              <p className="text-muted-foreground mb-3 text-sm">{group.hint}</p>
              <ul className="divide-y border-y">
                {groupRows.map((row) => (
                  <li
                    key={row.customer.id}
                    className="grid gap-x-6 gap-y-2 py-3 md:grid-cols-[1.2fr_1.5fr_1.3fr_auto] md:items-center"
                  >
                    <div>
                      <Link
                        href={`/dashboard/pelanggan/detail?id=${encodeURIComponent(row.customer.id)}`}
                        className="font-semibold hover:underline"
                      >
                        {row.customer.name}
                      </Link>
                      <p className="text-muted-foreground text-sm">{row.customer.phone || "Nomor HP belum diisi"}</p>
                    </div>
                    <p className="text-sm">
                      <span className="text-muted-foreground">Terakhir </span>
                      {names.treatment(row.lastVisit.treatment_id)}, {formatDate(dateOf(row.lastVisit.starts_at))}
                    </p>
                    {row.bookedFor ? (
                      <p className="text-sm">
                        <span className="text-muted-foreground">Janji </span>
                        {formatDate(dateOf(row.bookedFor), "short")}, {timeOf(row.bookedFor)}
                      </p>
                    ) : (
                      <p className={cn("text-sm", row.daysLeft < 0 && "text-destructive font-semibold")}>
                        {formatDate(row.dueDate)}, {dueText(row.daysLeft)}
                      </p>
                    )}
                    <div className="flex gap-2 md:w-48 md:justify-end">
                      {!row.bookedFor && (
                        <>
                          <Button
                            variant="outline"
                            aria-label={`Booking ${row.customer.name}`}
                            onClick={() =>
                              openNew({ customer_id: row.customer.id, treatment_id: row.lastVisit.treatment_id })
                            }
                          >
                            Booking
                          </Button>
                          <WhatsappButton
                            customer={row.customer}
                            treatmentName={names.treatment(row.lastVisit.treatment_id)}
                          />
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
