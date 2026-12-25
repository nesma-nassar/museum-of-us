# Phase 1: foundation, nothing switched on

This folder records what phase 1 delivered, what it deliberately did not do, and what is needed before phase 2.

## The restore point

Before anything else, the working version 1 was frozen on GitHub:

- Release and tag `v1.0-live`: https://github.com/nesma-nassar/museum-of-us/releases/tag/v1.0-live
  It points at the commit that is deployed right now.

To go back at any moment: open that release, use "Browse the repository at this point in the history", and copy its `index.html`, `css/` and `js/` back over `main`. Nothing in this phase changes `index.html`, `css/`, `js/app.js` or any existing view, so the live site keeps working exactly as it does now.

## What phase 1 added

- `supabase/migrations/0001_init.sql`: the whole database for version 2 in one runnable file.
  - Tables: profiles, membership_requests, rooms, exhibits, capsule_bodies, reactions, comments, guestbook, timeline_events, constellation_edges, discoveries, secret_unlocks, reports.
  - Enums for role, member status, exhibit kind, request status, secret source, report target and status.
  - Helper functions: `is_member()`, `is_admin()`, `is_super_admin()`, `has_secret_access()`, `museum_stats()`.
  - Triggers: profile created as `pending` on signup, profile fields guarded, exhibit fields guarded, sealed capsule bodies, Secret Room unlocked automatically when every hidden exhibit has been found, `updated_at` upkeep.
  - Row level security on all thirteen tables plus storage policies for the private `museum` bucket.
  - Room seed: the eight original rooms with their identity kept, plus Our Little Things, Letters and the Secret Room.
- `js/data/supabase-config.js`: where the project URL and publishable key are read from. No credentials in the repository, and no field for the service_role key.
- `js/data/supabase-client.js`: the client, loaded from a CDN only when something asks for it, with magic link and Google sign-in helpers.
- `js/data/store-supabase.js`: a read-only adapter with the same method names as `js/data/store.js`, so views can be pointed at the database later without being rewritten. Every write method throws `read_only_phase_1`.

## What phase 1 deliberately did not do

- Nothing is imported by `app.js`. The live site is untouched and still reads from the visitor's browser.
- No credentials are stored, invented or committed.
- No data was written to Supabase, because the project does not exist yet.
- The 35 demo exhibits were not imported. They will be inserted with `is_demo = true` and a stable `demo_key` in phase 3, so `delete from exhibits where is_demo` removes them later without touching a real contribution.

## Running the migration

1. Supabase dashboard, SQL editor, new query, paste the contents of `supabase/migrations/0001_init.sql`, run it once.
2. Authentication, Providers: leave email on, and enable Google with her own OAuth client when she is ready.
3. Authentication, URL configuration: add `https://nesma-nassar.github.io/museum-of-us/` as the site URL and as a redirect URL. Hash routes are fine.
4. After she signs up for the first time, promote her account once, by hand:

```sql
update public.profiles
set role = 'super_admin', status = 'approved'
where id = (select id from auth.users where email = '<her admin email>');
```

5. Email: the built-in sender allows only a few messages an hour. Before inviting friends, connect a custom SMTP provider in Authentication, SMTP settings. The schema and the client need no change for that.

## What is needed from her

- The project URL and the publishable (anon) key, placed in a local `config/supabase.js` that is never committed:

```js
window.MUSEUM_SUPABASE = {
  url: "https://<project-ref>.supabase.co",
  anonKey: "<publishable key>"
};
```

That is all. No service_role key, no database password, no verification codes.

## Decisions recorded from her review

- Keep all eight original rooms, with their identity and content, and add the new rooms beside them. Nothing is merged or dropped.
- Sign-in: magic link and Google. Custom SMTP to be configured before many members join.
- Demo exhibits stay for now, clearly labelled, removable later without touching real data.
- Secret Room: hybrid. Hidden-exhibit discovery and milestones unlock it, and an admin can grant or revoke it by hand. All of it enforced by RLS and triggers, not by the front end.
- Her account is the single super admin. Nobody reads private content before approval.
- Each phase is tested before the next, and nothing breaking goes live without her approval.
