"use client";

import { Copy } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { fillMessage, isSamplePhone, whatsappNumber } from "@/lib/spa/rules";
import { useSpa } from "@/lib/spa/store";
import type { Customer } from "@/lib/spa/types";

async function copy(text: string, name: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${name} disalin`);
  } catch {
    // Browsers only allow copying on https or localhost.
    toast.error(`${name} tidak bisa disalin di sini. Pilih teksnya, lalu salin sendiri.`);
  }
}

/** Shows the message first. Nothing is sent until staff presses send in WhatsApp itself. */
export function WhatsappButton({ customer, treatmentName }: { customer: Customer; treatmentName: string }) {
  const settings = useSpa((state) => state.settings);
  const number = whatsappNumber(customer.phone);
  const isSample = isSamplePhone(customer.phone);
  const message = fillMessage(settings.whatsapp_message, {
    nama: customer.name,
    perawatan: treatmentName,
    spa: settings.spa_name,
  });

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" aria-label={`WhatsApp ${customer.name}`}>
          WhatsApp
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl">Pesan untuk {customer.name}</DialogTitle>
          <DialogDescription>Salin, atau buka WhatsApp dengan pesan yang sudah terisi.</DialogDescription>
        </DialogHeader>
        <div className="flex items-center justify-between gap-3">
          <p className="text-lg tabular-nums">{customer.phone || "Nomor HP belum diisi"}</p>
          {customer.phone && (
            <Button variant="outline" onClick={() => copy(customer.phone, "Nomor")}>
              <Copy aria-hidden="true" />
              Salin nomor
            </Button>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <p className="bg-muted w-full rounded-md p-3 whitespace-pre-wrap">{message}</p>
          <Button variant="outline" onClick={() => copy(message, "Pesan")}>
            <Copy aria-hidden="true" />
            Salin pesan
          </Button>
        </div>
        {isSample && (
          <p className="font-medium">
            Ini nomor contoh dan bisa saja milik orang lain, jadi WhatsApp tidak dibuka. Ganti dengan nomor asli dulu.
          </p>
        )}
        {!number && <p className="font-medium">Isi nomor HP yang benar di halaman Pelanggan dulu.</p>}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" size="lg">
              Tutup
            </Button>
          </DialogClose>
          {number && !isSample ? (
            <Button asChild size="lg">
              <a
                href={`https://wa.me/${number}?text=${encodeURIComponent(message)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Buka WhatsApp
              </a>
            </Button>
          ) : (
            <Button size="lg" disabled>
              Buka WhatsApp
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
