import type { Metadata } from "next";

import { PelangganList } from "./_components/pelanggan";

export const metadata: Metadata = { title: "Pelanggan" };

export default function Page() {
  return <PelangganList />;
}
