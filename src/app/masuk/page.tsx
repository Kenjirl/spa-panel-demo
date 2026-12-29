import Link from "next/link";

import type { Metadata } from "next";

import { Brand } from "@/components/brand";
import { DemoNotice } from "@/components/demo-notice";
import { INSTALLABLE } from "@/config/app-config";

import { SignInForm } from "./_components/sign-in-form";

export const metadata: Metadata = { title: "Masuk", ...INSTALLABLE };

export default function Page() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 px-4 py-10">
      <Brand variant="full" className="self-center text-3xl" />
      <div>
        <h1 className="font-heading text-3xl">Masuk</h1>
        <p className="text-muted-foreground mt-1">Email dan kata sandi demo sudah diisi.</p>
      </div>
      <SignInForm />
      <DemoNotice />
      <Link href="/jadwal" className="flex min-h-11 items-center self-start underline underline-offset-4">
        Lihat jadwal dan perawatan
      </Link>
    </main>
  );
}
