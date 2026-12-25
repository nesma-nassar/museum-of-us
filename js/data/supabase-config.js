/* ============================================================
   Supabase configuration, phase 1
   ------------------------------------------------------------
   Reads the public settings from js/data/supabase-public.js, which is
   committed because GitHub Pages has no build step: the browser needs
   the publishable key at runtime, and the key is safe to publish.

   The security boundary is not this key. It is row level security in
   the database. This module only makes sure we never ship the key that
   would break that boundary.

   A local override is still possible for testing:
     window.MUSEUM_SUPABASE = { url: "...", anonKey: "..." };
   ============================================================ */

import { SUPABASE_PUBLIC } from "./supabase-public.js";

const override = (typeof window !== "undefined" && window.MUSEUM_SUPABASE) || null;

const url = String((override && override.url) || SUPABASE_PUBLIC.url || "").trim().replace(/\/+$/, "");
const anonKey = String((override && override.anonKey) || SUPABASE_PUBLIC.anonKey || "").trim();

const urlLooksReal = /^https:\/\/[a-z0-9-]{6,}\.supabase\.(co|in)$/i.test(url);
const keyLooksReal = anonKey.length >= 30 && !/^</.test(anonKey);

/* Anything that is not the publishable key must never reach the browser. */
function keyProblem(key) {
  if (!key) return null;
  if (/^sb_secret_/i.test(key)) return "This is a Supabase secret key (sb_secret_...). Only the publishable key may ship.";
  if (/^sbp_/i.test(key)) return "This looks like a management token. It must never ship to the browser.";
  const parts = key.split(".");
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
      if (payload && payload.role === "service_role") {
        return "This is a service_role key. It ignores every RLS policy and must never appear in frontend code.";
      }
    } catch (err) {
      /* not a JWT we can read; the shape check below still applies */
    }
  }
  if (/service_role/i.test(key)) return "The string service_role must never appear in a shipped key.";
  if (/postgres(ql)?:\/\//i.test(key)) return "That is a database connection string, not a publishable key.";
  return null;
}

const problem = keyProblem(anonKey);
if (problem) {
  // Loud on purpose: a wrong key must stop the app, not leak.
  throw new Error(`Refusing to start: ${problem}`);
}

export const SUPABASE = {
  url,
  anonKey,
  isConfigured: Boolean(urlLooksReal && keyLooksReal),
  /* Phase 1 is read only on purpose. The live site keeps using the local
     store until the database has been reviewed and the demo content
     imported. */
  readOnly: true
};

export { keyProblem };

export function requireConfig() {
  if (!SUPABASE.isConfigured) {
    const error = new Error("supabase_not_configured");
    error.detail = "Fill js/data/supabase-public.js with the project URL and the publishable key.";
    throw error;
  }
  return SUPABASE;
}
