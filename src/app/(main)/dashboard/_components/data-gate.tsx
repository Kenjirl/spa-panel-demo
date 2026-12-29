"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSpa } from "@/lib/spa/store";
import type { SpaData } from "@/lib/spa/types";

const REFRESH_MS = 60_000;

/** Hands the server's data to the screens, and fetches it again so changes made on another device show up. */
export function DataGate({ data, children }: { data: SpaData | null; children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const writesAtRequest = useRef(0);

  const refresh = useCallback(() => {
    writesAtRequest.current = useSpa.getState().writes;
    router.refresh();
  }, [router]);

  useEffect(() => {
    // A failed refresh keeps the last good data on screen.
    if (!data) return;
    if (useSpa.getState().writes !== writesAtRequest.current) {
      refresh();
      return;
    }
    useSpa.setState(data);
    setReady(true);
  }, [data, refresh]);

  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const timer = setInterval(refreshIfVisible, REFRESH_MS);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [refresh]);

  if (ready) return children;

  if (!data) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <h1 className="font-heading text-2xl">Data belum bisa dibuka</h1>
        <p className="text-muted-foreground max-w-prose">
          Database tidak menjawab. Data Anda tidak berubah. Coba lagi sebentar lagi.
        </p>
        <Button onClick={refresh}>Coba lagi</Button>
      </div>
    );
  }

  return (
    <div role="status" className="flex flex-col gap-4">
      <p className="text-muted-foreground">Memuat data spa...</p>
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-72 w-full" />
    </div>
  );
}
