import type { Metadata } from "next";

import { Keuangan } from "./_components/keuangan";

export const metadata: Metadata = { title: "Keuangan" };

export default function Page() {
  return <Keuangan />;
}
