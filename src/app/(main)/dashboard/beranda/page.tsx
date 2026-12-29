import type { Metadata } from "next";

import { Beranda } from "./_components/beranda";

export const metadata: Metadata = { title: "Beranda" };

export default function Page() {
  return <Beranda />;
}
