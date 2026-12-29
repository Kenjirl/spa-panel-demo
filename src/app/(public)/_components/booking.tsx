"use client";

import { createContext, type ReactNode, useContext, useId, useRef, useState } from "react";

import { cn } from "cn";
import { MessageCircle, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { PublicBooking, PublicSchedule, PublicTreatment } from "@/lib/spa/data";
import { dateOf, formatDate, minutesOfDay, nowIn, toTime } from "@/lib/spa/dates";
import { fillMessage, isFree, whatsappNumber } from "@/lib/spa/rules";
import { formatRupiah } from "@/lib/utils";

type OpenBooking = (day: string, time: string) => void;
const BookingContext = createContext<OpenBooking | null>(null);

/** Opens the panel with a day and time filled in. Null while booking is switched off. */
export const useOpenBooking = () => useContext(BookingContext);

interface BookingProps {
  booking: PublicBooking;
  treatments: PublicTreatment[];
  children: ReactNode;
}

/** A chat-style panel on every public page. It only writes a message: the visitor sends it, nothing is saved here. */
export function Booking({ booking, treatments, children }: BookingProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  /** The spa's own time, read again on every change. */
  const [now, setNow] = useState("");
  const [schedule, setSchedule] = useState<PublicSchedule | null>(null);
  const latest = useRef("");

  const readClock = () => {
    const current = nowIn(booking.time_zone);
    setNow(current);
    return current;
  };
  const chooseDay = async (date: string) => {
    setDay(date);
    setSchedule(null);
    latest.current = date;
    if (!date || date < dateOf(readClock())) return;
    // Only used for the hint below, so visitors can still send their message when this fails.
    const result = await fetch(`/jadwal/waktu?tanggal=${date}`)
      .then((response) => (response.ok ? (response.json() as Promise<PublicSchedule>) : null))
      .catch(() => null);
    // A slow answer for an earlier choice must not replace the current one.
    if (latest.current === date) setSchedule(result);
  };
  const openAt: OpenBooking = (date, at) => {
    setTime(at);
    setOpen(true);
    void chooseDay(date);
  };

  const treatment = treatments.find((item) => item.name === name);
  const isPast = (current: string) => day !== "" && (time ? `${day}T${time}` : `${day}T23:59`) < current;
  const past = isPast(now);
  // The treatment has to end before closing.
  const lastStart = toTime(minutesOfDay(booking.closing_time) - (treatment?.duration_minutes ?? 0));
  const closed = !past && time !== "" && (time < booking.opening_time || time > lastStart);
  // Beyond 30 days the database answers with today, so nothing is known about that day.
  const full =
    !past &&
    !closed &&
    time !== "" &&
    schedule?.day === day &&
    !isFree(schedule.slots, time, treatment?.duration_minutes ?? 1);
  let hint = "";
  if (past) hint = "Waktu ini sudah lewat. Pilih tanggal atau jam lain.";
  else if (closed)
    hint = `Pilih jam antara ${booking.opening_time} dan ${lastStart}, sesuai jam buka dan lama perawatan.`;
  else if (full) hint = "Waktu ini sudah terisi. Anda tetap bisa menanyakannya lewat WhatsApp.";
  const message =
    treatment && day && time && !past && !closed
      ? fillMessage(booking.message, {
          perawatan: treatment.name,
          tanggal: formatDate(day, "long"),
          jam: time,
          spa: booking.spa_name,
        })
      : null;

  return (
    <BookingContext value={openAt}>
      {children}
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) void chooseDay(day || dateOf(nowIn(booking.time_zone)));
        }}
      >
        <PopoverTrigger asChild>
          <Button className="fixed right-4 bottom-4 z-40 h-12 gap-2 px-5 text-base shadow-lg md:right-8 md:bottom-8">
            {open ? (
              <X aria-hidden="true" className="size-5" />
            ) : (
              <MessageCircle aria-hidden="true" className="size-5" />
            )}
            {open ? "Tutup" : "Booking"}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="end"
          sideOffset={12}
          collisionPadding={16}
          aria-labelledby={`${id}-title`}
          className="max-h-(--radix-popover-content-available-height) w-96 max-w-[calc(100vw-2rem)] gap-4 overflow-y-auto p-4 text-base"
        >
          <div>
            <h2 id={`${id}-title`} className="font-heading text-2xl">
              Booking lewat WhatsApp
            </h2>
            <p className="text-muted-foreground mt-1 text-sm">Booking baru pasti setelah kami membalas pesan Anda.</p>
          </div>
          <Field>
            <FieldLabel htmlFor={`${id}-treatment`}>Perawatan</FieldLabel>
            <NativeSelect
              id={`${id}-treatment`}
              className="w-full"
              value={name}
              onChange={(event) => setName(event.target.value)}
            >
              <NativeSelectOption value="" disabled>
                Pilih perawatan
              </NativeSelectOption>
              {treatments.map((item) => (
                <NativeSelectOption key={item.name} value={item.name}>
                  {item.name}, {item.duration_minutes} menit
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {treatment && <FieldDescription>Harga {formatRupiah(treatment.price)}</FieldDescription>}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel htmlFor={`${id}-day`}>Tanggal</FieldLabel>
              <Input
                id={`${id}-day`}
                type="date"
                min={dateOf(now)}
                max="9999-12-31"
                value={day}
                aria-invalid={past}
                aria-describedby={`${id}-hint`}
                onChange={(event) => chooseDay(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-time`}>Jam</FieldLabel>
              <Input
                id={`${id}-time`}
                type="time"
                min={booking.opening_time}
                max={lastStart}
                value={time}
                aria-invalid={past || closed}
                aria-describedby={`${id}-hint`}
                onChange={(event) => {
                  setTime(event.target.value);
                  readClock();
                }}
              />
            </Field>
            <p
              id={`${id}-hint`}
              role="status"
              className={cn("col-span-2 text-sm empty:hidden", (past || closed) && "text-destructive font-medium")}
            >
              {hint}
            </p>
          </div>
          {message && <p className="bg-muted rounded-md p-3 break-words whitespace-pre-wrap">{message}</p>}
          {message ? (
            <Button asChild size="lg">
              <a
                href={`https://wa.me/${whatsappNumber(booking.phone)}?text=${encodeURIComponent(message)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(event) => {
                  // The panel may have been open long enough for the chosen time to pass.
                  if (isPast(readClock())) event.preventDefault();
                }}
              >
                Buka WhatsApp
              </a>
            </Button>
          ) : (
            <Button size="lg" disabled>
              Buka WhatsApp
            </Button>
          )}
        </PopoverContent>
      </Popover>
    </BookingContext>
  );
}
