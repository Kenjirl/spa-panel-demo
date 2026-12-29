"use client";

import { publicTreatments, useSpaData } from "@/lib/spa/data";
import { formatRupiah } from "@/lib/utils";

export function PriceList() {
  const data = useSpaData();
  if (!data) return null;
  const treatments = publicTreatments(data);

  return (
    <>
      <h1 className="font-heading text-3xl md:text-4xl">Perawatan</h1>
      <p className="text-muted-foreground mt-1 mb-6">Lama dan harga setiap perawatan.</p>
      {treatments.length === 0 && <p>Daftar perawatan belum diisi.</p>}
      <ul className="grid gap-x-12 md:grid-cols-2">
        {treatments.map(({ name, price, duration_minutes }) => (
          <li key={name} className="flex items-baseline justify-between gap-4 border-b py-4">
            <div className="min-w-0">
              <h2 className="font-heading text-xl">{name}</h2>
              <p className="text-muted-foreground text-sm">{duration_minutes} menit</p>
            </div>
            <p className="shrink-0 tabular-nums">{formatRupiah(price)}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
