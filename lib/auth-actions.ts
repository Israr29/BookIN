"use server";

import type { AuthError } from "@supabase/supabase-js";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { hasOwnGoogleLogin, startGoogleLogin } from "@/lib/google-login";
import { reportProblem } from "@/lib/problems";
import { forgetTries, getIp, isAllowed, type Limit } from "@/lib/rate-limit";
import { getSafePath, getSupabase, isLoginReady, siteUrl } from "@/lib/supabase";
import type { FormResult } from "@/types";

// These functions run on the server. The browser only sends the form, and
// Supabase stores passwords scrambled, so nobody can read them, not even us.

const minPassword = 8;
const maxPassword = 72; // Supabase doesn't accept longer ones
const passwordRule = `Use a password with ${minPassword} to ${maxPassword} characters.`;
const hasAccount: FormResult = {
  ok: false,
  error: "You already have an account with this email. Please log in.",
  hasAccount: true,
};
const notReady: FormResult = { ok: false, error: "Login isn't connected yet. See README.md." };

function fail(error: string): FormResult {
  return { ok: false, error };
}

function getText(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

// Passwords keep their spaces, so they don't go through getText.
function getPassword(form: FormData) {
  return String(form.get("password") ?? "");
}

// Supabase counts bytes, and some letters, such as Urdu ones, take more than one.
function isGoodLength(password: string) {
  return password.length >= minPassword && Buffer.byteLength(password) <= maxPassword;
}

const tooMany = fail("Too many tries. Please wait 15 minutes, then try again.");

function getEmail(form: FormData) {
  return getText(form, "email").toLowerCase().slice(0, 254);
}

// Slows down people who guess passwords. The small limit is for one email from
// one place, so a stranger can't easily lock the real owner out.
async function getLoginLimits(email: string): Promise<[Limit, Limit, Limit]> {
  const ip = await getIp();
  return [
    { name: "login", who: `${email} ${ip}`, max: 5, minutes: 15 },
    { name: "login-email", who: email, max: 20, minutes: 15 },
    { name: "login-ip", who: ip, max: 40, minutes: 15 },
  ];
}

// For sign up and "forgot password", which both send an email.
async function maySendEmail(email: string) {
  return isAllowed(
    { name: "email", who: email, max: 4, minutes: 60 },
    { name: "email-ip", who: await getIp(), max: 15, minutes: 60 },
  );
}

function explain(error: AuthError): FormResult {
  switch (error.code) {
    case "invalid_credentials":
      // Never say which one is wrong, so guessing a password stays hard.
      return fail("The email or password isn't right.");
    case "email_not_confirmed":
      return fail("Please confirm your email first. Open the link we sent you.");
    case "email_address_invalid":
    case "validation_failed":
      return fail("Please check your email address.");
    case "email_address_not_authorized":
      return fail("We can't send email to this address yet.");
    case "weak_password":
      return fail("Please choose a stronger password.");
    case "same_password":
      return fail("Please choose a password you haven't used before.");
    case "over_email_send_rate_limit":
      return fail("We've sent too many emails. Please try again in an hour.");
    case "over_request_rate_limit":
      return fail("Too many tries. Please wait a few minutes.");
    default:
      reportProblem("Login or sign up failed", { code: error.code ?? error.status });
      return fail("Something went wrong. Please try again.");
  }
}

function getLinkUrl(next: string) {
  return `${siteUrl}/auth/callback?next=${encodeURIComponent(getSafePath(next))}`;
}

export async function logIn(form: FormData): Promise<FormResult> {
  if (!isLoginReady) return notReady;
  const email = getEmail(form);
  const limits = await getLoginLimits(email);
  if (!(await isAllowed(...limits))) return tooMany;
  const supabase = await getSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password: getPassword(form) });
  if (error) return explain(error);
  await forgetTries(limits[0]);
  refresh();
  return { ok: true };
}

export async function signUp(form: FormData): Promise<FormResult> {
  if (!isLoginReady) return notReady;
  const name = getText(form, "name");
  const password = getPassword(form);
  if (!name || name.length > 60) return fail("Please enter your name.");
  if (!isGoodLength(password)) return fail(passwordRule);
  const email = getEmail(form);
  if (!(await maySendEmail(email))) return tooMany;

  const supabase = await getSupabase();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name }, emailRedirectTo: getLinkUrl(getText(form, "next")) },
  });
  if (error?.code === "user_already_exists") return hasAccount;
  if (error) return explain(error);
  // For an email that already has an account, Supabase sends no email and
  // returns a user without "identities" (ways to log in). A new user has one.
  return data.user?.identities?.length ? { ok: true } : hasAccount;
}

export async function logInWithGoogle(form: FormData) {
  if (hasOwnGoogleLogin) redirect(await startGoogleLogin(getText(form, "next")));
  const supabase = await getSupabase();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: getLinkUrl(getText(form, "next")) },
  });
  redirect(error ? "/auth/link-problem" : data.url);
}

export async function sendPasswordLink(form: FormData): Promise<FormResult> {
  if (!isLoginReady) return notReady;
  const email = getEmail(form);
  if (!(await maySendEmail(email))) return tooMany;
  const supabase = await getSupabase();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: getLinkUrl("/reset-password"),
  });
  return error ? explain(error) : { ok: true };
}

// Only works right after opening the link from the password email.
export async function setNewPassword(form: FormData): Promise<FormResult> {
  const password = getPassword(form);
  if (!isGoodLength(password)) return fail(passwordRule);
  const supabase = await getSupabase();
  const { data } = await supabase.auth.getClaims();
  if (!cameFromPasswordLink(data?.claims.amr)) {
    return fail("This link is no longer valid. Please ask for a new one.");
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return explain(error);
  // Whoever knew the old password is logged out on every device.
  await supabase.auth.signOut({ scope: "others" });
  redirect("/profile");
}

// The login cookie lists how someone logged in, and when (in seconds).
function cameFromPasswordLink(methods: unknown) {
  const oldest = Date.now() / 1000 - 30 * 60;
  return (
    Array.isArray(methods) &&
    methods.some((item) => item?.method === "recovery" && Number(item.timestamp) > oldest)
  );
}

export async function changeName(form: FormData): Promise<FormResult> {
  const name = getText(form, "name");
  if (!name || name.length > 60) return fail("Please enter your name.");
  const supabase = await getSupabase();
  const { error } = await supabase.auth.updateUser({ data: { name } });
  if (error) return explain(error);
  refresh();
  return { ok: true };
}

export async function logOut() {
  const supabase = await getSupabase();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}

// For a lost phone or a shared computer.
export async function logOutEverywhere() {
  const supabase = await getSupabase();
  await supabase.auth.signOut({ scope: "global" });
  redirect("/");
}
