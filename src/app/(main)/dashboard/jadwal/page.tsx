import type { Metadata } from "next";

import { Jadwal } from "./_components/jadwal";

export const metadata: Metadata = { title: "Jadwal" };

export default function Page() {
  return <Jadwal />;
}
