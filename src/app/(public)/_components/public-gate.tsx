"use client";

import type { ReactNode } from "react";

import { publicBooking, publicTreatments, useSpaData } from "@/lib/spa/data";

import { Booking } from "./booking";

/** Shows the booking panel when it is switched on in Pengaturan. */
export function PublicGate({ children }: { children: ReactNode }) {
  const data = useSpaData();
  if (!data) return <p className="text-muted-foreground p-8">Memuat demo...</p>;

  const booking = publicBooking(data);
  const treatments = publicTreatments(data);
  if (!booking || treatments.length === 0) return children;
  return (
    <Booking booking={booking} treatments={treatments}>
      {children}
    </Booking>
  );
}
