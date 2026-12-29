"use client";

import { useState } from "react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { isSamplePhone, whatsappNumber } from "@/lib/spa/rules";
import { useSpa } from "@/lib/spa/store";

import { attempt } from "../../_components/attempt";
import { SettingsSection } from "./settings-section";

const TIME_ZONES = [
  ["Asia/Jakarta", "WIB (Jakarta)"],
  ["Asia/Makassar", "WITA (Makassar, Bali)"],
  ["Asia/Jayapura", "WIT (Jayapura)"],
];

export function SettingsForm() {
  const { settings, saveSettings } = useSpa();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const change = (values: Partial<typeof form>) => setForm((previous) => ({ ...previous, ...values }));

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={async (event) => {
        event.preventDefault();
        if (form.opening_time >= form.closing_time) {
          toast.error("Jam tutup harus setelah jam buka");
          return;
        }
        if (form.booking_enabled && (!whatsappNumber(form.booking_phone) || isSamplePhone(form.booking_phone))) {
          toast.error("Isi nomor WhatsApp spa yang benar untuk menerima booking");
          return;
        }
        setSaving(true);
        await attempt(async () => {
          await saveSettings(form);
          toast.success("Pengaturan disimpan");
          if (form.booking_enabled !== settings.booking_enabled) {
            toast.success(`Booking lewat WhatsApp ${form.booking_enabled ? "diaktifkan" : "dinonaktifkan"}`);
          }
        });
        setSaving(false);
      }}
    >
      <SettingsSection title="Nama spa" description="Dipakai di pesan WhatsApp.">
        <Input
          aria-label="Nama spa"
          required
          value={form.spa_name}
          onChange={(event) => change({ spa_name: event.target.value })}
        />
      </SettingsSection>

      <SettingsSection title="Jam operasional" description="Menentukan jam di Jadwal, juga yang dilihat pengunjung.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="opening">Jam buka</FieldLabel>
            <Input
              id="opening"
              type="time"
              required
              value={form.opening_time}
              onChange={(event) => change({ opening_time: event.target.value })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="closing">Jam tutup</FieldLabel>
            <Input
              id="closing"
              type="time"
              required
              value={form.closing_time}
              onChange={(event) => change({ closing_time: event.target.value })}
            />
          </Field>
          <Field className="sm:col-span-2">
            <FieldLabel htmlFor="time-zone">Zona waktu</FieldLabel>
            <NativeSelect
              id="time-zone"
              className="w-full"
              value={form.time_zone}
              onChange={(event) => change({ time_zone: event.target.value })}
            >
              {TIME_ZONES.map(([value, label]) => (
                <NativeSelectOption key={value} value={value}>
                  {label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        </div>
      </SettingsSection>

      <SettingsSection
        title="Pesan WhatsApp: Tindak Lanjut"
        description="Untuk mengajak pelanggan datang lagi. Dipakai tombol WhatsApp di Tindak Lanjut dan di Perlu dihubungi (Beranda)."
      >
        <Field>
          <Textarea
            aria-label="Pesan WhatsApp untuk Tindak Lanjut"
            rows={4}
            required
            value={form.whatsapp_message}
            onChange={(event) => change({ whatsapp_message: event.target.value })}
          />
          <FieldDescription>{"{nama}, {perawatan} dan {spa} diganti otomatis dengan data pelanggan."}</FieldDescription>
        </Field>
      </SettingsSection>

      <SettingsSection
        title="Booking lewat WhatsApp"
        description="Pengunjung memilih waktu di Jadwal dan perawatan, lalu mengirim pesan ke nomor Anda. Booking tetap Anda catat sendiri di panel."
      >
        <div className="flex flex-col gap-5">
          <Field orientation="horizontal" className="min-h-11">
            <FieldLabel htmlFor="booking-enabled">Tampilkan di halaman publik</FieldLabel>
            <Switch
              id="booking-enabled"
              checked={form.booking_enabled}
              onCheckedChange={(booking_enabled) => change({ booking_enabled })}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="booking-phone">Nomor WhatsApp spa</FieldLabel>
            <Input
              id="booking-phone"
              type="tel"
              autoComplete="tel"
              maxLength={30}
              required={form.booking_enabled}
              value={form.booking_phone}
              onChange={(event) => change({ booking_phone: event.target.value })}
            />
            <FieldDescription>
              Selama booking aktif, siapa pun bisa melihat nomor ini. Perubahan tampil di halaman publik dalam satu
              menit.
            </FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="booking-message">Isi pesan dari pengunjung</FieldLabel>
            <Textarea
              id="booking-message"
              rows={4}
              maxLength={1000}
              required
              value={form.booking_message}
              onChange={(event) => change({ booking_message: event.target.value })}
            />
            <FieldDescription>
              {"{perawatan}, {tanggal}, {jam} dan {spa} diganti otomatis dengan pilihan pengunjung."}
            </FieldDescription>
          </Field>
        </div>
      </SettingsSection>

      <Button type="submit" size="lg" disabled={saving} className="self-start">
        {saving ? "Menyimpan..." : "Simpan pengaturan"}
      </Button>
    </form>
  );
}
