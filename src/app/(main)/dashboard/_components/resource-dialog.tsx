"use client";

import { useState } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSpa } from "@/lib/spa/store";
import type { Resource, Therapist } from "@/lib/spa/types";

import { FormDialog } from "./form-dialog";

export type ResourceKind = "therapists" | "rooms";

interface ResourceDialogProps {
  kind: ResourceKind;
  /** Leave out to add a new one. */
  item?: Resource | Therapist;
}

export function ResourceDialog({ kind, item }: ResourceDialogProps) {
  const [open, setOpen] = useState(false);
  const itemName = kind === "therapists" ? "Terapis" : "Ruangan";
  return (
    <>
      <Button
        size="lg"
        variant={item ? "outline" : "default"}
        aria-label={item && `Ubah ${item.name}`}
        onClick={() => setOpen(true)}
      >
        {item ? "Ubah" : `${itemName} baru`}
      </Button>
      {open && <ResourceForm kind={kind} item={item} itemName={itemName} onClose={() => setOpen(false)} />}
    </>
  );
}

function ResourceForm({
  kind,
  item,
  itemName,
  onClose,
}: ResourceDialogProps & { itemName: string; onClose: () => void }) {
  const items = useSpa((state) => state[kind]);
  const saveResource = useSpa((state) => state.saveResource);
  const [form, setForm] = useState({
    name: item?.name ?? "",
    active: item?.active ?? true,
    commission: String(item && "commission_percent" in item ? item.commission_percent : 0),
  });
  const change = (values: Partial<typeof form>) => setForm((previous) => ({ ...previous, ...values }));
  // Every booking needs a therapist, so the last one has to stay.
  const isLast = kind === "therapists" && item?.active === true && items.filter(({ active }) => active).length === 1;

  const onSubmit = async () => {
    const name = form.name.trim();
    if (!name) {
      toast.error(`Isi nama ${itemName.toLowerCase()}`);
      return;
    }
    const commission = kind === "therapists" ? { commission_percent: Number(form.commission) } : {};
    await saveResource(kind, { name, active: form.active, ...commission }, item?.id);
    if (item && item.active !== form.active) toast.success(`${name} ${form.active ? "diaktifkan" : "dinonaktifkan"}`);
    else toast.success(`${name} ${item ? "disimpan" : "ditambahkan"}`);
    onClose();
  };

  return (
    <FormDialog
      open
      onOpenChange={onClose}
      title={item ? `Ubah ${itemName.toLowerCase()}` : `${itemName} baru`}
      description="Nama baru juga dipakai di kunjungan lama."
      onSubmit={onSubmit}
    >
      <div className="grid gap-4">
        <Field>
          <FieldLabel htmlFor="resource-name">Nama</FieldLabel>
          <Input
            id="resource-name"
            required
            value={form.name}
            onChange={(event) => change({ name: event.target.value })}
          />
        </Field>
        {kind === "therapists" && (
          <Field>
            <FieldLabel htmlFor="resource-commission">Komisi (%)</FieldLabel>
            <Input
              id="resource-commission"
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              step={1}
              required
              value={form.commission}
              onChange={(event) => change({ commission: event.target.value })}
            />
            <FieldDescription>
              Dihitung saat kunjungan menjadi Hadir, jadi perubahan tidak mengubah yang sudah lewat.
            </FieldDescription>
          </Field>
        )}
        <div>
          <label htmlFor="resource-active" className="flex min-h-11 items-center gap-3">
            <input
              id="resource-active"
              type="checkbox"
              className="accent-primary size-5"
              checked={form.active}
              disabled={isLast}
              onChange={(event) => change({ active: event.target.checked })}
            />
            Aktif, bisa dipilih untuk booking
          </label>
          {isLast && (
            <p className="text-muted-foreground text-sm">
              Harus ada satu terapis aktif, jadi yang ini tidak bisa dimatikan.
            </p>
          )}
        </div>
      </div>
    </FormDialog>
  );
}
