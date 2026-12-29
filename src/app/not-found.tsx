import Link from "next/link";

import type { Metadata } from "next";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

export default function NotFound() {
  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-3 p-4 text-center">
      <h1 className="font-heading text-2xl">Halaman tidak ditemukan</h1>
      <p className="text-muted-foreground">Alamatnya mungkin salah ketik atau sudah dipindah.</p>
      <Button asChild variant="outline">
        <Link href="/">Kembali ke halaman utama</Link>
      </Button>
    </main>
  );
}
