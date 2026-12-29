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
import { useNames } from "../../_components/use-names";
import { VisitList } from "../../_components/visit-list";
import { statuses } from "../../_components/visit-status";

const PAGE_SIZE = 50;
const NEEDS_CHECK = "cek";

export function Kunjungan() {
  const { visits, settings } = useSpa();
  const today = dateOf(useNow());
  const names = useNames();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);

  const warnings = warningsByVisit(visits, settings, today);
  const needle = search.trim().toLowerCase();
  const matches = visits
    .filter((visit) => {
      if (filter === NEEDS_CHECK ? !warnings.get(visit.id)?.length : filter && visit.status !== filter) return false;
      return [
        names.customer(visit.customer_id),
        names.treatment(visit.treatment_id),
        names.therapist(visit.therapist_id),
        visit.notes,
      ].some((text) => text.toLowerCase().includes(needle));
    })
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at));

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
        <p role="status" className="text-muted-foreground text-sm">
          {matches.length} kunjungan
        </p>
      </div>

      {matches.length === 0 ? (
        <p className="text-muted-foreground">
          {visits.length === 0
            ? "Belum ada kunjungan. Tekan Booking baru untuk mulai."
            : "Tidak ada kunjungan yang cocok. Coba kata lain atau pilih Semua status."}
        </p>
      ) : (
        <VisitList visits={matches.slice(0, limit)} warnings={warnings} showCustomer />
      )}
      {matches.length > limit && (
        <Button variant="outline" size="lg" className="mt-4" onClick={() => setLimit(limit + PAGE_SIZE)}>
          Tampilkan {Math.min(PAGE_SIZE, matches.length - limit)} lagi
        </Button>
      )}
    </>
  );
}
