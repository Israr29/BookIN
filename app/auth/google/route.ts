import { NextResponse, type NextRequest } from "next/server";

import { getGoogleNote, takeGoogleLogin } from "@/lib/google-login";
import { reportProblem } from "@/lib/problems";
import { getSafePath, getSupabase, isLoginReady, siteUrl } from "@/lib/supabase";

// Google sends people back here after they picked an account.
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const login = await takeGoogleLogin(query.get("state"));
  const code = query.get("code");
  let next = "/auth/link-problem";
  if (login && query.get("error") === "access_denied") {
    next = getSafePath(login.next); // they pressed Cancel
  } else if (login && code && isLoginReady) {
    const token = await getGoogleNote(code, login.verifier);
    if (token) {
      const supabase = await getSupabase();
      const { error } = await supabase.auth.signInWithIdToken({ provider: "google", token, nonce: login.nonce });
      if (error) reportProblem("Supabase refused a Google login", { code: error.code ?? error.status });
      else next = getSafePath(login.next);
    }
  }
  return NextResponse.redirect(new URL(next, siteUrl));
}
