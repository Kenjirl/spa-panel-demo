import type { Metadata } from "next";

import { TherapistDetail } from "./_components/therapist-detail";

export const metadata: Metadata = { title: "Detail terapis" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TherapistDetail id={decodeURIComponent(id)} />;
}
