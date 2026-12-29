"use client";

import { useState } from "react";

import Link from "next/link";

import { Input } from "@/components/ui/input";
import { dateOf, formatDate } from "@/lib/spa/dates";
import { useSpa } from "@/lib/spa/store";

import { CustomerDialog } from "../../_components/customer-dialog";
import { DeletedList } from "../../_components/delete-button";
import { PageHeader } from "../../_components/page-header";
import { Pager, usePages } from "../../_components/pager";

export function PelangganList() {
  const { customers: everyone, visits } = useSpa();
  const customers = everyone.filter((customer) => !customer.deleted_at);
  const [search, setSearch] = useState("");
  const needle = search.trim().toLowerCase();

  const attended = Map.groupBy(
    visits.filter((visit) => visit.status === "hadir"),
    (visit) => visit.customer_id,
  );
  const rows = customers
    .filter(({ name, phone, notes }) => [name, phone, notes].some((text) => text.toLowerCase().includes(needle)))
    .sort((a, b) => a.name.localeCompare(b.name, "id"))
    .map((customer) => {
      const own = attended.get(customer.id) ?? [];
      const last = own.map((visit) => dateOf(visit.starts_at)).reduce((a, b) => (a > b ? a : b), "");
      return { customer, count: own.length, last };
    });
  const { shown, pager } = usePages(rows, needle);

  return (
    <>
      <PageHeader title="Pelanggan" description={`${customers.length} orang terdaftar.`}>
        <CustomerDialog />
      </PageHeader>
      <Input
        type="search"
        aria-label="Cari pelanggan"
        placeholder="Cari nama, nomor HP, atau catatan"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className="mb-5 sm:w-80"
      />
      {rows.length === 0 && (
        <p className="text-muted-foreground">
          {customers.length === 0
            ? "Belum ada pelanggan. Tekan Pelanggan baru untuk menambah."
            : "Tidak ada pelanggan yang cocok. Coba kata lain."}
        </p>
      )}
      <ul className="divide-y border-y empty:hidden">
        {shown.map(({ customer, count, last }) => (
          <li key={customer.id}>
            <Link
              href={`/dashboard/pelanggan/detail?id=${encodeURIComponent(customer.id)}`}
              className="hover:bg-muted focus-visible:outline-ring active:bg-accent grid gap-x-6 gap-y-1 py-3 focus-visible:outline-2 md:grid-cols-[1.2fr_1fr_1.5fr_1fr] md:items-center md:px-3"
            >
              <span className="font-semibold">{customer.name}</span>
              <span className="text-muted-foreground tabular-nums">{customer.phone || "Tanpa nomor HP"}</span>
              <span className={customer.notes ? "font-medium" : "hidden md:block"}>{customer.notes}</span>
              <span className="text-muted-foreground text-sm md:text-right">
                {last ? `${count} kali hadir, terakhir ${formatDate(last)}` : "Belum pernah hadir"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Pager {...pager} />
      <DeletedList kind="customers" />
    </>
  );
}
