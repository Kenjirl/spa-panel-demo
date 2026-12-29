import type { Metadata } from "next";

import { Kunjungan } from "./_components/kunjungan";

export const metadata: Metadata = { title: "Kunjungan" };

export default function Page() {
  return <Kunjungan />;
}
