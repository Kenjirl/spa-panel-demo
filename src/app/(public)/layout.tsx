import type { ReactNode } from "react";

import Link from "next/link";
import { connection } from "next/server";

import { cn } from "cn";
import type { Metadata } from "next";

import { Brand } from "@/components/brand";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { APP_CONFIG } from "@/config/app-config";
import { loadPublicBooking, loadPublicTreatments } from "@/lib/spa/data";

import { Booking } from "./_components/booking";
import { PublicNav } from "./_components/public-nav";

export const metadata: Metadata = {
  title: { default: APP_CONFIG.name, template: `%s | ${APP_CONFIG.name}` },
  description: `Jadwal dan daftar perawatan ${APP_CONFIG.name}`,
};

/** Open to everyone. Pages here may only use loadPublic... from lib/spa/data.ts. */
export default async function Layout({ children }: Readonly<{ children: ReactNode }>) {
  await connection();
  const [booking, treatments] = await Promise.all([loadPublicBooking(), loadPublicTreatments()]);
  const canBook = booking !== null && treatments.length > 0;

  const page = (
    <div className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col px-4 md:px-8">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b py-4">
        <Link href="/jadwal">
          <Brand variant="full" className="w-28" />
        </Link>
        <div className="flex items-center gap-1">
          <PublicNav />
          <ThemeSwitcher />
        </div>
      </header>
      <main className="flex-1 py-8">{children}</main>
      <footer className={cn("text-muted-foreground border-t py-4 text-sm", canBook && "pb-24")}>
        <Link href="/masuk" className="inline-flex min-h-11 items-center underline underline-offset-4">
          Masuk untuk pengelola
        </Link>
      </footer>
    </div>
  );

  return canBook ? (
    <Booking booking={booking} treatments={treatments}>
      {page}
    </Booking>
  ) : (
    page
  );
}
