"use client";

import { cn } from "cn";

import { dateOf, minutesOfDay, timeOf, toTime } from "@/lib/spa/dates";
import type { Settings, Visit } from "@/lib/spa/types";

import { useNames } from "../../_components/use-names";
import { useVisitDialog, type VisitDraft } from "../../_components/visit-dialog-store";
import { STATUS_STYLES } from "../../_components/visit-status";

const SLOT_MINUTES = 30;
const SLOT_REM = 3;

export interface GridColumn {
  key: string;
  label: string;
  sublabel: string;
  isCurrent: boolean;
  visits: Visit[];
  draft: VisitDraft;
}

/** Puts overlapping visits side by side instead of on top of each other. */
function withLanes(visits: Visit[]) {
  const laneEnds: string[] = [];
  const placed = visits
    .toSorted((a, b) => a.starts_at.localeCompare(b.starts_at))
    .map((visit) => {
      const free = laneEnds.findIndex((end) => end <= visit.starts_at);
      const lane = free === -1 ? laneEnds.length : free;
      laneEnds[lane] = visit.ends_at;
      return { visit, lane };
    });
  return placed.map(({ visit, lane }) => {
    const clashes = placed.filter(
      (other) => other.visit.starts_at < visit.ends_at && other.visit.ends_at > visit.starts_at,
    );
    return { visit, lane, lanes: Math.max(...clashes.map((other) => other.lane)) + 1 };
  });
}

function endMinutes(visit: Visit) {
  return dateOf(visit.ends_at) > dateOf(visit.starts_at) ? 24 * 60 : minutesOfDay(timeOf(visit.ends_at));
}

export function TimeGrid({
  columns,
  settings,
  caption,
}: {
  columns: GridColumn[];
  settings: Settings;
  caption: string;
}) {
  const names = useNames();
  const { openNew, openEdit } = useVisitDialog();

  // Bookings outside opening hours still have to be visible.
  const all = columns.flatMap((column) => column.visits);
  const first = Math.min(minutesOfDay(settings.opening_time), ...all.map((v) => minutesOfDay(timeOf(v.starts_at))));
  const last = Math.max(minutesOfDay(settings.closing_time), ...all.map(endMinutes));
  const start = Math.floor(first / SLOT_MINUTES) * SLOT_MINUTES;
  const slots = Array.from({ length: Math.ceil((last - start) / SLOT_MINUTES) }, (_, i) =>
    toTime(start + i * SLOT_MINUTES),
  );
  const toRem = (minutes: number) => `${(minutes / SLOT_MINUTES) * SLOT_REM}rem`;

  return (
    <section aria-label={caption} className="bg-card overflow-x-auto rounded-lg border">
      <div
        className="grid"
        style={{
          gridTemplateColumns: `4rem repeat(${columns.length}, minmax(8rem, 1fr))`,
        }}
      >
        <div className="bg-card sticky left-0 z-20 border-b" />
        {columns.map((column) => (
          <div key={column.key} className={cn("border-b border-l px-3 py-2", column.isCurrent && "bg-accent")}>
            <h2 className="font-heading text-lg leading-tight">{column.label}</h2>
            <p className="text-muted-foreground text-xs">{column.sublabel}</p>
          </div>
        ))}

        <div className="bg-card sticky left-0 z-20" aria-hidden="true">
          {slots.map((time) => (
            <p
              key={time}
              className={cn(
                "border-b pt-1 pr-2 text-right text-xs tabular-nums",
                time.endsWith("30") && "text-muted-foreground",
              )}
              style={{ height: `${SLOT_REM}rem` }}
            >
              {time}
            </p>
          ))}
        </div>
        {columns.map((column) => (
          <div key={column.key} className="relative border-l">
            {slots.map((time) => (
              <button
                key={time}
                type="button"
                aria-label={`Booking ${column.label} jam ${time}`}
                onClick={() => openNew({ ...column.draft, time })}
                className="group text-muted-foreground hover:bg-muted focus-visible:outline-ring block w-full border-b text-xs focus-visible:outline-2 focus-visible:-outline-offset-2"
                style={{ height: `${SLOT_REM}rem` }}
              >
                <span className="opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">+ {time}</span>
              </button>
            ))}
            {withLanes(column.visits).map(({ visit, lane, lanes }) => {
              const from = minutesOfDay(timeOf(visit.starts_at));
              return (
                <button
                  key={visit.id}
                  type="button"
                  onClick={() => openEdit(visit)}
                  className={cn(
                    "focus-visible:outline-ring absolute z-10 flex flex-col overflow-hidden rounded-md border px-2 py-1 text-left text-xs leading-tight hover:brightness-95 focus-visible:outline-2 dark:hover:brightness-125",
                    STATUS_STYLES[visit.status],
                  )}
                  style={{
                    top: `calc(${toRem(from - start)} + 1px)`,
                    height: `calc(${toRem(endMinutes(visit) - from)} - 3px)`,
                    left: `calc(${(lane / lanes) * 100}% + 2px)`,
                    width: `calc(${100 / lanes}% - 4px)`,
                  }}
                >
                  <span className="block shrink-0 truncate text-sm font-semibold">
                    {names.customer(visit.customer_id)}
                  </span>
                  <span className="block shrink-0 truncate">
                    {timeOf(visit.starts_at)} {names.treatment(visit.treatment_id)}
                  </span>
                  <span className="block shrink-0 truncate">
                    {names.therapist(visit.therapist_id)}
                    {visit.status === "hadir" && ", Hadir"}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
