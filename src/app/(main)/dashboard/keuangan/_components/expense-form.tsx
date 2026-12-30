"use client";

import { useState } from "react";

import { toast } from "sonner";

import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORY_LABELS } from "@/lib/spa/finance";
import { useSpa } from "@/lib/spa/store";
import type { Expense, ExpenseCategory } from "@/lib/spa/types";
import { formatRupiah } from "@/lib/utils";

import { FormDialog } from "../../_components/form-dialog";

const categories = Object.keys(CATEGORY_LABELS) as ExpenseCategory[];

interface ExpenseFormProps {
  expense?: Expense;
  today: string;
  onSaved: (expense: Expense) => void;
  onClose: () => void;
}

export function ExpenseForm({ expense, today, onSaved, onClose }: ExpenseFormProps) {
  const saveExpense = useSpa((state) => state.saveExpense);
  const [form, setForm] = useState({
    spent_on: expense?.spent_on ?? today,
    category: expense?.category ?? ("" as ExpenseCategory | ""),
    amount: String(expense?.amount ?? ""),
    notes: expense?.notes ?? "",
  });
  const change = (values: Partial<typeof form>) => setForm((previous) => ({ ...previous, ...values }));

  const onSubmit = async () => {
    if (!form.category) return;
    const { spent_on, category } = form;
    const saved = await saveExpense(
      { spent_on, category, amount: Number(form.amount), notes: form.notes.trim() },
      expense?.id,
    );
    toast.success(`${CATEGORY_LABELS[category]} ${formatRupiah(saved.amount)} disimpan`);
    onSaved(saved);
    onClose();
  };

  return (
    <FormDialog
      open
      onOpenChange={onClose}
      title={expense ? "Ubah pengeluaran" : "Pengeluaran baru"}
      description="Komisi terapis sudah dihitung sendiri, jadi jangan dicatat lagi di Gaji."
      onSubmit={onSubmit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="expense-date">Tanggal</FieldLabel>
          <Input
            id="expense-date"
            type="date"
            max={today}
            required
            value={form.spent_on}
            onChange={(event) => change({ spent_on: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="expense-category">Jenis</FieldLabel>
          <NativeSelect
            id="expense-category"
            required
            className="w-full"
            value={form.category}
            onChange={(event) => change({ category: event.target.value as ExpenseCategory | "" })}
          >
            <NativeSelectOption value="">Pilih jenis</NativeSelectOption>
            {categories.map((category) => (
              <NativeSelectOption key={category} value={category}>
                {CATEGORY_LABELS[category]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="expense-amount">Jumlah (Rp)</FieldLabel>
          <Input
            id="expense-amount"
            type="number"
            inputMode="numeric"
            min={1}
            max={2_000_000_000}
            step={1}
            required
            value={form.amount}
            onChange={(event) => change({ amount: event.target.value })}
          />
        </Field>
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="expense-notes">Catatan</FieldLabel>
          <Textarea
            id="expense-notes"
            maxLength={2000}
            value={form.notes}
            onChange={(event) => change({ notes: event.target.value })}
          />
        </Field>
      </div>
    </FormDialog>
  );
}
