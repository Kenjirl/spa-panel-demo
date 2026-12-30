"use client";

import { useState } from "react";

import { toast } from "sonner";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { dateOf, formatDate, timeOf } from "@/lib/spa/dates";
import { PAYMENT_LABELS } from "@/lib/spa/finance";
import { buildVisit, findWarnings, STATUS_LABELS, type VisitInput } from "@/lib/spa/rules";
import { useNow, useSpa } from "@/lib/spa/store";
import type { PaymentMethod, VisitStatus } from "@/lib/spa/types";
import { formatRupiah } from "@/lib/utils";

import { FormDialog } from "./form-dialog";
import { paymentMethods } from "./payment-select";
import { useVisitDialog } from "./visit-dialog-store";
import { statuses } from "./visit-status";

const NEW_CUSTOMER = "new";

export function VisitDialog() {
  const key = useVisitDialog((state) => state.key);
  return <VisitForm key={key} />;
}

function VisitForm() {
  const { isOpen, visit, draft, close } = useVisitDialog();
  const { customers, treatments, therapists, rooms, visits, settings, saveVisit, saveCustomer } = useSpa();
  const today = dateOf(useNow());

  // Inactive and deleted items stay selectable only on the visit that already uses them.
  const choices = <T extends { id: string; active: boolean; deleted_at?: string | null }>(
    items: T[],
    current?: string | null,
  ) => items.filter((item) => (item.active && !item.deleted_at) || item.id === current);
  const treatmentChoices = choices(treatments, visit?.treatment_id);
  const therapistChoices = choices(therapists, visit?.therapist_id);
  const roomChoices = choices(rooms, visit?.room_id);

  const [form, setForm] = useState(() => {
    const treatmentId = visit?.treatment_id ?? draft.treatment_id ?? "";
    return {
      customerId: visit?.customer_id ?? draft.customer_id ?? "",
      newName: "",
      newPhone: "",
      treatmentId,
      therapistId: visit?.therapist_id ?? draft.therapist_id ?? therapistChoices[0]?.id ?? "",
      roomId: visit?.room_id ?? (!visit && roomChoices.length === 1 ? roomChoices[0].id : ""),
      date: visit ? dateOf(visit.starts_at) : (draft.date ?? today),
      time: visit ? timeOf(visit.starts_at) : (draft.time ?? ""),
      status: visit?.status ?? ("booking" as VisitStatus),
      price: String(visit?.price ?? treatments.find((item) => item.id === treatmentId)?.price ?? ""),
      payment: visit?.payment_method ?? ("" as PaymentMethod | ""),
      notes: visit?.notes ?? "",
      /** undefined until staff types a date themselves. */
      nextVisit: undefined as string | undefined,
    };
  });
  const change = (values: Partial<typeof form>) => setForm((previous) => ({ ...previous, ...values }));

  const treatment = treatments.find((item) => item.id === form.treatmentId);
  const customer = customers.find((item) => item.id === form.customerId);
  const input: VisitInput = {
    customer_id: form.customerId,
    treatment_id: form.treatmentId,
    therapist_id: form.therapistId,
    room_id: form.roomId || null,
    starts_at: `${form.date}T${form.time}`,
    status: form.status,
    price: Number(form.price),
    payment_method: form.payment || null,
    notes: form.notes.trim(),
    next_visit_date: form.nextVisit === undefined ? undefined : form.nextVisit || null,
  };
  const preview = treatment && form.date && form.time ? buildVisit(visit?.id ?? "", input, treatment, visit) : null;
  const warnings = preview ? findWarnings(preview, visits, settings, today) : [];

  const onSubmit = async () => {
    const isNew = form.customerId === NEW_CUSTOMER;
    if (isNew && !form.newName.trim()) {
      toast.error("Isi nama pelanggan baru");
      return;
    }
    let customer_id = form.customerId;
    if (isNew) {
      const added = { name: form.newName.trim(), phone: form.newPhone.trim(), birthday: null, notes: "" };
      customer_id = (await saveCustomer(added)).id;
      // If saving the visit fails next, trying again must not add the customer twice.
      change({ customerId: customer_id });
    }
    await saveVisit({ ...input, customer_id }, visit?.id);
    toast.success(visit ? "Perubahan disimpan" : "Kunjungan disimpan", {
      description: `${formatDate(form.date, "long")}, ${form.time}`,
    });
    close();
  };

  return (
    <FormDialog
      open={isOpen}
      onOpenChange={(open) => !open && close()}
      title={visit ? "Ubah kunjungan" : "Booking baru"}
      description={
        visit ? "Perubahan langsung terlihat di Jadwal dan Kunjungan." : "Satu booking untuk satu perawatan."
      }
      submitLabel={warnings.length > 0 ? "Tetap simpan" : "Simpan"}
      onSubmit={onSubmit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="visit-customer">Pelanggan</FieldLabel>
          <NativeSelect
            id="visit-customer"
            required
            className="w-full"
            value={form.customerId}
            onChange={(event) => change({ customerId: event.target.value })}
          >
            <NativeSelectOption value="">Pilih pelanggan</NativeSelectOption>
            <NativeSelectOption value={NEW_CUSTOMER}>+ Pelanggan baru</NativeSelectOption>
            {customers
              .filter((item) => !item.deleted_at || item.id === visit?.customer_id)
              .toSorted((a, b) => a.name.localeCompare(b.name, "id"))
              .map(({ id, name, phone }) => (
                <NativeSelectOption key={id} value={id}>
                  {phone ? `${name} (${phone})` : name}
                </NativeSelectOption>
              ))}
          </NativeSelect>
          {customer?.notes && (
            <FieldDescription className="text-foreground font-medium">Catatan: {customer.notes}</FieldDescription>
          )}
        </Field>

        {form.customerId === NEW_CUSTOMER && (
          <>
            <Field>
              <FieldLabel htmlFor="visit-new-name">Nama</FieldLabel>
              <Input
                id="visit-new-name"
                required
                value={form.newName}
                onChange={(event) => change({ newName: event.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="visit-new-phone">Nomor HP</FieldLabel>
              <Input
                id="visit-new-phone"
                type="tel"
                value={form.newPhone}
                onChange={(event) => change({ newPhone: event.target.value })}
              />
            </Field>
          </>
        )}

        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="visit-treatment">Perawatan</FieldLabel>
          <NativeSelect
            id="visit-treatment"
            required
            className="w-full"
            value={form.treatmentId}
            onChange={(event) => {
              const next = treatments.find((item) => item.id === event.target.value);
              change({ treatmentId: event.target.value, price: String(next?.price ?? "") });
            }}
          >
            <NativeSelectOption value="">Pilih perawatan</NativeSelectOption>
            {treatmentChoices.map((item) => (
              <NativeSelectOption key={item.id} value={item.id}>
                {`${item.name}, ${item.duration_minutes} menit, ${formatRupiah(item.price)}`}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>

        <Field>
          <FieldLabel htmlFor="visit-date">Tanggal</FieldLabel>
          <Input
            id="visit-date"
            type="date"
            required
            value={form.date}
            onChange={(event) => change({ date: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="visit-time">Jam mulai</FieldLabel>
          <Input
            id="visit-time"
            type="time"
            required
            value={form.time}
            onChange={(event) => change({ time: event.target.value })}
          />
          {preview && <FieldDescription>Selesai {timeOf(preview.ends_at)}</FieldDescription>}
        </Field>

        <Field>
          <FieldLabel htmlFor="visit-therapist">Terapis</FieldLabel>
          <NativeSelect
            id="visit-therapist"
            required
            className="w-full"
            value={form.therapistId}
            onChange={(event) => change({ therapistId: event.target.value })}
          >
            {therapistChoices.map(({ id, name }) => (
              <NativeSelectOption key={id} value={id}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="visit-room">Ruangan</FieldLabel>
          <NativeSelect
            id="visit-room"
            className="w-full"
            value={form.roomId}
            onChange={(event) => change({ roomId: event.target.value })}
          >
            <NativeSelectOption value="">Tanpa ruangan</NativeSelectOption>
            {roomChoices.map(({ id, name }) => (
              <NativeSelectOption key={id} value={id}>
                {name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>

        <Field>
          <FieldLabel htmlFor="visit-status">Status</FieldLabel>
          <NativeSelect
            id="visit-status"
            className="w-full"
            value={form.status}
            onChange={(event) => change({ status: event.target.value as VisitStatus })}
          >
            {statuses.map((status) => (
              <NativeSelectOption key={status} value={status}>
                {STATUS_LABELS[status]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="visit-price">Harga (Rp)</FieldLabel>
          <Input
            id="visit-price"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            required
            value={form.price}
            onChange={(event) => change({ price: event.target.value })}
          />
          {treatment && Number(form.price) < treatment.price && (
            <FieldDescription>
              Diskon {formatRupiah(treatment.price - Number(form.price))} dari harga menu
            </FieldDescription>
          )}
        </Field>

        {form.status === "hadir" && (
          <>
            <Field>
              <FieldLabel htmlFor="visit-payment">Cara bayar</FieldLabel>
              <NativeSelect
                id="visit-payment"
                className="w-full"
                value={form.payment}
                onChange={(event) => change({ payment: event.target.value as PaymentMethod | "" })}
              >
                <NativeSelectOption value="">Belum dicatat</NativeSelectOption>
                {paymentMethods.map((method) => (
                  <NativeSelectOption key={method} value={method}>
                    {PAYMENT_LABELS[method]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="visit-next">Kunjungan berikutnya</FieldLabel>
              <Input
                id="visit-next"
                type="date"
                min={form.date}
                value={form.nextVisit ?? preview?.next_visit_date ?? ""}
                onChange={(event) => change({ nextVisit: event.target.value })}
              />
              <FieldDescription>Terisi otomatis dari jarak perawatan. Boleh diganti atau dikosongkan.</FieldDescription>
            </Field>
          </>
        )}

        <Field className="sm:col-span-2">
          <FieldLabel htmlFor="visit-notes">Catatan kunjungan</FieldLabel>
          <Textarea id="visit-notes" value={form.notes} onChange={(event) => change({ notes: event.target.value })} />
        </Field>
      </div>

      <div role="status">
        {warnings.length > 0 && (
          <ul className="border-destructive text-destructive rounded-md border p-3 font-medium">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        )}
      </div>
    </FormDialog>
  );
}
