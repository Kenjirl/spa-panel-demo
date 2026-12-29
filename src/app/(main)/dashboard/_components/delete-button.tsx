"use client";

import { useState } from "react";

import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { dateOf } from "@/lib/spa/dates";
import { type Deletable, useNow, useSpa } from "@/lib/spa/store";

import { attempt } from "./attempt";

interface ItemProps {
  kind: Deletable;
  item: { id: string; name: string };
}

const EFFECT: Record<Deletable, string> = {
  customers:
    "Pelanggan ini hilang dari daftar, pencarian, dan Tindak Lanjut. Riwayat kunjungannya tetap tersimpan. Anda bisa mengembalikannya dari bagian Dihapus di halaman Pelanggan.",
  treatments:
    "Perawatan ini tidak bisa dipilih lagi dan hilang dari halaman publik. Kunjungan lama tetap menampilkan namanya. Anda bisa mengembalikannya dari bagian Dihapus di halaman Perawatan.",
};

export function DeleteButton({ kind, item, onDeleted }: ItemProps & { onDeleted?: () => void }) {
  const { visits, setDeleted } = useSpa();
  const today = dateOf(useNow());
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const upcoming = visits.filter(
    (visit) =>
      (kind === "customers" ? visit.customer_id : visit.treatment_id) === item.id &&
      visit.status === "booking" &&
      dateOf(visit.starts_at) >= today,
  ).length;

  const onDelete = async () => {
    setSaving(true);
    const done = await attempt(() => setDeleted(kind, item.id, true));
    setSaving(false);
    if (!done) return;
    toast.success(`${item.name} dihapus`);
    setOpen(false);
    onDeleted?.();
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          size="lg"
          className="text-destructive hover:text-destructive"
          aria-label={`Hapus ${item.name}`}
        >
          Hapus
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus {item.name}?</AlertDialogTitle>
          <AlertDialogDescription>{EFFECT[kind]}</AlertDialogDescription>
        </AlertDialogHeader>
        {upcoming > 0 && (
          <p className="text-sm font-medium">
            Masih ada {upcoming} booking mendatang. Booking itu tetap ada di Jadwal, jadi batalkan sendiri kalau perlu.
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel size="lg">Tutup</AlertDialogCancel>
          <Button
            size="lg"
            className="bg-destructive text-background hover:bg-destructive/90"
            disabled={saving}
            onClick={onDelete}
          >
            {saving ? "Menghapus..." : "Hapus"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function RestoreButton({ kind, item }: ItemProps) {
  const setDeleted = useSpa((state) => state.setDeleted);
  const [saving, setSaving] = useState(false);

  const onRestore = async () => {
    setSaving(true);
    if (await attempt(() => setDeleted(kind, item.id, false))) toast.success(`${item.name} dikembalikan`);
    setSaving(false);
  };

  return (
    <Button variant="outline" size="lg" disabled={saving} onClick={onRestore} aria-label={`Kembalikan ${item.name}`}>
      {saving ? "Mengembalikan..." : "Kembalikan"}
    </Button>
  );
}

/** What was deleted, closed by default and absent when there is nothing to bring back. */
export function DeletedList({ kind }: { kind: Deletable }) {
  const deleted = useSpa((state) => state[kind]).filter((item) => item.deleted_at);
  if (deleted.length === 0) return null;
  return (
    <details className="mt-10">
      <summary className="text-muted-foreground focus-visible:outline-ring w-fit cursor-pointer py-3 focus-visible:outline-2">
        Dihapus ({deleted.length})
      </summary>
      <ul className="divide-y border-y">
        {deleted.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-4 py-3">
            <span className="min-w-0 break-words">{item.name}</span>
            <RestoreButton kind={kind} item={item} />
          </li>
        ))}
      </ul>
    </details>
  );
}
