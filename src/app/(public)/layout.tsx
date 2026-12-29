import type { ReactNode } from "react";

import Link from "next/link";

import type { Metadata } from "next";

import { Brand } from "@/components/brand";
import { DemoNotice } from "@/components/demo-notice";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { APP_CONFIG } from "@/config/app-config";

import { PublicGate } from "./_components/public-gate";
import { PublicNav } from "./_components/public-nav";

export const metadata: Metadata = {
  title: { default: APP_CONFIG.name, template: `%s | ${APP_CONFIG.name}` },
  description: `Jadwal dan daftar perawatan ${APP_CONFIG.name}`,
};

export default function Layout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <PublicGate>
      <div className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col px-4 md:px-8">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b py-4">
          <Link href="/jadwal">
            <Brand variant="full" className="w-28" />
          </Link>
          <div className="flex items-center gap-1">
            <PublicNav />
            <ThemeSwitcher />
          </div>
        </header>
        <DemoNotice />
        <main className="flex-1 pb-8">{children}</main>
        <footer className="text-muted-foreground border-t py-4 pb-24 text-sm">
          <Link href="/masuk" className="inline-flex min-h-11 items-center underline underline-offset-4">
            Masuk untuk pengelola
          </Link>
        </footer>
      </div>
    </PublicGate>
  );
}
