import type { Metadata } from "next";

import { CustomerDetail } from "./_components/customer-detail";

export const metadata: Metadata = { title: "Detail pelanggan" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerDetail id={decodeURIComponent(id)} />;
}
