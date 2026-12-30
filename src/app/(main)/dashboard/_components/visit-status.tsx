"use client";

import { useState } from "react";

import { cn } from "cn";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { formatDate } from "@/lib/spa/dates";
import { STATUS_LABELS } from "@/lib/spa/rules";
import { useSpa } from "@/lib/spa/store";
import type { Visit, VisitStatus } from "@/lib/spa/types";

import { attempt } from "./attempt";
import { PaymentSelect } from "./payment-select";

export const STATUS_STYLES: Record<VisitStatus, string> = {
  booking: "border-primary/50 bg-accent text-accent-foreground",
  hadir:
    "border-emerald-700/40 bg-emerald-50 text-emerald-900 dark:border-emerald-400/40 dark:bg-emerald-950 dark:text-emerald-100",
  tidak_datang: "border-red-700/40 bg-red-50 text-red-900 dark:border-red-400/40 dark:bg-red-950 dark:text-red-100",
  batal: "border-border bg-muted text-muted-foreground",
};

export const statuses = Object.keys(STATUS_LABELS) as VisitStatus[];

export function StatusBadge({ status }: { status: VisitStatus }) {
  return (
    <Badge variant="outline" className={cn("rounded-md", STATUS_STYLES[status])}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}

/** Changes a visit's status in place, like the Status column in Excel. A visit that is Hadir also asks how it was paid. */
export function StatusSelect({ visit, customerName }: { visit: Visit; customerName: string }) {
  const setVisitStatus = useSpa((state) => state.setVisitStatus);

  const [saving, setSaving] = useState<VisitStatus | null>(null);

  const onChange = async (status: VisitStatus) => {
    setSaving(status);
    await attempt(async () => {
      const { next_visit_date: next } = await setVisitStatus(visit.id, status);
      toast.success(`${customerName}: ${STATUS_LABELS[status]}`, {
        description: next ? `Kunjungan berikutnya ${formatDate(next, "long")}` : undefined,
      });
    });
    setSaving(null);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <NativeSelect
        aria-label={`Status kunjungan ${customerName}`}
        value={saving ?? visit.status}
        disabled={saving !== null}
        onChange={(event) => onChange(event.target.value as VisitStatus)}
        className={cn("rounded-lg border", STATUS_STYLES[visit.status], "[&_select]:border-transparent")}
      >
        {statuses.map((status) => (
          <NativeSelectOption key={status} value={status}>
            {STATUS_LABELS[status]}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      {visit.status === "hadir" && saving === null && <PaymentSelect visit={visit} customerName={customerName} />}
    </div>
  );
}
