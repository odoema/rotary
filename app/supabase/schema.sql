-- =====================================================================
--  ROTARY CLUB MANAGER — Supabase database schema
--  Part of "Everything Rotary" · Authored by Brian Odoch Emmanuel
--
--  HOW TO USE: Supabase dashboard → SQL Editor → New query → paste this
--  whole file → Run. It is safe to run again (it updates in place).
--
--  What it creates
--   • user_roles  – who may see/do what (super admin, district admin,
--                   club admin, club officer, member, pending)
--   • records     – all club & district data (members, meetings, money,
--                   events, projects, documents metadata …) as JSON rows
--                   tagged with club_id and district_id
--   • Row-level security so each person only ever receives the data
--     their role allows (enforced by Postgres, not by the browser)
--   • A private "documents" storage bucket with the same rules
--   • Live updates (Realtime) so everyone sees changes instantly
--   • The FIRST person to sign up automatically becomes Super admin
-- =====================================================================

-- ---------- tables ----------
create table if not exists public.user_roles (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  email       text,
  full_name   text,
  role        text not null default 'pending'
              check (role in ('super_admin','district_admin','club_admin','club_officer','member','pending')),
  district_id text,
  club_id     text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.records (
  id          text primary key,
  collection  text not null,
  club_id     text,
  district_id text,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  updated_by  uuid default auth.uid()
);
create index if not exists records_collection_idx on public.records (collection);
create index if not exists records_club_idx       on public.records (club_id);
create index if not exists records_district_idx   on public.records (district_id);

-- keep updated_at / updated_by honest
create or replace function public.touch_record() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
drop trigger if exists records_touch on public.records;
create trigger records_touch before insert or update on public.records
  for each row execute function public.touch_record();

-- ---------- permission helpers (security definer = can read user_roles) ----------
create or replace function public.can_read(c text, d text, col text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles r
    where r.user_id = auth.uid() and r.role <> 'pending' and (
          r.role = 'super_admin'
       or (c is null and d is null)                                   -- shared reference data
       or (r.role = 'district_admin' and d = r.district_id)           -- whole district
       or (r.role in ('club_admin','club_officer','member') and (
              c = r.club_id                                           -- own club
           or (c is null and d = r.district_id)                       -- district-wide items (calendar, organogram)
           or (col = 'clubs' and d = r.district_id)                   -- directory of clubs in the district
          ))
    ));
$$;

create or replace function public.can_write(c text, d text, col text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles r
    where r.user_id = auth.uid() and (
          r.role = 'super_admin'
       or (r.role = 'district_admin' and d = r.district_id)
       or (r.role in ('club_admin','club_officer') and c = r.club_id and col <> 'districts')
    ));
$$;

create or replace function public.can_delete(c text, d text, col text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles r
    where r.user_id = auth.uid() and (
          r.role = 'super_admin'
       or (r.role = 'district_admin' and d = r.district_id)
       or (r.role = 'club_admin' and c = r.club_id and col <> 'districts')
       or (r.role = 'club_officer' and c = r.club_id
           and col in ('appointments','tasks','events','announcements','budgets','audit'))
    ));
$$;

create or replace function public.club_district(c text) returns text
language sql stable security definer set search_path = public as $$
  select district_id from public.records where id = c and collection = 'clubs' limit 1;
$$;

-- ---------- row-level security: records ----------
alter table public.records enable row level security;
drop policy if exists records_select on public.records;
drop policy if exists records_insert on public.records;
drop policy if exists records_update on public.records;
drop policy if exists records_delete on public.records;
create policy records_select on public.records for select to authenticated
  using (public.can_read(club_id, district_id, collection));
create policy records_insert on public.records for insert to authenticated
  with check (public.can_write(club_id, district_id, collection));
create policy records_update on public.records for update to authenticated
  using (public.can_write(club_id, district_id, collection))
  with check (public.can_write(club_id, district_id, collection));
create policy records_delete on public.records for delete to authenticated
  using (public.can_delete(club_id, district_id, collection));

-- ---------- row-level security: user_roles ----------
alter table public.user_roles enable row level security;
-- helpers avoid "infinite recursion" by reading the caller's own row outside RLS
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$ select role from public.user_roles where user_id = auth.uid() $$;
create or replace function public.my_district() returns text
language sql stable security definer set search_path = public as $$ select district_id from public.user_roles where user_id = auth.uid() $$;
create or replace function public.my_club() returns text
language sql stable security definer set search_path = public as $$ select club_id from public.user_roles where user_id = auth.uid() $$;
grant execute on function public.my_role(), public.my_district(), public.my_club() to authenticated;

drop policy if exists roles_select on public.user_roles;
create policy roles_select on public.user_roles for select to authenticated using (
     user_id = auth.uid()
  or public.my_role() = 'super_admin'
  or (public.my_role() = 'district_admin' and (district_id = public.my_district() or role = 'pending'))
  or (public.my_role() = 'club_admin' and club_id = public.my_club())
);
-- no direct insert/update/delete from the browser: use the functions below

-- the first person to sign up becomes super admin; everyone else waits for approval
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_roles (user_id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''),
          case when not exists (select 1 from public.user_roles where role = 'super_admin')
               then 'super_admin' else 'pending' end)
  on conflict (user_id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- people who signed up before this script ran
insert into public.user_roles (user_id, email, role)
select u.id, u.email, 'pending' from auth.users u
where not exists (select 1 from public.user_roles r where r.user_id = u.id)
on conflict do nothing;
update public.user_roles set role = 'super_admin'
where user_id = (select user_id from public.user_roles order by created_at limit 1)
  and not exists (select 1 from public.user_roles where role = 'super_admin');

-- assign roles safely (district admins can only manage club roles in their own district)
create or replace function public.set_user_role(target uuid, new_role text, d text, c text, name text default null)
returns void language plpgsql security definer set search_path = public as $$
declare me public.user_roles; them public.user_roles;
begin
  select * into me from public.user_roles where user_id = auth.uid();
  select * into them from public.user_roles where user_id = target;
  if me.user_id is null or me.role not in ('super_admin','district_admin') then
    raise exception 'Not allowed: only super admins and district admins can assign access';
  end if;
  if them.user_id is null then raise exception 'User not found'; end if;
  if new_role not in ('super_admin','district_admin','club_admin','club_officer','member','pending') then
    raise exception 'Unknown role %', new_role;
  end if;
  if target = auth.uid() then raise exception 'You cannot change your own access'; end if;
  if me.role = 'district_admin' then
    if new_role in ('super_admin','district_admin') then raise exception 'District admins can only assign club roles'; end if;
    if them.role in ('super_admin','district_admin') then raise exception 'You cannot change another admin'; end if;
    if them.role <> 'pending' and them.district_id is distinct from me.district_id then raise exception 'That person belongs to another district'; end if;
    if d is distinct from me.district_id then raise exception 'You can only assign people to your own district'; end if;
  end if;
  if c is not null then
    if not exists (select 1 from public.records where id = c and collection = 'clubs') then raise exception 'Club not found'; end if;
    d := coalesce(public.club_district(c), d);
    if me.role = 'district_admin' and d is distinct from me.district_id then raise exception 'That club is in another district'; end if;
  end if;
  update public.user_roles
     set role = new_role, district_id = d, club_id = c,
         full_name = coalesce(nullif(name, ''), full_name), updated_at = now()
   where user_id = target;
end $$;

-- ---------- privileges ----------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.records to authenticated;
grant select on public.user_roles to authenticated;
grant execute on function public.set_user_role(uuid, text, text, text, text) to authenticated;
grant execute on function public.can_read(text, text, text), public.can_write(text, text, text),
                          public.can_delete(text, text, text), public.club_district(text) to authenticated;
revoke all on public.records from anon;
revoke all on public.user_roles from anon;

-- ---------- live updates ----------
do $$ begin
  alter publication supabase_realtime add table public.records;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- ---------- private document storage ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('documents', 'documents', false, 52428800)
on conflict (id) do update set public = false;

drop policy if exists "rcm docs read"   on storage.objects;
drop policy if exists "rcm docs insert" on storage.objects;
drop policy if exists "rcm docs update" on storage.objects;
drop policy if exists "rcm docs delete" on storage.objects;
create policy "rcm docs read" on storage.objects for select to authenticated using (
  bucket_id = 'documents' and public.can_read((storage.foldername(name))[1], public.club_district((storage.foldername(name))[1]), 'docs'));
create policy "rcm docs insert" on storage.objects for insert to authenticated with check (
  bucket_id = 'documents' and public.can_write((storage.foldername(name))[1], public.club_district((storage.foldername(name))[1]), 'docs'));
create policy "rcm docs update" on storage.objects for update to authenticated using (
  bucket_id = 'documents' and public.can_write((storage.foldername(name))[1], public.club_district((storage.foldername(name))[1]), 'docs'));
create policy "rcm docs delete" on storage.objects for delete to authenticated using (
  bucket_id = 'documents' and public.can_delete((storage.foldername(name))[1], public.club_district((storage.foldername(name))[1]), 'docs'));

-- Done. Next: Project Settings → API → copy the Project URL and the anon/publishable key
-- into the app (Settings → Cloud & logins) or into app/config.js.
