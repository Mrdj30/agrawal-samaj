-- ============================================================================
-- Akola Agrawal Samaj — Migration 0005: Storage, Realtime, Email OTP & Fields
-- Safe & idempotent to run after 0001–0004.
-- Covers:
--   1. Additional profile, business, SOS & member email columns
--   2. Safe automatic linking of auth.users -> members on Email OTP login
--   3. Privacy-safe blood group summary RPC (counts + head contact only)
--   4. Supabase Storage buckets (photos + strictly private 5MB PDF biodata)
--   5. Supabase Realtime publication for live sync across web & mobile
--   6. RLS double-check on every public table & storage.objects
-- ============================================================================

-- 1. Additional columns (additive, non-destructive)
alter table public.members
  add column if not exists email text,
  add column if not exists father_name text,
  add column if not exists mother_name text,
  add column if not exists address text,
  add column if not exists landmark text;

create unique index if not exists idx_members_email_lower
  on public.members (lower(email))
  where email is not null;

alter table public.member_private_contacts
  add column if not exists alternate_number text;

alter table public.businesses
  add column if not exists landmark text;

alter table public.blood_sos_requests
  add column if not exists city text not null default 'Akola',
  add column if not exists hospital_name text;

alter table public.blood_sos_private_contacts
  add column if not exists contact_number_2 text;

-- Refresh directory-safe view (physically excludes member_private_contacts)
create or replace view public.member_directory_view
with (security_invoker = true) as
select
  m.id,
  m.member_code,
  m.family_id,
  m.full_name,
  m.relationship,
  m.dob,
  m.anniversary,
  m.blood_group,
  m.gender,
  m.occupation,
  m.education,
  m.marital_status,
  m.native_place,
  m.current_city,
  m.photo_url,
  m.is_blood_donor,
  m.is_family_head,
  m.father_name,
  m.mother_name,
  m.address,
  m.landmark,
  case
    when m.is_family_head then f.designated_contact_phone
    else null
  end as public_contact_phone
from public.members m
left join public.families f on f.id = m.family_id
where m.status = 'approved';

-- 2. Auto-link Supabase Auth Email OTP user to pre-registered member record
create or replace function public.handle_auth_user_link()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is not null then
    update public.members
    set auth_user_id = new.id
    where lower(email) = lower(new.email)
      and auth_user_id is null;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_link_member_on_auth_user on auth.users;
create trigger trg_link_member_on_auth_user
after insert on auth.users
for each row execute function public.handle_auth_user_link();

-- Callable RPC after verifyOtp in case the user existed before their member row
create or replace function public.claim_my_member_record()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_member_id uuid;
begin
  if auth.uid() is null then
    return null;
  end if;

  select id into v_member_id
  from public.members
  where auth_user_id = auth.uid()
  limit 1;

  if v_member_id is not null then
    return v_member_id;
  end if;

  select email into v_email
  from auth.users
  where id = auth.uid();

  if v_email is not null then
    update public.members
    set auth_user_id = auth.uid()
    where lower(email) = lower(v_email)
      and auth_user_id is null
    returning id into v_member_id;
  end if;

  return v_member_id;
end;
$$;

grant execute on function public.claim_my_member_record() to authenticated;

-- 3. Privacy-safe blood group summary RPC
-- Returns per-family counts + head designated contact ONLY.
-- Never returns individual donor names or private mobile numbers.
create or replace function public.get_blood_group_summary(
  p_blood_group text,
  p_city text default null
)
returns table (
  family_id uuid,
  family_code text,
  family_name text,
  city text,
  head_name text,
  head_contact text,
  registered_member_count bigint,
  available_consented_donor_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    f.id as family_id,
    f.family_code,
    f.family_name,
    f.city,
    f.head_member_name as head_name,
    f.designated_contact_phone as head_contact,
    count(distinct m.id) as registered_member_count,
    count(distinct case
      when bd.consent_given = true and bd.available_today = true then bd.member_id
      else null
    end) as available_consented_donor_count
  from public.families f
  join public.members m
    on m.family_id = f.id
   and m.status = 'approved'
   and m.blood_group = p_blood_group
  left join public.blood_donors bd
    on bd.member_id = m.id
  where public.is_approved_member()
    and (p_city is null or p_city = '' or lower(f.city) = lower(p_city))
  group by f.id, f.family_code, f.family_name, f.city, f.head_member_name, f.designated_contact_phone
  having count(distinct m.id) > 0
  order by available_consented_donor_count desc, registered_member_count desc, f.family_name asc;
$$;

grant execute on function public.get_blood_group_summary(text, text) to authenticated;

-- 4. Supabase Storage buckets
--    - community-photos: public thumbnails (committee, hero, event covers)
--    - gallery-photos: private, approved members read, admin write
--    - matrimonial-biodata: strictly private PDFs (max 5 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('community-photos', 'community-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('gallery-photos', 'gallery-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('matrimonial-biodata', 'matrimonial-biodata', false, 5242880, array['application/pdf'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage RLS policies
drop policy if exists "community_photos_public_read" on storage.objects;
create policy "community_photos_public_read" on storage.objects
  for select using (bucket_id = 'community-photos');

drop policy if exists "community_photos_admin_write" on storage.objects;
create policy "community_photos_admin_write" on storage.objects
  for all using (
    bucket_id = 'community-photos'
    and public.has_admin_role(array['owner', 'communications_admin']::admin_role[])
  )
  with check (
    bucket_id = 'community-photos'
    and public.has_admin_role(array['owner', 'communications_admin']::admin_role[])
  );

drop policy if exists "gallery_photos_approved_read" on storage.objects;
create policy "gallery_photos_approved_read" on storage.objects
  for select using (
    bucket_id = 'gallery-photos'
    and public.is_approved_member()
  );

drop policy if exists "gallery_photos_admin_write" on storage.objects;
create policy "gallery_photos_admin_write" on storage.objects
  for all using (
    bucket_id = 'gallery-photos'
    and public.has_admin_role(array['owner', 'communications_admin']::admin_role[])
  )
  with check (
    bucket_id = 'gallery-photos'
    and public.has_admin_role(array['owner', 'communications_admin']::admin_role[])
  );

-- Biodata PDFs are STRICTLY PRIVATE:
--   Folder convention: matrimonial-biodata/<auth_user_id>/<filename>.pdf
--   Only the uploading owner, services moderators/owners, or approved members
--   (via time-limited signed URL generated after checking approved status)
--   can access. Direct anon/unapproved access is completely blocked.
drop policy if exists "biodata_owner_upload" on storage.objects;
create policy "biodata_owner_upload" on storage.objects
  for insert with check (
    bucket_id = 'matrimonial-biodata'
    and public.is_approved_member()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "biodata_owner_update_delete" on storage.objects;
create policy "biodata_owner_update_delete" on storage.objects
  for all using (
    bucket_id = 'matrimonial-biodata'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.has_admin_role(array['owner', 'services_moderator']::admin_role[])
    )
  )
  with check (
    bucket_id = 'matrimonial-biodata'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.has_admin_role(array['owner', 'services_moderator']::admin_role[])
    )
  );

drop policy if exists "biodata_approved_select" on storage.objects;
create policy "biodata_approved_select" on storage.objects
  for select using (
    bucket_id = 'matrimonial-biodata'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.has_admin_role(array['owner', 'services_moderator']::admin_role[])
      or public.is_approved_member()
    )
  );

-- 5. Enable Supabase Realtime on community tables
--    (Idempotent helper ignores tables already in supabase_realtime)
do $$
declare
  t text;
  tables text[] := array[
    'families',
    'members',
    'events',
    'shok_sandesh',
    'committee_members',
    'site_content',
    'gallery_albums',
    'gallery_photos',
    'businesses',
    'matrimonial_profiles',
    'blood_sos_requests',
    'blood_donors',
    'membership_requests'
  ];
begin
  foreach t in array tables loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then
      null;
    end;
  end loop;
end $$;

-- 6. Guarantee RLS is ON for every single table in public schema
do $$
declare
  rec record;
begin
  for rec in
    select tablename
    from pg_tables
    where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security', rec.tablename);
  end loop;
end $$;
