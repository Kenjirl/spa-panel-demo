"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "cn";
import { Menu } from "lucide-react";

import { useSidebar } from "@/components/ui/sidebar";
import { bottomNavItems } from "@/navigation/sidebar/sidebar-items";

const ITEM = "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs active:bg-accent";

export function BottomNav() {
  const path = usePathname();
  const { openMobile, setOpenMobile } = useSidebar();

  return (
    <nav
      aria-label="Menu cepat"
      className="bg-sidebar fixed inset-x-0 bottom-0 z-40 flex border-t pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {bottomNavItems.map(({ title, url, icon: Icon }) => {
        const isActive = path.startsWith(url);
        return (
          <Link
            key={url}
            href={url}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              ITEM,
              "border-t-2 border-transparent",
              isActive && "border-primary text-primary font-semibold",
            )}
          >
            <Icon aria-hidden="true" className="size-5" />
            {title}
          </Link>
        );
      })}
      <button
        type="button"
        aria-expanded={openMobile}
        onClick={() => setOpenMobile(true)}
        className={cn(ITEM, "border-t-2 border-transparent")}
      >
        <Menu aria-hidden="true" className="size-5" />
        Menu
      </button>
    </nav>
  );
}
