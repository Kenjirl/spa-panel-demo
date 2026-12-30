"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { addMonths, formatDate } from "@/lib/spa/dates";

interface MonthNavProps {
  /** "YYYY-MM" */
  month: string;
  thisMonth: string;
  onChange: (month: string) => void;
}

export function MonthNav({ month, thisMonth, onChange }: MonthNavProps) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <Button
        variant="outline"
        size="icon-lg"
        aria-label="Bulan sebelumnya"
        onClick={() => onChange(addMonths(month, -1))}
      >
        <ChevronLeft aria-hidden="true" />
      </Button>
      <h2 aria-live="polite" className="font-heading min-w-44 text-center text-2xl">
        {formatDate(`${month}-01`, "month")}
      </h2>
      <Button
        variant="outline"
        size="icon-lg"
        aria-label="Bulan berikutnya"
        disabled={month >= thisMonth}
        onClick={() => onChange(addMonths(month, 1))}
      >
        <ChevronRight aria-hidden="true" />
      </Button>
    </div>
  );
}
