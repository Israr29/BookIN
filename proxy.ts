import { NextResponse, type NextRequest } from "next/server";

import { createSupabase, isHttps, isLoginReady, siteUrl } from "@/lib/supabase";

// Runs before every page. A login is only valid for an hour at a time, so this
// renews it while someone keeps using the site.
export async function proxy(request: NextRequest) {
  // Hosting companies say here how the visitor connected.
  if (isHttps && request.headers.get("x-forwarded-proto") === "http") {
    return NextResponse.redirect(new URL(request.nextUrl.pathname + request.nextUrl.search, siteUrl), 308);
  }

  let response = NextResponse.next({ request });
  const hasLogin = request.cookies.getAll().some(({ name }) => name.startsWith("sb-"));
  if (!isLoginReady || !hasLogin) return response;

  const supabase = createSupabase({
    getAll: () => request.cookies.getAll(),
    setAll(changes, headers) {
      for (const { name, value } of changes) request.cookies.set(name, value);
      response = NextResponse.next({ request });
      for (const { name, value, options } of changes) response.cookies.set(name, value, options);
      for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
    },
  });
  // Only asks Supabase for something when the hour is over. It doesn't check who this is: the
  // pages do that themselves (lib/session.ts).
  await supabase.auth.getSession();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icons/|welcome/|intro/|lost/|favicon.ico).*)"],
};
