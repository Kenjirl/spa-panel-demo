import { type NextRequest, NextResponse } from "next/server";

import { createServerClient } from "@supabase/ssr";

import { COOKIE_OPTIONS, supabaseEnv } from "@/lib/supabase/config";

/**
 * Renews the session and sends visitors to the login page.
 * This is only the first check: lib/spa/data.ts checks again, and so does the database.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();
  const supabase = createServerClient(url, key, {
    cookieOptions: COOKIE_OPTIONS,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items, headers) => {
        for (const { name, value } of items) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of items) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  if (!data && request.nextUrl.pathname.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/masuk", request.url));
  }
  return response;
}

export const config = { matcher: ["/dashboard/:path*", "/masuk"] };
