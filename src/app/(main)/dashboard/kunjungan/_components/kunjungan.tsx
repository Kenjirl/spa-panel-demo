"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { dateOf } from "@/lib/spa/dates";
import { STATUS_LABELS, warningsByVisit } from "@/lib/spa/rules";
import { useNow, useSpa } from "@/lib/spa/store";

import { NewVisitButton } from "../../_components/new-visit-button";
import { PageHeader } from "../../_components/page-header";
import { Pager, usePages } from "../../_components/pager";
import { useNames } from "../../_components/use-names";
import { VisitList } from "../../_components/visit-list";
import { statuses } from "../../_components/visit-status";

const NEEDS_CHECK = "cek";

export function Kunjungan() {
  const { visits, settings } = useSpa();
  const today = dateOf(useNow());
  const names = useNames();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [from, setFrom] = useState("");
  const [until, setUntil] = useState("");

  const warnings = warningsByVisit(visits, settings, today);
  const needle = search.trim().toLowerCase();
  const matches = visits
    .filter((visit) => {
      const date = dateOf(visit.starts_at);
      if ((from && date < from) || (until && date > until)) return false;
      if (filter === NEEDS_CHECK ? !warnings.get(visit.id)?.length : filter && visit.status !== filter) return false;
      return [
        names.customer(visit.customer_id),
        names.treatment(visit.treatment_id),
        names.therapist(visit.therapist_id),
        visit.notes,
      ].some((text) => text.toLowerCase().includes(needle));
    })
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  const { shown, pager } = usePages(matches, [needle, filter, from, until].join("|"));
  const isReversed = from !== "" && until !== "" && from > until;

  const clearFilters = () => {
    setSearch("");
    setFilter("");
    setFrom("");
    setUntil("");
  };

  return (
    <>
      <PageHeader title="Kunjungan" description="Semua kunjungan dan booking, yang terbaru di atas.">
        <NewVisitButton />
      </PageHeader>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Input
          type="search"
          aria-label="Cari kunjungan"
          placeholder="Cari pelanggan, perawatan, terapis"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="sm:w-80"
        />
        <NativeSelect aria-label="Saring status" value={filter} onChange={(event) => setFilter(event.target.value)}>
          <NativeSelectOption value="">Semua status</NativeSelectOption>
          {statuses.map((status) => (
            <NativeSelectOption key={status} value={status}>
              {STATUS_LABELS[status]}
            </NativeSelectOption>
          ))}
          <NativeSelectOption value={NEEDS_CHECK}>Perlu dicek</NativeSelectOption>
        </NativeSelect>
        <div className="flex w-full gap-2 sm:w-auto">
          {(
            [
              ["visits-from", "Dari", from, setFrom],
              ["visits-until", "Sampai", until, setUntil],
            ] as const
          ).map(([id, label, value, setValue]) => (
            <label
              key={id}
              htmlFor={id}
              className="flex min-w-0 flex-1 flex-col gap-1 text-sm sm:flex-row sm:items-center sm:gap-2"
            >
              {label}
              <Input
                id={id}
                type="date"
                value={value}
                aria-invalid={isReversed}
                onChange={(event) => setValue(event.target.value)}
                className="sm:w-40"
              />
            </label>
          ))}
        </div>
        {(search || filter || from || until) && (
          <Button variant="ghost" size="lg" onClick={clearFilters}>
            Hapus filter
          </Button>
        )}
        <p role="status" className="text-muted-foreground text-sm">
          {matches.length} kunjungan
        </p>
      </div>

      {matches.length === 0 ? (
        <p className="text-muted-foreground">
          {visits.length === 0 && "Belum ada kunjungan. Tekan Booking baru untuk mulai."}
          {visits.length > 0 &&
            (isReversed
              ? "Tanggal Sampai lebih awal daripada tanggal Dari. Perbaiki salah satunya."
              : "Tidak ada kunjungan yang cocok. Ubah atau hapus filternya.")}
        </p>
      ) : (
        <VisitList visits={shown} warnings={warnings} showCustomer />
      )}
      <Pager {...pager} />
    </>
  );
}
