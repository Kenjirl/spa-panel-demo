"use client";

import { Button } from "@/components/ui/button";

export default function AppError({ retry }: { error: Error; retry: () => void }) {
  return (
    <main role="alert" className="mx-auto flex max-w-prose flex-col items-start gap-3 px-4 py-10">
      <h1 className="font-heading text-2xl">Halaman ini belum bisa dibuka</h1>
      <p className="text-muted-foreground">Ada gangguan sebentar. Coba buka lagi.</p>
      <Button onClick={() => retry()}>Coba lagi</Button>
    </main>
  );
}
