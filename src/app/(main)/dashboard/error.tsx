"use client";

import { Button } from "@/components/ui/button";

export default function DashboardError({ retry }: { error: Error; retry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3">
      <h1 className="font-heading text-2xl">Halaman ini gagal dibuka</h1>
      <p className="text-muted-foreground">Data Anda tidak berubah. Coba buka lagi.</p>
      <Button onClick={() => retry()}>Coba lagi</Button>
    </div>
  );
}
