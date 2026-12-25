/* ============================================================
   Supabase client, phase 1
   ------------------------------------------------------------
   The library is loaded from a CDN only when something actually asks
   for it, so the current static site never pays for it and never fails
   because of it. Nothing here is imported by app.js yet.
   ============================================================ */

import { SUPABASE, requireConfig } from "./supabase-config.js";

const LIB_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

let clientPromise = null;

export function getSupabase() {
  const config = requireConfig();
  if (!clientPromise) {
    clientPromise = import(LIB_URL).then(({ createClient }) =>
      createClient(config.url, config.anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: "pkce"
        },
        global: { headers: { "x-application-name": "museum-of-us" } }
      })
    );
  }
  return clientPromise;
}

export const isConfigured = () => SUPABASE.isConfigured;

export async function currentSession() {
  const supabase = await getSupabase();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session || null;
}

/* Sign in with a magic link. The redirect has to come back to the Pages URL. */
export async function signInWithEmail(email, redirectTo) {
  const supabase = await getSupabase();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: redirectTo || window.location.origin + window.location.pathname }
  });
  if (error) throw error;
  return true;
}

/* Google sign in, enabled in the Supabase dashboard with her own client. */
export async function signInWithGoogle(redirectTo) {
  const supabase = await getSupabase();
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: redirectTo || window.location.origin + window.location.pathname }
  });
  if (error) throw error;
  return true;
}

export async function signOut() {
  const supabase = await getSupabase();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  return true;
}

export async function myProfile() {
  const supabase = await getSupabase();
  const session = await currentSession();
  if (!session) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, avatar_path, bio, role, status, secret_room_access, joined_at")
    .eq("id", session.user.id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
