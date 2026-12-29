import type { Metadata } from "next";

import { TindakLanjut } from "./_components/tindak-lanjut";

export const metadata: Metadata = { title: "Tindak Lanjut" };

export default function Page() {
  return <TindakLanjut />;
}
