import { Suspense } from "react";

import type { Metadata } from "next";

import { CustomerDetail } from "./_components/customer-detail";

export const metadata: Metadata = { title: "Detail pelanggan" };

export default function Page() {
  return (
    <Suspense>
      <CustomerDetail />
    </Suspense>
  );
}
