"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { CustomerDialog } from "@/app/(main)/dashboard/_components/customer-dialog";
import { DeleteButton, RestoreButton } from "@/app/(main)/dashboard/_components/delete-button";
import { NewVisitButton } from "@/app/(main)/dashboard/_components/new-visit-button";
import { PageHeader } from "@/app/(main)/dashboard/_components/page-header";
import { VisitList } from "@/app/(main)/dashboard/_components/visit-list";
import { Button } from "@/components/ui/button";
import { dateOf, formatDate } from "@/lib/spa/dates";
import { followUps, warningsByVisit } from "@/lib/spa/rules";
import { useNow, useSpa } from "@/lib/spa/store";

export function CustomerDetail() {
  const id = useSearchParams().get("id");
  const router = useRouter();
  const { customers, visits, settings } = useSpa();
  const today = dateOf(useNow());
  const customer = customers.find((item) => item.id === id);

  if (!customer) {
    return (
      <div className="flex flex-col items-start gap-3">
        <h1 className="font-heading text-2xl">Pelanggan tidak ditemukan</h1>
        <Button asChild variant="outline">
          <Link href="/dashboard/pelanggan">Lihat semua pelanggan</Link>
        </Button>
      </div>
    );
  }

  const history = visits
    .filter((visit) => visit.customer_id === id)
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  const [followUp] = followUps([customer], history, today);
  const facts = [
    ["Nomor HP", customer.phone || "Belum diisi"],
    ["Tanggal lahir", customer.birthday ? formatDate(customer.birthday) : "Belum diisi"],
    ["Hadir", `${history.filter((visit) => visit.status === "hadir").length} kali`],
    ["Tidak datang", `${history.filter((visit) => visit.status === "tidak_datang").length} kali`],
    ["Kunjungan berikutnya", followUp ? formatDate(followUp.dueDate) : "Belum ada"],
  ];

  return (
    <>
      <PageHeader title={customer.name}>
        {customer.deleted_at ? (
          <RestoreButton kind="customers" item={customer} />
        ) : (
          <>
            <DeleteButton kind="customers" item={customer} onDeleted={() => router.push("/dashboard/pelanggan")} />
            <CustomerDialog customer={customer} />
            <NewVisitButton draft={{ customer_id: customer.id }} />
          </>
        )}
      </PageHeader>
      {customer.deleted_at && (
        <p className="text-muted-foreground mb-6">Pelanggan ini sudah dihapus. Riwayat kunjungannya tetap tersimpan.</p>
      )}

      {customer.notes && (
        <p className="bg-accent mb-6 rounded-md p-4 md:text-lg">
          <span className="block text-sm">Alergi dan catatan</span>
          <strong className="font-semibold">{customer.notes}</strong>
        </p>
      )}
      <dl className="mb-10 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground text-sm">{label}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="font-heading mb-3 text-2xl">Riwayat kunjungan</h2>
      {history.length === 0 ? (
        <p className="text-muted-foreground">Belum ada kunjungan. Tekan Booking baru untuk membuat yang pertama.</p>
      ) : (
        <VisitList visits={history} warnings={warningsByVisit(visits, settings, today)} />
      )}
    </>
  );
}
