import { Suspense } from "react";

import type { Metadata } from "next";

import { Schedule } from "./_components/schedule";

export const metadata: Metadata = { title: "Jadwal" };

export default function Page() {
  return (
    <Suspense>
      <Schedule />
    </Suspense>
  );
}
