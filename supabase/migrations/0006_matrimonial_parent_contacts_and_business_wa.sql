-- ============================================================================
-- Akola Agrawal Samaj — Migration 0006:
--   1. Business WhatsApp number column
--   2. Isolated `matrimonial_private_contacts` table for optional
--      Father's & Mother's mobile numbers.
--      STRICT RLS: NEVER readable on profile lists. Readable ONLY by:
--        - the profile owner
--        - owner / services_moderator admins
--        - an approved member with an ACCEPTED matrimonial_contact_request
-- ============================================================================

alter table public.businesses
  add column if not exists whatsapp_number text;

create table if not exists public.matrimonial_private_contacts (
  profile_id uuid primary key references public.matrimonial_profiles(id) on delete cascade,
  father_mobile text,
  mother_mobile text,
  updated_at timestamptz not null default now()
);

alter table public.matrimonial_private_contacts enable row level security;

drop policy if exists "matrimonial_private_contacts_select" on public.matrimonial_private_contacts;
create policy "matrimonial_private_contacts_select"
on public.matrimonial_private_contacts
for select using (
  public.has_admin_role(array['owner', 'services_moderator']::admin_role[])
  or exists (
    select 1 from public.matrimonial_profiles mp
    where mp.id = profile_id
      and mp.member_id = public.current_member_id()
  )
  or exists (
    select 1 from public.matrimonial_contact_requests mcr
    where mcr.to_profile_id = profile_id
      and mcr.from_member_id = public.current_member_id()
      and mcr.status = 'accepted'
  )
);

drop policy if exists "matrimonial_private_contacts_write" on public.matrimonial_private_contacts;
create policy "matrimonial_private_contacts_write"
on public.matrimonial_private_contacts
for all using (
  public.has_admin_role(array['owner', 'services_moderator']::admin_role[])
  or exists (
    select 1 from public.matrimonial_profiles mp
    where mp.id = profile_id
      and mp.member_id = public.current_member_id()
  )
)
with check (
  public.has_admin_role(array['owner', 'services_moderator']::admin_role[])
  or exists (
    select 1 from public.matrimonial_profiles mp
    where mp.id = profile_id
      and mp.member_id = public.current_member_id()
  )
);
