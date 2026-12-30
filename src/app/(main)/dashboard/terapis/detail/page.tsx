import { Suspense } from "react";

import type { Metadata } from "next";

import { TherapistDetail } from "./_components/therapist-detail";

export const metadata: Metadata = { title: "Detail terapis" };

export default function Page() {
  return (
    <Suspense>
      <TherapistDetail />
    </Suspense>
  );
}
