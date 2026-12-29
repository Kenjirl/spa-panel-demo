import Link from "next/link";
import { redirect } from "next/navigation";

import type { Metadata } from "next";

import { Brand } from "@/components/brand";
import { INSTALLABLE } from "@/config/app-config";
import { staffClient } from "@/lib/spa/data";

import { SignInForm } from "./_components/sign-in-form";

export const metadata: Metadata = { title: "Masuk", ...INSTALLABLE };

export default async function Page() {
  if (await staffClient().catch(() => null)) redirect("/dashboard/beranda");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 px-4 py-10">
      <Brand variant="full" className="self-center text-3xl" />
      <div>
        <h1 className="font-heading text-3xl">Masuk</h1>
        <p className="text-muted-foreground mt-1">Khusus untuk pengelola spa.</p>
      </div>
      <SignInForm />
      <Link href="/jadwal" className="flex min-h-11 items-center self-start underline underline-offset-4">
        Lihat jadwal dan perawatan
      </Link>
    </main>
  );
}
