import "server-only";

import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { cache } from "react";

import { getSupabase, isLoginReady } from "@/lib/supabase";

// Asks Supabase who is logged in. A login cookie stays readable for up to an
// hour after someone logs out, so we don't trust the cookie alone: Supabase
// also checks that the login still exists. cache() asks once per page.
const askSupabase = cache(async () => {
  if (!isLoginReady) return { session: null, isAway: false };
  const supabase = await getSupabase();
  const { data, error } = await supabase.auth.getUser();
  return {
    session: data.user ? { supabase, user: data.user } : null,
    // Supabase didn't answer, so we don't know if this person is logged in.
    isAway: isAuthRetryableFetchError(error) || (error?.status ?? 0) >= 500,
  };
});

export const getSession = async () => (await askSupabase()).session;
export const isLoginAway = async () => (await askSupabase()).isAway;
