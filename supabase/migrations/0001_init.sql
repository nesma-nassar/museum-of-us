-- ============================================================================
-- The Museum of Us, version 2, phase 1
-- Schema, row level security, storage policies, room seed.
--
-- Reviewed 25 Dec 2026. Fixes applied: public stats exclude demo, hidden and
-- secret-room content; one pending membership request per email plus a server
-- side flood guard and a honeypot column; the Secret Room is hidden from the
-- rooms list; media_path now matches the storage folder; update policy cannot
-- move content into the Secret Room or retarget a letter; comments and
-- reactions follow the exhibit's visibility; storage reads are limited to your
-- own files or files of an exhibit you may read; only a super admin may change
-- a super admin row; admins can no longer insert or delete profiles; signup
-- survives a long name; missing indexes added; the field guards no longer
-- fight a direct SQL editor session, so the one-time super admin promotion
-- actually sticks.
--
-- Decisions taken after the review, applied in this file:
--   1. Hidden exhibits are admin-only for phase 1. The discovery-driven unlock
--      is removed rather than left as dead code, so the Secret Room opens only
--      by an admin grant or by a milestone the owner records.
--   2. A sealed capsule keeps its private words in capsule_bodies. Its title
--      and description may only say what the piece is, never the message. The
--      writing rule is in docs/PHASE1.md; the database enforces the body.
--   3. A capsule with no unlock date counts as sealed, not open.
--
-- Run this once in the Supabase SQL editor (or `supabase db push`).
-- It is written to be safe to run on a fresh project. It does not touch any
-- data that a previous version of the site wrote, because version 1 stored
-- everything in the visitor's own browser.
--
-- Nothing here trusts the client. Every read and write is gated by RLS and by
-- the helper functions below, which read the caller's row in public.profiles.
-- ============================================================================

create extension if not exists pgcrypto;
create extension if not exists citext;

-- ---------------------------------------------------------------- enums -----

do $$ begin
  create type public.member_role as enum ('member', 'admin', 'super_admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.member_status as enum ('pending', 'approved', 'suspended', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.exhibit_kind as enum ('photo', 'video', 'audio', 'story', 'object', 'letter', 'capsule', 'collection');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.request_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.secret_source as enum ('milestone', 'manual');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_target as enum ('exhibit', 'comment', 'guestbook', 'profile');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_status as enum ('open', 'reviewing', 'resolved', 'dismissed');
exception when duplicate_object then null; end $$;

-- -------------------------------------------------------------- profiles ----
-- One row per auth user. `status` is the gate: a signed-in account with
-- status 'pending' can read nothing but its own row.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  avatar_path text,
  bio text check (char_length(bio) <= 400),
  role public.member_role not null default 'member',
  status public.member_status not null default 'pending',
  secret_room_access boolean not null default false,
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Members of the museum. status=approved is required to read anything private.';
comment on column public.profiles.secret_room_access is 'Admin-granted access to the Secret Room. Milestone and hidden-exhibit unlocks live in secret_unlocks.';

-- --------------------------------------------------- membership requests ----

create table if not exists public.membership_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  email citext not null,
  invited_by text check (char_length(invited_by) <= 120),
  website text check (website is null or website = ''),
  message text check (char_length(message) <= 600),
  status public.request_status not null default 'pending',
  user_id uuid references public.profiles (id) on delete set null,
  decided_by uuid references public.profiles (id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists membership_requests_status_idx on public.membership_requests (status, created_at desc);
create index if not exists membership_requests_email_idx on public.membership_requests (email, created_at desc);

-- One pending request per email address. A rejected request frees the address
-- to ask again; a pending one cannot be duplicated by reloading the form.
create unique index if not exists membership_requests_one_pending
  on public.membership_requests (email)
  where status = 'pending';

-- Server-side flood guard. Must be security definer: without it the count runs
-- as the anonymous caller, RLS hides every row, and the limit never fires.
create or replace function public.guard_request_flood()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.membership_requests
      where email = new.email and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'too_many_requests' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists membership_requests_flood on public.membership_requests;
create trigger membership_requests_flood before insert on public.membership_requests
  for each row execute function public.guard_request_flood();

-- ------------------------------------------------------------------ rooms ---
-- The eight original rooms keep their slugs and identity, and the new rooms
-- are added beside them. `position` controls the order they are shown in.

create table if not exists public.rooms (
  slug text primary key,
  name text not null,
  line text,
  description text,
  tint text,
  hue text,
  motif text,
  position integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.rooms (slug, name, line, description, tint, hue, motif, position) values
  ('memory-hall', 'Memory Hall', 'The light of an ordinary afternoon, kept.', 'Photographs, fragments, the small things you would not want to forget.', '#e3c2bd', '#a96a63', 'frame', 10),
  ('art-gallery', 'Art Gallery', 'Whatever your hands made when nobody asked.', 'Drawings, digital art, photography, half-finished things.', '#c5d2be', '#6d8767', 'brush', 20),
  ('sound-archive', 'Sound Archive', 'Voices we kept because we could not keep them.', 'Recordings, voice notes, a song, a hum in a kitchen.', '#c2d1de', '#5b7690', 'wave', 30),
  ('dream-room', 'Dream Room', 'Everything you are quietly planning.', 'Dreams, ambitions, the plan you tell people and the one you keep.', '#d3c7e0', '#7b679b', 'moon', 40),
  ('strange-things', 'Strange Things', 'The shelf of things that make no sense, kept anyway.', 'Funny, odd, unexplained, completely yours.', '#eed3b5', '#b0803f', 'spiral', 50),
  ('time-capsule', 'Time Capsule', 'Letters that wait for the right day.', 'Sealed messages to a future date, opened by the museum when the day comes.', '#a9c3bf', '#4c7a73', 'key', 60),
  ('our-stories', 'Our Stories', 'Told the way you tell them, not the way they happened.', 'Personal stories, long ones, the ones you are still deciding the ending of.', '#d8b7a3', '#9c6a52', 'book', 70),
  ('digital-collection', 'Digital Collection', 'Proof that you were here and you made things.', 'Projects, certificates, achievements, screenshots of the moment it finally worked.', '#c9dccf', '#4f7f63', 'grid', 80),
  ('our-little-things', 'Our Little Things', 'Objects, screenshots, quotes, the small things that mean a person.', 'A key that opens nothing. A screenshot of a message you kept. The thing that reminds you of someone.', '#e7d5c3', '#8a6a4f', 'spark', 90),
  ('letters', 'Letters', 'Written to someone here, and kept.', 'Letters to other members. Public to the museum, or private to the person they were written for.', '#dcc9c1', '#8b5f52', 'feather', 100),
  ('secret-room', 'Secret Room', 'Not on the map.', 'Opened by finding what was hidden, or by the keeper of the museum.', '#b8a9b5', '#5c4655', 'lock', 900)
on conflict (slug) do nothing;

-- --------------------------------------------------------------- exhibits ---
-- A contribution. `description` is always visible to members; the text of a
-- sealed capsule lives in capsule_bodies so the database, not the page,
-- decides when it can be read.

create table if not exists public.exhibits (
  id uuid primary key default gen_random_uuid(),
  room_slug text not null references public.rooms (slug) on update cascade,
  author_id uuid references public.profiles (id) on delete set null,
  is_demo boolean not null default false,
  demo_key text,
  title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 4000),
  kind public.exhibit_kind not null default 'story',
  media_path text,
  media_mime text,
  media_bytes bigint check (media_bytes is null or media_bytes > 0),
  poster_path text,
  tags text[] not null default '{}',
  event_date date,
  is_hidden boolean not null default false,
  unlock_at timestamptz,
  letter_to uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exhibits_media_path_check check (
    media_path is null
    or media_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/'
  ),
  constraint exhibits_demo_key_unique unique (demo_key)
);

create index if not exists exhibits_room_idx on public.exhibits (room_slug, created_at desc);
create index if not exists exhibits_author_idx on public.exhibits (author_id, created_at desc);
create index if not exists exhibits_hidden_idx on public.exhibits (is_hidden) where is_hidden;
create index if not exists exhibits_letter_idx on public.exhibits (letter_to) where letter_to is not null;
create index if not exists exhibits_created_idx on public.exhibits (created_at desc);

create table if not exists public.capsule_bodies (
  exhibit_id uuid primary key references public.exhibits (id) on delete cascade,
  body text not null check (char_length(body) <= 8000)
);

-- ------------------------------------------------------------ engagement ----

create table if not exists public.reactions (
  exhibit_id uuid not null references public.exhibits (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('heart', 'star', 'laugh', 'moon', 'spark')),
  created_at timestamptz not null default now(),
  primary key (exhibit_id, user_id, kind)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  exhibit_id uuid not null references public.exhibits (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists comments_exhibit_idx on public.comments (exhibit_id, created_at);

create table if not exists public.guestbook (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 400),
  mark text not null default 'star' check (mark in ('leaf', 'candle', 'shell', 'moon', 'camera', 'star')),
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists guestbook_created_idx on public.guestbook (created_at desc);

create table if not exists public.timeline_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 140),
  description text check (char_length(description) <= 600),
  happened_on date not null,
  exhibit_id uuid references public.exhibits (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists timeline_events_date_idx on public.timeline_events (happened_on desc);

-- Our Universe: each member is a star, shared memories are the lines between.
create table if not exists public.constellation_edges (
  id uuid primary key default gen_random_uuid(),
  member_a uuid not null references public.profiles (id) on delete cascade,
  member_b uuid not null references public.profiles (id) on delete cascade,
  strength integer not null default 1 check (strength between 1 and 100),
  note text check (char_length(note) <= 200),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint constellation_pair_order check (member_a < member_b),
  constraint constellation_pair_unique unique (member_a, member_b)
);

-- ------------------------------------------------------- secret room --------

create table if not exists public.secret_unlocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  source public.secret_source not null,
  source_ref text not null default '',
  granted_by uuid references public.profiles (id) on delete set null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  constraint secret_unlock_unique unique (user_id, source, source_ref)
);

create index if not exists secret_unlocks_user_idx on public.secret_unlocks (user_id) where revoked_at is null;

create index if not exists profiles_status_idx on public.profiles (status, joined_at);
create index if not exists constellation_member_b_idx on public.constellation_edges (member_b);

-- --------------------------------------------------------------- reports ----

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  target_type public.report_target not null,
  target_id uuid not null,
  reporter_id uuid references public.profiles (id) on delete set null,
  reason text not null check (char_length(reason) between 1 and 600),
  status public.report_status not null default 'open',
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists reports_status_idx on public.reports (status, created_at desc);
-- One report per person per thing, so a grudge cannot flood the queue.
create unique index if not exists reports_one_per_reporter
  on public.reports (reporter_id, target_type, target_id);

-- ------------------------------------------------------------- functions ----

create or replace function public.is_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.status = 'approved'
  );
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.status = 'approved' and p.role in ('admin', 'super_admin')
  );
$$;

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.status = 'approved' and p.role = 'super_admin'
  );
$$;

-- The Secret Room gate: an admin grant on the profile, or a milestone row in
-- secret_unlocks. A revoked grant stops counting immediately.
create or replace function public.has_secret_access()
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.status = 'approved' and p.secret_room_access
  ) or exists (
    select 1 from public.secret_unlocks s
    where s.user_id = auth.uid() and s.revoked_at is null
  );
$$;

-- Public landing page needs a few numbers without exposing a single exhibit.
create or replace function public.museum_stats()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'exhibits', (select count(*) from public.exhibits
                  where not is_hidden and not is_demo and room_slug <> 'secret-room'),
    'members',  (select count(*) from public.profiles where status = 'approved'),
    'rooms',    (select count(*) from public.rooms where is_active and slug <> 'secret-room')
  );
$$;

-- Postgres grants EXECUTE on every new function to PUBLIC by default, which
-- would let an anonymous caller invoke these helpers. Close that first, then
-- open only what each role needs. (Trigger functions are revoked at the end,
-- once they exist.)
revoke all on function public.is_member() from public, anon;
revoke all on function public.is_admin() from public, anon;
revoke all on function public.is_super_admin() from public, anon;
revoke all on function public.has_secret_access() from public, anon;
revoke all on function public.museum_stats() from public, anon;

grant execute on function public.museum_stats() to anon, authenticated;
grant execute on function public.is_member() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_super_admin() to authenticated;
grant execute on function public.has_secret_access() to authenticated;

-- -------------------------------------------------------------- triggers ----

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists exhibits_touch on public.exhibits;
create trigger exhibits_touch before update on public.exhibits
  for each row execute function public.touch_updated_at();

-- A new auth user starts as a pending member. Nobody is approved by signing up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, status, role)
  values (
    new.id,
    left(coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      nullif(split_part(new.email, '@', 1), ''),
      'New member'
    ), 60),
    'pending',
    'member'
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- A member may edit their own profile, but never their role, status or
-- secret-room flag. Only an admin can move those, and only a super admin can
-- create another admin.
create or replace function public.guard_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- No JWT means no end-user request: this is the SQL editor, psql or
  -- service_role. Without this line the one-time super admin promotion in the
  -- runbook is silently reverted by the checks below.
  if auth.uid() is null then
    return new;
  end if;

  if public.is_super_admin() then
    return new;
  end if;

  if old.role = 'super_admin' then
    raise exception 'the super admin row can only be changed by a super admin';
  end if;

  if public.is_admin() then
    new.role := old.role;                 -- admins cannot change roles
    return new;                           -- but may grant the Secret Room and set status
  end if;

  new.role := old.role;
  new.status := old.status;
  new.secret_room_access := old.secret_room_access;
  return new;
end $$;

drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_fields();

-- Members cannot mark their own exhibit as demo or hidden, and cannot move a
-- demo piece into their own name.
create or replace function public.guard_exhibit_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- Same rule as guard_profile_fields: a direct SQL session is not a member.
  if auth.uid() is null then
    return new;
  end if;

  if public.is_admin() then
    return new;
  end if;
  new.is_demo := old.is_demo;
  new.is_hidden := old.is_hidden;
  new.author_id := old.author_id;
  return new;
end $$;

drop trigger if exists exhibits_guard on public.exhibits;
create trigger exhibits_guard before update on public.exhibits
  for each row execute function public.guard_exhibit_fields();

-- The Secret Room opens two ways in phase 1, both recorded in secret_unlocks
-- with source 'manual' or 'milestone', or by the flag on the profile. Hidden
-- exhibits are admin-only, so there is no discovery path and no dead code for
-- one.

-- ------------------------------------------------------------ row security --
-- Every table is closed by default and opened only through the helpers above.

alter table public.profiles enable row level security;
alter table public.membership_requests enable row level security;
alter table public.rooms enable row level security;
alter table public.exhibits enable row level security;
alter table public.capsule_bodies enable row level security;
alter table public.reactions enable row level security;
alter table public.comments enable row level security;
alter table public.guestbook enable row level security;
alter table public.timeline_events enable row level security;
alter table public.constellation_edges enable row level security;
alter table public.secret_unlocks enable row level security;
alter table public.reports enable row level security;

-- profiles
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_member());

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists profiles_admin_all on public.profiles;
create policy profiles_admin_all on public.profiles
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- membership_requests: anyone may ask, only an admin may decide.
drop policy if exists requests_insert_anon on public.membership_requests;
create policy requests_insert_anon on public.membership_requests
  for insert to anon, authenticated
  with check (
    status = 'pending'
    and decided_by is null
    and decided_at is null
    and created_at = now()
    and (user_id is null or user_id = auth.uid())
  );

drop policy if exists requests_read on public.membership_requests;
create policy requests_read on public.membership_requests
  for select to authenticated
  using (
    public.is_admin()
    or lower(email::text) = lower(coalesce(auth.jwt() ->> 'email', ''))
    or user_id = auth.uid()
  );

drop policy if exists requests_admin_update on public.membership_requests;
create policy requests_admin_update on public.membership_requests
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- rooms: readable by members, managed by admins.
drop policy if exists rooms_read on public.rooms;
create policy rooms_read on public.rooms
  for select to authenticated
  using (public.is_member() and (slug <> 'secret-room' or public.has_secret_access()));

drop policy if exists rooms_admin_all on public.rooms;
create policy rooms_admin_all on public.rooms
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- exhibits
drop policy if exists exhibits_read on public.exhibits;
create policy exhibits_read on public.exhibits
  for select to authenticated
  using (
    public.is_member()
    and (not is_hidden or author_id = auth.uid() or public.is_admin())
    and (room_slug <> 'secret-room' or public.has_secret_access())
    and (letter_to is null or letter_to = auth.uid() or author_id = auth.uid() or public.is_admin())
  );

drop policy if exists exhibits_insert on public.exhibits;
create policy exhibits_insert on public.exhibits
  for insert to authenticated
  with check (
    public.is_member()
    and author_id = auth.uid()
    and is_demo = false
    and is_hidden = false
    and exists (select 1 from public.rooms r where r.slug = room_slug and r.is_active)
    and (room_slug <> 'secret-room' or public.has_secret_access())
    and (letter_to is null or exists (select 1 from public.profiles p where p.id = letter_to and p.status = 'approved'))
    and (media_path is null or media_path like (auth.uid()::text || '/%'))
    and (poster_path is null or poster_path like (auth.uid()::text || '/%'))
  );

drop policy if exists exhibits_update on public.exhibits;
create policy exhibits_update on public.exhibits
  for update to authenticated
  using ((author_id = auth.uid() and public.is_member()) or public.is_admin())
  with check (
    ((author_id = auth.uid() and public.is_member()) or public.is_admin())
    and (room_slug <> 'secret-room' or public.has_secret_access())
    and (
      letter_to is null
      or letter_to = auth.uid()
      or exists (select 1 from public.profiles p where p.id = letter_to and p.status = 'approved')
    )
    and (media_path is null or media_path like (auth.uid()::text || '/%') or public.is_admin())
    and (poster_path is null or poster_path like (auth.uid()::text || '/%') or public.is_admin())
  );

drop policy if exists exhibits_delete on public.exhibits;
create policy exhibits_delete on public.exhibits
  for delete to authenticated
  using ((author_id = auth.uid() and public.is_member()) or public.is_admin());

-- capsule_bodies: sealed until the day, visible to the author and admins.
drop policy if exists capsule_bodies_read on public.capsule_bodies;
create policy capsule_bodies_read on public.capsule_bodies
  for select to authenticated
  using (
    exists (
      select 1 from public.exhibits e
      where e.id = capsule_bodies.exhibit_id
        and public.is_member()
        and (
          coalesce(e.unlock_at, 'infinity'::timestamptz) <= now()
          or e.author_id = auth.uid()
          or public.is_admin()
        )
    )
  );

drop policy if exists capsule_bodies_write on public.capsule_bodies;
create policy capsule_bodies_write on public.capsule_bodies
  for all to authenticated
  using (
    exists (select 1 from public.exhibits e where e.id = capsule_bodies.exhibit_id and e.author_id = auth.uid())
    or public.is_admin()
  )
  with check (
    exists (select 1 from public.exhibits e where e.id = capsule_bodies.exhibit_id and e.author_id = auth.uid())
    or public.is_admin()
  );

-- reactions
drop policy if exists reactions_read on public.reactions;
create policy reactions_read on public.reactions
  for select to authenticated
  using (
    public.is_member()
    and exists (select 1 from public.exhibits e where e.id = reactions.exhibit_id)
  );

drop policy if exists reactions_write on public.reactions;
create policy reactions_write on public.reactions
  for insert to authenticated
  with check (public.is_member() and user_id = auth.uid());

drop policy if exists reactions_delete on public.reactions;
create policy reactions_delete on public.reactions
  for delete to authenticated
  using (public.is_member() and (user_id = auth.uid() or public.is_admin()));

-- comments
drop policy if exists comments_read on public.comments;
create policy comments_read on public.comments
  for select to authenticated
  using (
    public.is_member()
    and exists (select 1 from public.exhibits e where e.id = comments.exhibit_id)
  );

drop policy if exists comments_insert on public.comments;
create policy comments_insert on public.comments
  for insert to authenticated
  with check (public.is_member() and author_id = auth.uid());

drop policy if exists comments_modify on public.comments;
create policy comments_modify on public.comments
  for update to authenticated
  using ((author_id = auth.uid() and public.is_member()) or public.is_admin())
  with check ((author_id = auth.uid() and public.is_member()) or public.is_admin());

drop policy if exists comments_delete on public.comments;
create policy comments_delete on public.comments
  for delete to authenticated
  using ((author_id = auth.uid() and public.is_member()) or public.is_admin());

-- guestbook
drop policy if exists guestbook_read on public.guestbook;
create policy guestbook_read on public.guestbook
  for select to authenticated
  using (public.is_member() and (is_visible or public.is_admin() or author_id = auth.uid()));

drop policy if exists guestbook_insert on public.guestbook;
create policy guestbook_insert on public.guestbook
  for insert to authenticated
  with check (public.is_member() and author_id = auth.uid() and is_visible = true);

drop policy if exists guestbook_delete on public.guestbook;
create policy guestbook_delete on public.guestbook
  for delete to authenticated
  using ((author_id = auth.uid() and public.is_member()) or public.is_admin());

drop policy if exists guestbook_moderate on public.guestbook;
create policy guestbook_moderate on public.guestbook
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- timeline
drop policy if exists timeline_read on public.timeline_events;
create policy timeline_read on public.timeline_events
  for select to authenticated
  using (public.is_member());

drop policy if exists timeline_admin_write on public.timeline_events;
create policy timeline_admin_write on public.timeline_events
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- constellation
drop policy if exists constellation_read on public.constellation_edges;
create policy constellation_read on public.constellation_edges
  for select to authenticated
  using (public.is_member());

drop policy if exists constellation_admin_write on public.constellation_edges;
create policy constellation_admin_write on public.constellation_edges
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- secret unlocks: readable by their owner and admins, written by the system or
-- an admin, never by the member themselves.
drop policy if exists secret_unlocks_read on public.secret_unlocks;
create policy secret_unlocks_read on public.secret_unlocks
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists secret_unlocks_admin_write on public.secret_unlocks;
create policy secret_unlocks_admin_write on public.secret_unlocks
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- reports
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports
  for insert to authenticated
  with check (public.is_member() and reporter_id = auth.uid() and status = 'open');

drop policy if exists reports_read on public.reports;
create policy reports_read on public.reports
  for select to authenticated
  using (public.is_admin() or reporter_id = auth.uid());

drop policy if exists reports_admin_write on public.reports;
create policy reports_admin_write on public.reports
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists reports_admin_delete on public.reports;
create policy reports_admin_delete on public.reports
  for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------- storage ---
-- One private bucket. A member may write only inside museum/<their uid>/...,
-- and only approved members may read anything at all.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'museum', 'museum', false, 52428800,
  array['image/jpeg','image/png','image/webp','image/avif','image/gif','video/mp4','video/quicktime','video/webm','audio/mpeg','audio/mp4','audio/webm','audio/ogg','audio/wav','audio/x-m4a','application/pdf']
)
on conflict (id) do nothing;

drop policy if exists museum_objects_read on storage.objects;
create policy museum_objects_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'museum'
    and public.is_member()
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1 from public.exhibits e
        where (e.media_path = name or e.poster_path = name)
          and public.is_member()
          and (not e.is_hidden or e.author_id = auth.uid() or public.is_admin())
          and (e.room_slug <> 'secret-room' or public.has_secret_access())
          and (e.letter_to is null or e.letter_to = auth.uid() or e.author_id = auth.uid() or public.is_admin())
          and (
            e.kind <> 'capsule'
            or e.author_id = auth.uid()
            or public.is_admin()
            or coalesce(e.unlock_at, 'infinity'::timestamptz) <= now()
          )
      )
    )
  );

drop policy if exists museum_objects_insert on storage.objects;
create policy museum_objects_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'museum'
    and public.is_member()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists museum_objects_update on storage.objects;
create policy museum_objects_update on storage.objects
  for update to authenticated
  using (bucket_id = 'museum' and public.is_member() and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'museum' and public.is_member() and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists museum_objects_delete on storage.objects;
create policy museum_objects_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'museum'
    and public.is_member()
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin())
  );

-- ------------------------------------------------------- function grants --
-- Trigger functions only ever run as triggers. Nobody needs to call them.
revoke all on function public.touch_updated_at() from public, anon;
revoke all on function public.handle_new_user() from public, anon;
revoke all on function public.guard_profile_fields() from public, anon;
revoke all on function public.guard_exhibit_fields() from public, anon;
revoke all on function public.guard_request_flood() from public, anon;

-- ------------------------------------------------------------ housekeeping --
-- Demo content can be removed in one statement later without touching a single
-- real contribution:
--   delete from public.exhibits where is_demo;
--   delete from public.timeline_events where is_demo;

-- The first super admin is set once, by hand, after she signs up:
--   update public.profiles set role = 'super_admin', status = 'approved'
--   where id = (select id from auth.users where email = '<her admin email>');
