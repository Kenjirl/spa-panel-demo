"use client";

import { Button } from "@/components/ui/button";
import { resetSpa } from "@/lib/spa/data";

export function DemoNotice() {
  const reset = () => {
    if (!window.confirm("Kembalikan semua data contoh? Perubahan Anda di demo ini akan hilang.")) return;
    resetSpa();
    window.location.reload();
  };

  return (
    <aside
      aria-label="Tentang demo ini"
      className="bg-muted mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-md px-4 py-2 text-sm"
    >
      <p>Ini demo dengan data contoh. Perubahan hanya tersimpan di browser ini, jadi jangan isi data pelanggan asli.</p>
      <div className="flex items-center gap-4">
        <Button variant="outline" onClick={reset}>
          Reset demo
        </Button>
        <a
          href="https://github.com/Kenjirl/spa-panel-demo"
          className="inline-flex min-h-11 items-center underline underline-offset-4"
        >
          Lihat kodenya
        </a>
      </div>
    </aside>
  );
}
