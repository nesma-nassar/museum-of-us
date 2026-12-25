/* ============================================================
   The public Supabase settings for the museum.
   ------------------------------------------------------------
   THIS FILE IS COMMITTED AND SHIPPED TO THE BROWSER ON PURPOSE.

   The publishable (anon) key is public by design. It only names the
   project; it grants nothing on its own. Every table and every file in
   the project is protected by row level security, and the migration in
   supabase/migrations/0001_init.sql is where that protection lives. A
   visitor who reads this key out of the page can do exactly what the
   policies allow an anonymous visitor to do, which is: ask to join, and
   read four numbers for the landing page.

   NEVER put these here:
     - the service_role key, which ignores every RLS policy
     - a new-style secret key (it starts with sb_secret_)
     - the database password, or a connection string

   supabase-config.js refuses to start if it sees anything that looks
   like a secret, so a mistake fails loudly instead of leaking quietly.
   ============================================================ */

export const SUPABASE_PUBLIC = {
  /* Example shape: "https://abcdefghijklmnop.supabase.co" */
  url: "",
  /* The publishable key (older projects call it the anon key). */
  anonKey: ""
};
