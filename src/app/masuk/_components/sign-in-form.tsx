"use client";

import { useActionState } from "react";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { setSignedIn } from "@/lib/spa/data";
import { DEMO_LOGIN } from "@/lib/spa/sample-data";

export function SignInForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState(
    async (_previous: { error?: string; email?: string }, form: FormData) => {
      const email = String(form.get("email")).trim();
      if (email !== DEMO_LOGIN.email || form.get("password") !== DEMO_LOGIN.password) {
        return { email, error: "Email atau kata sandi salah." };
      }
      try {
        setSignedIn(true);
      } catch {
        return { email, error: "Browser ini tidak mengizinkan penyimpanan, jadi demo tidak bisa dibuka." };
      }
      router.replace("/dashboard/beranda");
      return {};
    },
    {},
  );

  return (
    <form action={action} className="flex flex-col gap-5">
      <Field>
        <FieldLabel htmlFor="email">Email</FieldLabel>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state.email ?? DEMO_LOGIN.email}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="password">Kata sandi</FieldLabel>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          defaultValue={DEMO_LOGIN.password}
        />
      </Field>
      <p role="alert" className="text-destructive font-medium empty:hidden">
        {state.error}
      </p>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Memeriksa..." : "Masuk"}
      </Button>
    </form>
  );
}
