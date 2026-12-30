import type { Metadata } from "next";

import { ResourceTable } from "../_components/resource-table";

export const metadata: Metadata = { title: "Ruangan" };

export default function Page() {
  return <ResourceTable kind="rooms" />;
}
