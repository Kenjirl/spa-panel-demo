"use client";

import { useState } from "react";

import { toast } from "sonner";

import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { PAYMENT_LABELS } from "@/lib/spa/finance";
import { useSpa } from "@/lib/spa/store";
import type { PaymentMethod, Visit } from "@/lib/spa/types";

import { attempt } from "./attempt";

export const paymentMethods = Object.keys(PAYMENT_LABELS) as PaymentMethod[];

export function PaymentSelect({ visit, customerName }: { visit: Visit; customerName: string }) {
  const setPayment = useSpa((state) => state.setPayment);
  const [saving, setSaving] = useState<string | null>(null);

  const onChange = async (value: string) => {
    const method = (value || null) as PaymentMethod | null;
    setSaving(value);
    await attempt(async () => {
      await setPayment(visit.id, method);
      toast.success(`${customerName}: ${method ? `dibayar ${PAYMENT_LABELS[method]}` : "cara bayar dikosongkan"}`);
    });
    setSaving(null);
  };

  return (
    <NativeSelect
      aria-label={`Cara bayar ${customerName}`}
      value={saving ?? visit.payment_method ?? ""}
      disabled={saving !== null}
      onChange={(event) => onChange(event.target.value)}
    >
      <NativeSelectOption value="">Cara bayar?</NativeSelectOption>
      {paymentMethods.map((method) => (
        <NativeSelectOption key={method} value={method}>
          {PAYMENT_LABELS[method]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
