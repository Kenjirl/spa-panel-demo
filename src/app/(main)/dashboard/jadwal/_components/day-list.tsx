"use client";

import { cn } from "cn";

import { addDays, dateOf, formatDate, startOfWeek, timeOf } from "@/lib/spa/dates";
import type { Visit } from "@/lib/spa/types";

import { useNames } from "../../_components/use-names";
import { useVisitDialog } from "../../_components/visit-dialog-store";
import { StatusBadge } from "../../_components/visit-status";

interface DayListProps {
  date: string;
  today: string;
  visits: Visit[];
  onDateChange: (date: string) => void;
}

/** The jadwal on a phone: pick a day of the week, then read down the list. */
export function DayList({ date, today, visits, onDateChange }: DayListProps) {
  const names = useNames();
  const openEdit = useVisitDialog((state) => state.openEdit);
  const monday = startOfWeek(date);
  const days = Array.from({ length: 7 }, (_, index) => addDays(monday, index));
  const dayVisits = visits
    .filter((visit) => dateOf(visit.starts_at) === date)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));

  return (
    <>
      <div className="mb-5 grid grid-cols-7 gap-1">
        {days.map((day) => {
          const count = visits.filter((visit) => dateOf(visit.starts_at) === day).length;
          return (
            <button
              key={day}
              type="button"
              aria-pressed={day === date}
              aria-label={`${formatDate(day, "long")}, ${count} janji`}
              onClick={() => onDateChange(day)}
              className={cn(
                "active:bg-accent flex min-h-16 flex-col items-center justify-center rounded-md border text-xs",
                day === date && "border-primary bg-primary text-primary-foreground",
                day === today && day !== date && "border-primary",
              )}
            >
              {formatDate(day, "weekday")}
              <span className="font-heading text-lg leading-tight">{Number(day.slice(8))}</span>
              <span>{count || "\u00a0"}</span>
            </button>
          );
        })}
      </div>

      <h2 className="font-heading mb-3 text-xl">{formatDate(date, "long")}</h2>
      {dayVisits.length === 0 && <p className="text-muted-foreground">Belum ada janji di hari ini.</p>}
      <ol className="divide-y border-y empty:hidden">
        {dayVisits.map((visit) => (
          <li key={visit.id}>
            <button
              type="button"
              onClick={() => openEdit(visit)}
              className="active:bg-accent flex w-full items-center gap-4 py-3 text-left"
            >
              <span className="w-14 shrink-0 tabular-nums">
                <span className="font-heading block text-lg leading-tight">{timeOf(visit.starts_at)}</span>
                <span className="text-muted-foreground block text-xs">{timeOf(visit.ends_at)}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{names.customer(visit.customer_id)}</span>
                <span className="text-muted-foreground block text-sm">
                  {names.treatment(visit.treatment_id)}, {names.therapist(visit.therapist_id)}
                </span>
              </span>
              <StatusBadge status={visit.status} />
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}
