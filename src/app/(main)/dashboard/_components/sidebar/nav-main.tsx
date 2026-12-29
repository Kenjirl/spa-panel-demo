"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { sidebarItems } from "@/navigation/sidebar/sidebar-items";

export function NavMain() {
  const path = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <nav aria-label="Menu utama">
      {sidebarItems.map((group) => (
        <SidebarGroup key={group.label}>
          <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {group.items.map(({ title, url, icon: Icon }) => {
                const isActive = path.startsWith(url);
                return (
                  <SidebarMenuItem key={url}>
                    <SidebarMenuButton
                      asChild
                      tooltip={title}
                      isActive={isActive}
                      className="data-active:text-primary data-active:font-semibold"
                    >
                      <Link
                        href={url}
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => setOpenMobile(false)}
                      >
                        <Icon aria-hidden="true" />
                        <span>{title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </nav>
  );
}
