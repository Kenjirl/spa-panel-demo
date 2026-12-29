"use client";

import { useState } from "react";

import { cn } from "cn";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSpa } from "@/lib/spa/store";
import type { Treatment } from "@/lib/spa/types";
import { formatRupiah } from "@/lib/utils";

import { DeleteButton, DeletedList } from "../../_components/delete-button";
import { FormDialog } from "../../_components/form-dialog";
import { PageHeader } from "../../_components/page-header";

export function Perawatan() {
  const treatments = useSpa((state) => state.treatments).filter((treatment) => !treatment.deleted_at);
  const [editing, setEditing] = useState<Treatment | "new" | null>(null);
  const sorted = treatments.toSorted((a, b) => Number(b.active) - Number(a.active));

  return (
    <>
      <PageHeader title="Perawatan" description="Harga baru hanya berlaku untuk booking berikutnya.">
        <Button size="lg" onClick={() => setEditing("new")}>
          Perawatan baru
        </Button>
      </PageHeader>
      {treatments.length === 0 && (
        <p className="text-muted-foreground">Belum ada perawatan. Tambahkan dulu supaya bisa membuat booking.</p>
      )}
      <ul className="grid gap-x-12 md:grid-cols-2">
        {sorted.map((treatment) => (
          <li key={treatment.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b py-4">
            <div className={cn("min-w-48 flex-1", !treatment.active && "text-muted-foreground")}>
              <h2 className="font-heading text-xl">{treatment.name}</h2>
              <p className="text-muted-foreground text-sm">
                {treatment.duration_minutes} menit
                {treatment.revisit_days
                  ? `, kembali setelah ${treatment.revisit_days} hari`
                  : ", tanpa kunjungan berikutnya"}
                {!treatment.active && ", tidak aktif"}
              </p>
            </div>
            <p className="tabular-nums">{formatRupiah(treatment.price)}</p>
            <div className="ml-auto flex gap-2">
              <Button
                variant="outline"
                size="lg"
                onClick={() => setEditing(treatment)}
                aria-label={`Ubah ${treatment.name}`}
              >
                Ubah
              </Button>
              <DeleteButton kind="treatments" item={treatment} />
            </div>
          </li>
        ))}
      </ul>
      <DeletedList kind="treatments" />
      {editing && (
        <TreatmentForm treatment={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />
      )}
    </>
  );
}

function TreatmentForm({ treatment, onClose }: { treatment?: Treatment; onClose: () => void }) {
  const saveTreatment = useSpa((state) => state.saveTreatment);
  const [form, setForm] = useState({
    name: treatment?.name ?? "",
    price: String(treatment?.price ?? ""),
    duration: String(treatment?.duration_minutes ?? "60"),
    revisit: String(treatment?.revisit_days ?? ""),
    active: treatment?.active ?? true,
  });
  const change = (values: Partial<typeof form>) => setForm((previous) => ({ ...previous, ...values }));

  const onSubmit = async () => {
    const name = form.name.trim();
    if (!name) {
      toast.error("Isi nama perawatan");
      return;
    }
    await saveTreatment(
      {
        name,
        price: Number(form.price),
        duration_minutes: Number(form.duration),
        revisit_days: form.revisit ? Number(form.revisit) : null,
        active: form.active,
      },
      treatment?.id,
    );
    toast.success(`${name} disimpan`);
    onClose();
  };

  return (
    <FormDialog
      open
      onOpenChange={onClose}
      title={treatment ? "Ubah perawatan" : "Perawatan baru"}
      description="Harga dan durasi di kunjungan lama tidak ikut berubah."
      onSubmit={onSubmit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="treatment-name">Nama</FieldLabel>
          <Input id="treatment-name" required value={form.name} onChange={(e) => change({ name: e.target.value })} />
        </Field>
        <Field>
          <FieldLabel htmlFor="treatment-price">Harga (Rp)</FieldLabel>
          <Input
            id="treatment-price"
            type="number"
            inputMode="numeric"
            min={0}
            required
            value={form.price}
            onChange={(event) => change({ price: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="treatment-duration">Durasi (menit)</FieldLabel>
          <Input
            id="treatment-duration"
            type="number"
            inputMode="numeric"
            min={5}
            max={720}
            required
            value={form.duration}
            onChange={(event) => change({ duration: event.target.value })}
          />
        </Field>
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="treatment-revisit">Hari sampai kunjungan berikutnya</FieldLabel>
          <Input
            id="treatment-revisit"
            type="number"
            inputMode="numeric"
            min={1}
            value={form.revisit}
            onChange={(event) => change({ revisit: event.target.value })}
          />
          <FieldDescription>Kosongkan kalau perawatan ini tidak perlu diulang.</FieldDescription>
        </Field>
        <label htmlFor="treatment-active" className="flex min-h-11 items-center gap-3 sm:col-span-2">
          <input
            id="treatment-active"
            type="checkbox"
            className="accent-primary size-5"
            checked={form.active}
            onChange={(event) => change({ active: event.target.checked })}
          />
          Aktif, bisa dipilih untuk booking
        </label>
      </div>
    </FormDialog>
  );
}
