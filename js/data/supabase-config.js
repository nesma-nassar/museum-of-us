/* ============================================================
   Supabase configuration, phase 1
   ------------------------------------------------------------
   No credentials live in this repository. The site reads them from a
   global that a small, uncommitted config file sets before the app boots:

     <script src="./config/supabase.js"></script>   (not in git)
     window.MUSEUM_SUPABASE = {
       url: "https://<project-ref>.supabase.co",
       anonKey: "<publishable or anon key>"
     };

   The publishable/anon key is meant to be public: it identifies the
   project, it does not grant anything. Every permission is enforced by
   row level security in the database. The service_role key must never
   appear in frontend code and this module has no field for it.
   ============================================================ */

const raw = (typeof window !== "undefined" && window.MUSEUM_SUPABASE) || null;

const url = raw && typeof raw.url === "string" ? raw.url.trim().replace(/\/+$/, "") : "";
const anonKey = raw && typeof raw.anonKey === "string" ? raw.anonKey.trim() : "";

const urlLooksReal = /^https:\/\/[a-z0-9-]{6,}\.supabase\.(co|in)$/i.test(url);
const keyLooksReal = anonKey.length >= 30 && !/^</.test(anonKey);

export const SUPABASE = {
  url,
  anonKey,
  isConfigured: Boolean(urlLooksReal && keyLooksReal),
  /* Phase 1 is read-only on purpose: the live site keeps using the local
     store until the database is reviewed and the data has been imported. */
  readOnly: true
};

export function requireConfig() {
  if (!SUPABASE.isConfigured) {
    const error = new Error("supabase_not_configured");
    error.detail = "Set window.MUSEUM_SUPABASE with the project URL and the publishable key before using the Supabase adapter.";
    throw error;
  }
  return SUPABASE;
}
