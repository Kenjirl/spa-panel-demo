import Link from "next/link";

import { Brand } from "@/components/brand";
import { Sidebar, SidebarContent, SidebarHeader, SidebarRail } from "@/components/ui/sidebar";

import { NavMain } from "./nav-main";

export function AppSidebar() {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link
          href="/dashboard/beranda"
          className="flex justify-center rounded-md py-3 group-data-[collapsible=icon]:py-1"
        >
          <Brand variant="full" className="w-36 group-data-[collapsible=icon]:hidden" />
          <Brand variant="emblem" className="hidden group-data-[collapsible=icon]:block" />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <NavMain />
      </SidebarContent>
      <SidebarRail aria-label="Lipat atau buka menu" title="Lipat atau buka menu" />
    </Sidebar>
  );
}
