import { create } from "zustand";

import type { Visit } from "@/lib/spa/types";

/** What a new booking starts with, for example the slot tapped in the jadwal. */
export interface VisitDraft {
  customer_id?: string;
  treatment_id?: string;
  therapist_id?: string;
  date?: string;
  time?: string;
}

interface VisitDialogState {
  isOpen: boolean;
  visit?: Visit;
  draft: VisitDraft;
  /** Changes on every opening, so the form starts fresh. */
  key: number;
  openNew: (draft?: VisitDraft) => void;
  openEdit: (visit: Visit) => void;
  close: () => void;
}

export const useVisitDialog = create<VisitDialogState>()((set) => ({
  isOpen: false,
  draft: {},
  key: 0,
  openNew: (draft = {}) => set((state) => ({ isOpen: true, visit: undefined, draft, key: state.key + 1 })),
  openEdit: (visit) => set((state) => ({ isOpen: true, visit, draft: {}, key: state.key + 1 })),
  close: () => set({ isOpen: false }),
}));
