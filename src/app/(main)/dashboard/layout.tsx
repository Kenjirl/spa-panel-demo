import type { CSSProperties, ReactNode } from "react";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { Metadata } from "next";

import { ThemeSwitcher } from "@/components/theme-switcher";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { INSTALLABLE } from "@/config/app-config";
import { signOut } from "@/lib/auth-actions";
import { loadSpa, staffClient } from "@/lib/spa/data";

import { DataGate } from "./_components/data-gate";
import { SearchDialog } from "./_components/header/search-dialog";
import { AppSidebar } from "./_components/sidebar/app-sidebar";
import { BottomNav } from "./_components/sidebar/bottom-nav";
import { VisitDialog } from "./_components/visit-dialog";

export const metadata: Metadata = INSTALLABLE;

/** The spa's data, or null when the database does not answer. Sends anyone who is not staff to the login page. */
async function loadForStaff() {
  const supabase = await staffClient().catch(() => undefined);
  if (supabase === null) redirect("/masuk");
  return supabase ? loadSpa(supabase).catch(() => null) : null;
}

export default async function Layout({ children }: Readonly<{ children: ReactNode }>) {
  const [cookieStore, data] = await Promise.all([cookies(), loadForStaff()]);

  return (
    <SidebarProvider
      defaultOpen={cookieStore.get("sidebar_state")?.value !== "false"}
      style={{ "--sidebar-width": "calc(var(--spacing) * 60)" } as CSSProperties}
    >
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
            <form action={signOut}>
              <Button type="submit" variant="ghost">
                Keluar
              </Button>
            </form>
          </div>
        </header>
        <div
          id="isi"
          className="mx-auto w-full max-w-screen-2xl min-w-0 flex-1 px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] md:p-8"
        >
          <DataGate data={data}>
            {children}
            <VisitDialog />
          </DataGate>
        </div>
      </SidebarInset>
      <BottomNav />
    </SidebarProvider>
  );
}
