"use server";

import { redirect } from "next/navigation";

import { sessionClient } from "@/lib/supabase/server";

export interface SignInState {
  error?: string;
  email?: string;
}

export async function signIn(_previous: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const supabase = await sessionClient();

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error && error.status === 429) return { email, error: "Terlalu banyak percobaan. Tunggu beberapa menit." };
  if (error && error.code !== "invalid_credentials" && error.code !== "validation_failed") {
    return { email, error: "Belum bisa masuk karena ada gangguan. Coba lagi sebentar lagi." };
  }

  const staff = data.user
    ? await supabase.from("staff").select("user_id").eq("user_id", data.user.id).maybeSingle()
    : null;
  if (!staff?.data) {
    if (data.user) await supabase.auth.signOut({ scope: "local" });
    // The same answer for a wrong password and an account that is not staff, so nobody can find out which emails exist.
    return { email, error: "Email atau kata sandi salah." };
  }
  redirect("/dashboard/beranda");
}

export async function signOut() {
  const supabase = await sessionClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/masuk");
}
