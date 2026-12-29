import type { CSSProperties, ReactNode } from "react";

import type { Metadata } from "next";

import { DemoNotice } from "@/components/demo-notice";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { INSTALLABLE } from "@/config/app-config";

import { DataGate } from "./_components/data-gate";
import { SearchDialog } from "./_components/header/search-dialog";
import { SignOutButton } from "./_components/header/sign-out-button";
import { AppSidebar } from "./_components/sidebar/app-sidebar";
import { BottomNav } from "./_components/sidebar/bottom-nav";
import { VisitDialog } from "./_components/visit-dialog";

export const metadata: Metadata = INSTALLABLE;

export default function Layout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <SidebarProvider style={{ "--sidebar-width": "calc(var(--spacing) * 60)" } as CSSProperties}>
      <a
        href="#isi"
        className="focus:bg-primary focus:text-primary-foreground sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:px-4 focus:py-3"
      >
        Langsung ke isi
      </a>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <header className="bg-background sticky top-0 z-30 flex h-14 shrink-0 items-center gap-1 border-b px-2 md:px-4">
          <SidebarTrigger aria-label="Lipat atau buka menu" className="hidden md:inline-flex" />
          <SearchDialog />
          <div className="ml-auto flex items-center gap-1">
            <ThemeSwitcher />
            <SignOutButton />
          </div>
        </header>
        <div
          id="isi"
          className="mx-auto w-full max-w-screen-2xl min-w-0 flex-1 px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] md:p-8"
        >
          <DemoNotice />
          <DataGate>
            {children}
            <VisitDialog />
          </DataGate>
        </div>
      </SidebarInset>
      <BottomNav />
    </SidebarProvider>
  );
}
