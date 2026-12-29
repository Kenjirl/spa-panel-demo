import "server-only";

import { cookies } from "next/headers";

import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

import { COOKIE_OPTIONS, supabaseEnv } from "./config";

/** Acts as whoever is signed in. The database's own access rules still decide what they may do. */
export async function sessionClient() {
  const cookieStore = await cookies();
  const { url, key } = supabaseEnv();
  return createServerClient(url, key, {
    cookieOptions: COOKIE_OPTIONS,
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (items) => {
        try {
          for (const { name, value, options } of items) cookieStore.set(name, value, options);
        } catch {
          // Pages cannot set cookies. proxy.ts already renewed the session before the page ran.
        }
      },
    },
  });
}

/**
 * Never signed in, for the public pages. Answers are shared for a minute, so many visitors cannot flood the database.
 * The minute is part of the request because Next.js would otherwise show the first visitor an expired answer.
 */
export function visitorClient() {
  const { url, key } = supabaseEnv();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: { "x-minute": String(Math.floor(Date.now() / 60_000)) },
      fetch: (input, init) => fetch(input, { ...init, next: { revalidate: 60 } }),
    },
  });
}
