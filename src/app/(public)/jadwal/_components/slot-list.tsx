"use client";

import { cn } from "cn";

import { useOpenBooking } from "../../_components/booking";

/** The free times of one day. They open the booking panel when booking is switched on. */
export function SlotList({ day, times }: { day: string; times: string[] }) {
  const openBooking = useOpenBooking();
  const className =
    "border-primary/50 bg-accent text-accent-foreground flex min-h-11 w-full items-center justify-between gap-2 rounded-md border px-3 py-2.5";

  return (
    <>
      {openBooking && <p className="mb-3">Ketuk salah satu waktu untuk booking lewat WhatsApp.</p>}
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        {times.map((time) => {
          const content = (
            <>
              <span className="tabular-nums">{time}</span>
              <span className="text-sm font-semibold">Tersedia</span>
            </>
          );
          return (
            <li key={time}>
              {openBooking ? (
                <button
                  type="button"
                  className={cn(className, "hover:border-primary active:bg-primary/20")}
                  onClick={() => openBooking(day, time)}
                >
                  {content}
                </button>
              ) : (
                <div className={className}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
