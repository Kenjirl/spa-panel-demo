"use client";

import { type ReactNode, useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
import { isSignedIn, useSpaData } from "@/lib/spa/data";
import { useSpa } from "@/lib/spa/store";

/** Hands the browser's data to the screens. Without the demo login it goes to the login page. */
export function DataGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const data = useSpaData();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!data) return;
    if (!isSignedIn()) {
      router.replace("/masuk");
      return;
    }
    useSpa.setState(data);
    setReady(true);
  }, [data, router]);

  if (ready) return children;

  return (
    <div role="status" className="flex flex-col gap-4">
      <p className="text-muted-foreground">Memuat data spa...</p>
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-72 w-full" />
    </div>
  );
}
