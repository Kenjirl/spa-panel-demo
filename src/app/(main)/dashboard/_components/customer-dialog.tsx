"use client";

import { useState } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSpa } from "@/lib/spa/store";
import type { Customer } from "@/lib/spa/types";

import { FormDialog } from "./form-dialog";

export function CustomerDialog({ customer }: { customer?: Customer }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="lg" variant={customer ? "outline" : "default"} onClick={() => setOpen(true)}>
        {customer ? "Ubah data" : "Pelanggan baru"}
      </Button>
      {open && <CustomerForm customer={customer} onClose={() => setOpen(false)} />}
    </>
  );
}

function CustomerForm({ customer, onClose }: { customer?: Customer; onClose: () => void }) {
  const saveCustomer = useSpa((state) => state.saveCustomer);
  const [form, setForm] = useState({
    name: customer?.name ?? "",
    phone: customer?.phone ?? "",
    birthday: customer?.birthday ?? "",
    notes: customer?.notes ?? "",
  });
  const change = (values: Partial<typeof form>) => setForm((previous) => ({ ...previous, ...values }));

  const onSubmit = async () => {
    const name = form.name.trim();
    if (!name) {
      toast.error("Isi nama pelanggan");
      return;
    }
    await saveCustomer(
      { name, phone: form.phone.trim(), birthday: form.birthday || null, notes: form.notes.trim() },
      customer?.id,
    );
    toast.success(`${name} disimpan`);
    onClose();
  };

  return (
    <FormDialog
      open
      onOpenChange={onClose}
      title={customer ? "Ubah data pelanggan" : "Pelanggan baru"}
      description="Dua pelanggan boleh punya nama yang sama."
      onSubmit={onSubmit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="customer-name">Nama</FieldLabel>
          <Input id="customer-name" required value={form.name} onChange={(e) => change({ name: e.target.value })} />
        </Field>
        <Field>
          <FieldLabel htmlFor="customer-phone">Nomor HP</FieldLabel>
          <Input
            id="customer-phone"
            type="tel"
            value={form.phone}
            onChange={(event) => change({ phone: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="customer-birthday">Tanggal lahir</FieldLabel>
          <Input
            id="customer-birthday"
            type="date"
            value={form.birthday}
            onChange={(event) => change({ birthday: event.target.value })}
          />
        </Field>
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="customer-notes">Alergi dan catatan</FieldLabel>
          <Textarea id="customer-notes" value={form.notes} onChange={(e) => change({ notes: e.target.value })} />
          <FieldDescription>Muncul saat membuat booking untuk pelanggan ini.</FieldDescription>
        </Field>
      </div>
    </FormDialog>
  );
}
