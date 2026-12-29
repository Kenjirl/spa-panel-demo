import type { Metadata } from "next";

import { Perawatan } from "./_components/perawatan";

export const metadata: Metadata = { title: "Perawatan" };

export default function Page() {
  return <Perawatan />;
}
