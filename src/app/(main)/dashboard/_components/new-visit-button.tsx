"use client";

import { Button } from "@/components/ui/button";

import { useVisitDialog, type VisitDraft } from "./visit-dialog-store";

export function NewVisitButton({ draft }: { draft?: VisitDraft }) {
  const openNew = useVisitDialog((state) => state.openNew);
  return (
    <Button size="lg" onClick={() => openNew(draft)}>
      Booking baru
    </Button>
  );
}
