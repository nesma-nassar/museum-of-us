# Phase 1: the foundation, nothing switched on

What this phase delivers, what it deliberately does not do, and what is needed before phase 2.

## The restore point

Before anything else, version 1 was frozen on GitHub:

- Release and tag `v1.0-live`: https://github.com/nesma-nassar/museum-of-us/releases/tag/v1.0-live
  It points at the commit that is deployed right now.

To go back at any moment: open that release, browse the repository at that point, and copy its `index.html`, `css/` and `js/` back over `main`. Nothing in phase 1 changes `index.html`, `css/`, `js/app.js` or any existing view, so the live site keeps working exactly as it does now.

## The migration

`supabase/migrations/0001_init.sql`, 796 lines, independently reviewed and corrected, with three decisions applied on top of the review:

1. Hidden exhibits are admin-only for phase 1. The discovery-driven unlock is removed rather than left as dead code, so the Secret Room opens only by an admin grant or by a milestone the owner records.
2. A sealed capsule keeps its private words in `capsule_bodies`. See the writing rule below.
3. A capsule with no unlock date counts as sealed, not open.

It creates twelve tables, turns row level security on for all twelve, and defines thirty-eight policies. It inserts the eleven room rows and creates one private storage bucket. It deletes nothing, and re-running it only replaces its own policies, triggers and functions.

Tables: `profiles`, `membership_requests`, `rooms`, `exhibits`, `capsule_bodies`, `reactions`, `comments`, `guestbook`, `timeline_events`, `constellation_edges`, `secret_unlocks`, `reports`.

## The frontend files

- `js/data/supabase-public.js`: the project URL and the publishable key, **committed on purpose**. GitHub Pages has no build step, so the browser needs them at runtime. The publishable key is public by design: it names the project and grants nothing, because every rule is enforced by RLS in the database.
- `js/data/supabase-config.js`: validates those settings and refuses to start if the value looks like a secret (`sb_secret_`, a service_role JWT, a management token, a database connection string).
- `js/data/supabase-client.js`: loads `supabase-js` from a CDN only when something asks for it, with magic-link and Google sign-in helpers.
- `js/data/store-supabase.js`: a read-only adapter with the same method names as `js/data/store.js`. Every write method throws `read_only_phase_1` on purpose. Demo rows come back with the attribution "The Museum, demo exhibit" and a `demo` flag, so a sample can never look like a member's piece.

None of these is imported by `app.js`, and `index.html` has no script tag for them. They sit on the server, unused, until phase 3.

## What phase 1 did not do

- No secret is stored, invented or committed. The only key in the repository is the publishable key, which is meant to be read by anyone.
- Nothing was run against Supabase, because the project does not exist yet.
- The 35 demo exhibits were not imported. They will be inserted with `is_demo = true` and a stable `demo_key`, so `delete from public.exhibits where is_demo` removes them later without touching a real contribution.
- The views were not adapted. That is phase 3, and it is more work than this file used to claim.

## Running the migration

1. Supabase dashboard, SQL editor, new query, paste the whole file, run it once.
2. Authentication, URL configuration: add `https://nesma-nassar.github.io/museum-of-us/` as the site URL and as a redirect URL. Hash routes are fine.
3. Authentication, Providers: leave email on, and enable Google with her own OAuth client when she is ready.
4. After her first sign-up, promote her account once, by hand:

```sql
update public.profiles
set role = 'super_admin', status = 'approved'
where id = (select id from auth.users where email = '<her admin email>');
```

This line works now. The profile guard used to revert it, because it ran in the SQL editor where there is no signed-in user. The guard now returns early when `auth.uid()` is null, which is exactly the SQL editor, psql and the service role, so a direct promotion is not fought by the trigger. I checked this by reading the function in the committed file: the `if auth.uid() is null then return new; end if;` is the first statement after `begin`, before any field is forced back. There is no Postgres here to run it against, so it is a code-path check, not a live test.

5. Email: the built-in sender allows only a few messages an hour. Before inviting friends, connect a custom SMTP provider in Authentication, SMTP settings. Nothing in the schema or the client changes for that.

## Anti-spam on membership requests

- Honeypot: the form carries a hidden field named `website`, constrained to be empty. A bot that fills it fails the insert.
- One pending request per email: a partial unique index, so reloading the form cannot duplicate a request. A rejected request frees the address.
- Flood guard: three requests per email address per hour, enforced in the database, not in the browser. It runs `security definer`, because otherwise RLS hides the other rows from the counter and the limit never fires.
- Manual approval stays mandatory. A request is only a request; every new auth user is created `pending`.
- "Who invited you?" is optional free text, never matched exactly, because people write names differently.

One honest gap: this version limits per email address, not per network source. An earlier draft of mine also counted a hash of the forwarded address. That layer is not in the reviewed file. If she wants it, it is a small addition later, not a rewrite.

## What the public landing page may show

`museum_stats()` returns three numbers and nothing else: published exhibits, approved members, active rooms. It excludes hidden pieces, the Secret Room, and every demo exhibit. No names, no titles, no media, no personal data. It is the only function an anonymous visitor may execute; everything else is granted to signed-in members only, and the default public execute right is revoked from every helper and trigger function.

## How to write a time capsule

A sealed capsule stores its private words in `capsule_bodies`, which the database withholds until the date. The title and description are visible from the day it is written, so they may only say what the piece is: "A letter to whoever is here in 2030, sealed on a Tuesday." They must never contain the message itself. If it is something you would not want read early, it belongs in the body, not the description.

## The Secret Room in phase 1

Hidden exhibits are admin-only and members can never see one, so nothing in the product can reveal the room by accident. It opens two ways, both enforced in RLS: she grants it to a member (a flag on the profile, or a row in `secret_unlocks` with source `manual`), or she defines a milestone and records it with source `milestone`. Revoking a grant closes the room again immediately.

One consequence: `js/views/discover.js` weights hidden pieces more heavily in "Surprise me". That is correct while the site runs on local data, where hidden pieces are visible. Once the views read from the database, members cannot see hidden pieces at all, so the picker must stop weighting them. The adapter already excludes hidden rows, so the pool will not contain one; the weighting line becomes dead and gets removed in phase 3.

## What phase 3 actually has to change

An earlier draft of this file said switching eight import lines was enough. That was wrong, and this is the correction:

1. **Everything becomes asynchronous.** The local store answers from memory; Supabase answers over the network. Every view currently reads `store.exhibits` or `store.stats()` synchronously. Phase 3 makes those reads `await` and adds loading, empty and error states to each view.
2. **The stats shape differs.** The local `stats()` returns six figures; the database returns three. The home and rooms pages print six. Either the adapter derives the rest with count queries, or the design drops them. That is a phase 4 design decision, not something to paper over.
3. **Media stops being a blob.** Locally a file is a Blob in IndexedDB. Against Supabase it is uploaded to the private bucket at `<member uuid>/<file>`, the path is stored on the exhibit, and the view asks for a short-lived signed URL.
4. **Identity changes.** `js/identity.js` invents a name on the device. Phase 2 replaces it with a real session and a profile row, and every view that reads the visitor's name reads the profile instead.
5. **Room list.** The database holds eleven rooms (the eight originals plus Our Little Things, Letters and the Secret Room). The views currently import the eight from `js/data/rooms.js`. Phase 3 reads rooms from the database and the static list becomes seed data only.
6. **Hidden exhibits** stop being reachable by members, as described above.

None of this changes the phases. It changes how much work phase 3 is, and it is better said now than discovered later.

## Decisions recorded from her review

- Keep all eight original rooms, with their identity and content, and add the new rooms beside them. Nothing is merged or dropped.
- Sign-in: magic link and Google. Custom SMTP before many members join.
- Demo exhibits stay for now, clearly labelled, removable later without touching real data.
- Secret Room: hybrid, but admin grant and milestones only in phase 1. All of it enforced in the database.
- Her account is the single super admin. Nobody reads private content before approval.
- Membership requests: honeypot, rate limits, optional inviter name, no duplicate pending request per email.
- Public landing page: three aggregated numbers, demo content excluded.
- Each phase is tested before the next, and nothing breaking goes live without her approval.

## Notes for the reviewer

- Nothing here deletes data. The only `delete` in the file is a commented example for removing demo content later.
- A table with RLS on and no matching policy returns nothing, which is the safe direction to fail.
- The surprising statements are `revoke all on function ... from public, anon`, because Postgres gives new functions to PUBLIC by default and these helpers must not be callable anonymously.
- Two items from the earlier review list are added on top of the reviewed file, because the reviewed version did not carry them: a unique index so one person cannot file the same report twice, and a delete policy so an admin can clear a resolved report.
- Known limits: `reports.target_id` is a plain uuid with no foreign key, because a report can point at four different tables. The flood guard counts per email only. `discoveries` was removed with the discovery path, so it has to come back as a new table if that feature returns in phase 5.
