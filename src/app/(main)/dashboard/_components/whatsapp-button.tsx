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
import { fillMessage } from "@/lib/spa/rules";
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
          <DialogDescription>
            Di aplikasi asli, tombol ini membuka WhatsApp dengan pesan yang sudah terisi.
          </DialogDescription>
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
        <p className="font-medium">Ini demo, jadi WhatsApp tidak dibuka. Pesannya tetap bisa disalin.</p>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" size="lg">
              Tutup
            </Button>
          </DialogClose>
          <Button size="lg" disabled>
            Buka WhatsApp
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
