import { NextResponse, type NextRequest } from "next/server";

import { getSafePath, getSupabase, isLoginReady, siteUrl } from "@/lib/supabase";

// Links in our emails, and Google, send people here with a one-time code.
// We swap the code for a login and take them to the page they wanted.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  let next = "/auth/link-problem";
  if (code && isLoginReady) {
    const supabase = await getSupabase();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) next = getSafePath(request.nextUrl.searchParams.get("next"));
  }
  return NextResponse.redirect(new URL(next, siteUrl));
}
