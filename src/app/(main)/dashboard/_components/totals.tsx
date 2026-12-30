import type { ReactNode } from "react";

import type { Total } from "@/lib/spa/finance";
import { formatRupiah } from "@/lib/utils";

interface TotalsProps {
  totals: Total[];
  nameOf: (key: string) => ReactNode;
  showCommission?: boolean;
}

export function Totals({ totals, nameOf, showCommission = false }: TotalsProps) {
  if (totals.length === 0) return <p className="text-muted-foreground">Belum ada kunjungan Hadir di bulan ini.</p>;
  return (
    <ul className="divide-y border-y">
      {totals.map(({ key, count, amount, commission }) => (
        <li key={key} className="flex items-baseline justify-between gap-4 py-3">
          <div className="min-w-0">
            <p className="break-words">{nameOf(key)}</p>
            <p className="text-muted-foreground text-sm">
              {count} kunjungan
              {showCommission && `, komisi ${formatRupiah(commission)}`}
            </p>
          </div>
          <p className="shrink-0 tabular-nums">{formatRupiah(amount)}</p>
        </li>
      ))}
    </ul>
  );
}
