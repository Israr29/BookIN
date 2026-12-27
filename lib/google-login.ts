import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { cookies } from "next/headers";

import { reportProblem } from "@/lib/problems";
import { getSafePath, isHttps, siteUrl } from "@/lib/supabase";

// Logging in with Google from our own address. Google shows the address it sends people back to,
// so guests see BookIN's and not Supabase's. Google gives us a signed note about who they are,
// Supabase checks that note and starts the login.
// Without these two keys, the login goes through Supabase's address (lib/auth-actions.ts).

const id = process.env.GOOGLE_CLIENT_ID ?? "";
const secret = process.env.GOOGLE_CLIENT_SECRET ?? "";
export const hasOwnGoogleLogin = Boolean(id && secret);

const path = "/auth/google"; // app/auth/google/route.ts
const returnUrl = `${siteUrl}${path}`;

// Remembers this login while the visitor is at Google. The random codes prove that the answer
// belongs to this browser and to this try, so nobody can slip in another one.
const cookieName = "bookin-google";
const maxAge = 10 * 60; // seconds
type Try = { state: string; nonce: string; verifier: string; next: string };

const makeCode = () => randomBytes(32).toString("base64url");
const hash = (text: string) => createHash("sha256").update(text);

// Returns the address of Google's page.
export async function startGoogleLogin(next: string) {
  const login: Try = { state: makeCode(), nonce: makeCode(), verifier: makeCode(), next: getSafePath(next) };
  (await cookies()).set(cookieName, JSON.stringify(login), {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    path,
    maxAge,
  });
  const query = new URLSearchParams({
    client_id: id,
    redirect_uri: returnUrl,
    response_type: "code",
    scope: "openid email profile",
    state: login.state,
    nonce: hash(login.nonce).digest("hex"),
    code_challenge: hash(login.verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${query}`;
}

// The try that this answer belongs to, or null. Each one works once.
export async function takeGoogleLogin(state: string | null) {
  const store = await cookies();
  const text = store.get(cookieName)?.value;
  store.set(cookieName, "", { path, maxAge: 0 });
  try {
    const login = JSON.parse(text ?? "") as Try;
    return state && login.state === state ? login : null;
  } catch {
    return null;
  }
}

// Swaps Google's one-time code for the signed note.
export async function getGoogleNote(code: string, verifier: string) {
  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: id,
        client_secret: secret,
        code,
        code_verifier: verifier,
        grant_type: "authorization_code",
        redirect_uri: returnUrl,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    const answer = await response.json();
    if (typeof answer.id_token === "string") return answer.id_token;
    reportProblem("Google login failed", { code: answer.error });
  } catch (error) {
    reportProblem("Google didn't answer", error);
  }
  return null;
}
