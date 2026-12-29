import type { Metadata } from "next";

import { PriceList } from "./_components/price-list";

export const metadata: Metadata = { title: "Perawatan" };

export default function Page() {
  return <PriceList />;
}
