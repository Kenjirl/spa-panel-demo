"use client";

import { useState } from "react";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { addDays, dateOf, formatDate, startOfWeek } from "@/lib/spa/dates";
import { occupiesSlot } from "@/lib/spa/rules";
import { useNow, useSpa } from "@/lib/spa/store";

import { NewVisitButton } from "../../_components/new-visit-button";
import { PageHeader } from "../../_components/page-header";
import { DayList } from "./day-list";
import { type GridColumn, TimeGrid } from "./time-grid";

const TOGGLE_ON = "data-[state=on]:bg-primary data-[state=on]:text-primary-foreground";

const janji = (count: number) => (count === 0 ? "Kosong" : `${count} janji`);

export function Jadwal() {
  const { visits: allVisits, therapists, settings } = useSpa();
  const today = dateOf(useNow());
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [view, setView] = useState<"hari" | "minggu">("hari");
  const [therapistId, setTherapistId] = useState("");

  const date = pickedDate ?? today;
  const visits = allVisits.filter(occupiesSlot);
  const step = view === "hari" ? 1 : 7;
  const monday = startOfWeek(date);

  const dayVisits = visits.filter((visit) => dateOf(visit.starts_at) === date);
  // An inactive therapist keeps a column on days they still have bookings.
  const dayColumns: GridColumn[] = therapists
    .map((therapist) => ({ therapist, own: dayVisits.filter((visit) => visit.therapist_id === therapist.id) }))
    .filter(({ therapist, own }) => therapist.active || own.length > 0)
    .map(({ therapist, own }) => ({
      key: therapist.id,
      label: therapist.name,
      sublabel: janji(own.length),
      isCurrent: false,
      visits: own,
      draft: { date, therapist_id: therapist.id },
    }));
  const weekColumns: GridColumn[] = Array.from({ length: 7 }, (_, index) => {
    const day = addDays(monday, index);
    const own = visits.filter(
      (visit) => dateOf(visit.starts_at) === day && (!therapistId || visit.therapist_id === therapistId),
    );
    return {
      key: day,
      label: formatDate(day, "short"),
      sublabel: janji(own.length),
      isCurrent: day === today,
      visits: own,
      draft: { date: day, therapist_id: therapistId || undefined },
    };
  });

  const period =
    view === "hari" ? formatDate(date, "long") : `${formatDate(monday)} sampai ${formatDate(addDays(monday, 6))}`;

  return (
    <>
      <PageHeader title="Jadwal" description={<span className="hidden md:inline">{period}</span>}>
        <NewVisitButton draft={{ date }} />
      </PageHeader>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="icon-lg"
          aria-label={view === "hari" ? "Hari sebelumnya" : "Minggu sebelumnya"}
          onClick={() => setPickedDate(addDays(date, -step))}
        >
          <ChevronLeft aria-hidden="true" />
        </Button>
        <Button variant="outline" size="lg" onClick={() => setPickedDate(null)} disabled={date === today}>
          Hari ini
        </Button>
        <Button
          variant="outline"
          size="icon-lg"
          aria-label={view === "hari" ? "Hari berikutnya" : "Minggu berikutnya"}
          onClick={() => setPickedDate(addDays(date, step))}
        >
          <ChevronRight aria-hidden="true" />
        </Button>
        <Input
          type="date"
          aria-label="Pilih tanggal"
          value={date}
          onChange={(event) => setPickedDate(event.target.value || null)}
          className="h-9 w-40"
        />
        <div className="ml-auto hidden items-center gap-2 md:flex">
          {view === "minggu" && (
            <NativeSelect
              aria-label="Terapis"
              value={therapistId}
              onChange={(event) => setTherapistId(event.target.value)}
            >
              <NativeSelectOption value="">Semua terapis</NativeSelectOption>
              {therapists.map(({ id, name }) => (
                <NativeSelectOption key={id} value={id}>
                  {name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          )}
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={0}
            aria-label="Tampilan jadwal"
            value={view}
            onValueChange={(value) => (value === "hari" || value === "minggu") && setView(value)}
          >
            <ToggleGroupItem value="hari" className={TOGGLE_ON}>
              Harian
            </ToggleGroupItem>
            <ToggleGroupItem value="minggu" className={TOGGLE_ON}>
              Mingguan
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      <div className="hidden md:block">
        <TimeGrid
          columns={view === "hari" ? dayColumns : weekColumns}
          settings={settings}
          caption={`Jadwal ${period}`}
        />
      </div>
      <div className="md:hidden">
        <DayList date={date} today={today} visits={visits} onDateChange={setPickedDate} />
      </div>
    </>
  );
}
