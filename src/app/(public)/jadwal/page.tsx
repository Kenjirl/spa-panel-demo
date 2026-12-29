import Link from "next/link";

import { cn } from "cn";
import type { Metadata } from "next";

import { loadPublicSchedule } from "@/lib/spa/data";
import { addDays, formatDate, isDate } from "@/lib/spa/dates";

import { SlotList } from "./_components/slot-list";

export const metadata: Metadata = { title: "Jadwal" };

const DAYS_AHEAD = 14;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  const { tanggal } = await searchParams;
  const { today, day, slots } = await loadPublicSchedule(isDate(tanggal) ? tanggal : undefined);
  const free = slots.flatMap(({ time, state }) => (state === "tersedia" ? [time] : []));
  const days = Array.from({ length: DAYS_AHEAD }, (_, index) => addDays(today, index));

  return (
    <>
      <h1 className="font-heading text-3xl md:text-4xl">Jadwal</h1>
      <p className="text-muted-foreground mt-1 mb-6 max-w-prose">
        Waktu yang masih kosong. Perawatan lebih dari 30 menit butuh beberapa waktu kosong berurutan.
      </p>

      <nav aria-label="Pilih hari" className="mb-8 grid grid-cols-7 gap-1 sm:gap-2">
        {days.map((date) => (
          <Link
            key={date}
            href={`/jadwal?tanggal=${date}`}
            aria-current={date === day ? "date" : undefined}
            aria-label={formatDate(date, "long")}
            className={cn(
              "hover:bg-accent flex min-h-14 flex-col items-center justify-center rounded-md border text-sm",
              date === day && "bg-primary text-primary-foreground hover:bg-primary border-primary",
            )}
          >
            <span>{formatDate(date, "weekday")}</span>
            <span className="font-heading text-lg">{Number(date.slice(8))}</span>
          </Link>
        ))}
      </nav>

      <h2 className="font-heading mb-3 text-2xl">{formatDate(day, "long")}</h2>
      {free.length > 0 ? (
        <SlotList day={day} times={free} />
      ) : (
        <p>
          {slots.every((slot) => slot.state === "lewat")
            ? "Jam buka hari ini sudah selesai. Pilih hari lain di atas."
            : "Tidak ada waktu kosong lagi di hari ini. Pilih hari lain di atas."}
        </p>
      )}
    </>
  );
}
