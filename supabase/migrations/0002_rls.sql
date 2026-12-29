-- ============================================================================
-- Akola Agrawal Samaj — Migration 0002: Row Level Security & Escalation Guards
-- Enforces:
--   1. RLS enabled on EVERY table
--   2. Private mobile numbers NEVER readable by other members
--   3. Members can edit only their own row; family heads can edit their own family
--   4. Members CANNOT change their own approval status, family_id, or role
--   5. Owner-only role assignment
--   6. Gallery & member services strictly require approved member status
-- ============================================================================

-- Helper functions (SECURITY DEFINER with locked search_path)
create or replace function public.current_member_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.members where auth_user_id = auth.uid() limit 1;
$$;

create or replace function public.is_approved_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.members
    where auth_user_id = auth.uid()
      and status = 'approved'
  );
$$;

create or replace function public.has_admin_role(allowed_roles admin_role[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.members m on m.id = ur.member_id
    where m.auth_user_id = auth.uid()
      and m.status = 'approved'
      and ur.role = any(allowed_roles)
  );
$$;

create or replace function public.is_family_head_of(target_family_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.members
    where auth_user_id = auth.uid()
      and status = 'approved'
      and is_family_head = true
      and family_id = target_family_id
  );
$$;

-- Trigger: prevent non-admin members from changing approval status, family,
-- member_code, auth_user_id, or is_family_head.
create or replace function public.prevent_member_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.has_admin_role(array['owner', 'membership_admin']::admin_role[]) then
    if new.status is distinct from old.status then
      raise exception 'Members cannot change their own approval status.';
    end if;
    if new.family_id is distinct from old.family_id then
      raise exception 'Only admins can reassign family membership.';
    end if;
    if new.is_family_head is distinct from old.is_family_head then
      raise exception 'Only admins can change family head designation.';
    end if;
    if new.member_code is distinct from old.member_code
       or new.auth_user_id is distinct from old.auth_user_id then
      raise exception 'Immutable member identifiers cannot be modified.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_prevent_member_privilege_escalation on public.members;
create trigger trg_prevent_member_privilege_escalation
before update on public.members
for each row execute function public.prevent_member_privilege_escalation();

-- Enable RLS on EVERY table
alter table public.families enable row level security;
alter table public.members enable row level security;
alter table public.member_private_contacts enable row level security;
alter table public.user_roles enable row level security;
alter table public.membership_requests enable row level security;
alter table public.businesses enable row level security;
alter table public.matrimonial_profiles enable row level security;
alter table public.matrimonial_contact_requests enable row level security;
alter table public.blood_donors enable row level security;
alter table public.blood_sos_requests enable row level security;
alter table public.blood_sos_private_contacts enable row level security;
alter table public.events enable row level security;
alter table public.shok_sandesh enable row level security;
alter table public.committee_members enable row level security;
alter table public.site_content enable row level security;
alter table public.gallery_albums enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.automation_settings enable row level security;
alter table public.whatsapp_campaigns enable row level security;
alter table public.whatsapp_deliveries enable row level security;
alter table public.contact_enquiries enable row level security;

-- 1. families
create policy "families_select_approved" on public.families
  for select using (public.is_approved_member());
create policy "families_write_admin" on public.families
  for all using (public.has_admin_role(array['owner', 'membership_admin']::admin_role[]))
  with check (public.has_admin_role(array['owner', 'membership_admin']::admin_role[]));

-- 2. members (own row even if pending; approved directory rows; self or family head can update)
create policy "members_select_approved_or_self" on public.members
  for select using (
    auth_user_id = auth.uid()
    or public.is_approved_member()
  );
create policy "members_update_self_or_head_or_admin" on public.members
  for update using (
    auth_user_id = auth.uid()
    or public.is_family_head_of(family_id)
    or public.has_admin_role(array['owner', 'membership_admin']::admin_role[])
  )
  with check (
    auth_user_id = auth.uid()
    or public.is_family_head_of(family_id)
    or public.has_admin_role(array['owner', 'membership_admin']::admin_role[])
  );
create policy "members_insert_delete_admin" on public.members
  for insert with check (public.has_admin_role(array['owner', 'membership_admin']::admin_role[]));
create policy "members_delete_admin" on public.members
  for delete using (public.has_admin_role(array['owner', 'membership_admin']::admin_role[]));

-- 3. member_private_contacts (strict isolation: self or membership admin/owner ONLY)
create policy "private_contacts_select_self_or_admin" on public.member_private_contacts
  for select using (
    member_id = public.current_member_id()
    or public.has_admin_role(array['owner', 'membership_admin']::admin_role[])
  );
create policy "private_contacts_write_self_or_admin" on public.member_private_contacts
  for all using (
    member_id = public.current_member_id()
    or public.has_admin_role(array['owner', 'membership_admin']::admin_role[])
  )
  with check (
    member_id = public.current_member_id()
    or public.has_admin_role(array['owner', 'membership_admin']::admin_role[])
  );

-- 4. user_roles (owner-only writes; self can read own roles)
create policy "user_roles_select_self_or_owner" on public.user_roles
  for select using (
    member_id = public.current_member_id()
    or public.has_admin_role(array['owner']::admin_role[])
  );
create policy "user_roles_write_owner_only" on public.user_roles
  for all using (public.has_admin_role(array['owner']::admin_role[]))
  with check (public.has_admin_role(array['owner']::admin_role[]));

-- 5. membership_requests
create policy "membership_requests_insert_public" on public.membership_requests
  for insert with check (status = 'pending');
create policy "membership_requests_admin" on public.membership_requests
  for select using (public.has_admin_role(array['owner', 'membership_admin']::admin_role[]));
create policy "membership_requests_update_admin" on public.membership_requests
  for update using (public.has_admin_role(array['owner', 'membership_admin']::admin_role[]))
  with check (public.has_admin_role(array['owner', 'membership_admin']::admin_role[]));

-- 6. businesses
create policy "businesses_select" on public.businesses
  for select using (
    (status = 'approved' and public.is_approved_member())
    or owner_member_id = public.current_member_id()
    or public.has_admin_role(array['owner', 'services_moderator']::admin_role[])
  );
create policy "businesses_insert_member" on public.businesses
  for insert with check (
    public.is_approved_member()
    and owner_member_id = public.current_member_id()
    and status = 'pending'
  );
create policy "businesses_update_admin" on public.businesses
  for update using (public.has_admin_role(array['owner', 'services_moderator']::admin_role[]))
  with check (public.has_admin_role(array['owner', 'services_moderator']::admin_role[]));

-- 7. matrimonial_profiles (opt-in & 18+ also enforced by table CHECK)
create policy "matrimonial_select" on public.matrimonial_profiles
  for select using (
    (status = 'approved' and public.is_approved_member())
    or member_id = public.current_member_id()
    or public.has_admin_role(array['owner', 'services_moderator']::admin_role[])
  );
create policy "matrimonial_insert_self" on public.matrimonial_profiles
  for insert with check (
    public.is_approved_member()
    and member_id = public.current_member_id()
    and age >= 18
    and consent_given = true
    and status = 'pending'
  );
create policy "matrimonial_update_self_or_mod" on public.matrimonial_profiles
  for update using (
    member_id = public.current_member_id()
    or public.has_admin_role(array['owner', 'services_moderator']::admin_role[])
  );

create policy "matrimonial_requests_select" on public.matrimonial_contact_requests
  for select using (
    from_member_id = public.current_member_id()
    or exists (
      select 1 from public.matrimonial_profiles mp
      where mp.id = to_profile_id and mp.member_id = public.current_member_id()
    )
  );
create policy "matrimonial_requests_insert" on public.matrimonial_contact_requests
  for insert with check (
    public.is_approved_member()
    and from_member_id = public.current_member_id()
    and status = 'pending'
  );
create policy "matrimonial_requests_update_target" on public.matrimonial_contact_requests
  for update using (
    exists (
      select 1 from public.matrimonial_profiles mp
      where mp.id = to_profile_id and mp.member_id = public.current_member_id()
    )
  );

-- 8. blood_donors & blood_sos
create policy "blood_donors_admin_or_self" on public.blood_donors
  for select using (
    member_id = public.current_member_id()
    or public.has_admin_role(array['owner', 'services_moderator']::admin_role[])
  );
create policy "blood_donors_write_self" on public.blood_donors
  for all using (member_id = public.current_member_id())
  with check (member_id = public.current_member_id());

create policy "blood_sos_select_approved" on public.blood_sos_requests
  for select using (public.is_approved_member());
create policy "blood_sos_insert_approved" on public.blood_sos_requests
  for insert with check (
    public.is_approved_member()
    and requester_member_id = public.current_member_id()
    and status = 'pending'
  );
create policy "blood_sos_update_mod" on public.blood_sos_requests
  for update using (public.has_admin_role(array['owner', 'services_moderator']::admin_role[]))
  with check (public.has_admin_role(array['owner', 'services_moderator']::admin_role[]));

create policy "blood_sos_private_select" on public.blood_sos_private_contacts
  for select using (
    exists (
      select 1 from public.blood_sos_requests r
      where r.id = sos_id and r.requester_member_id = public.current_member_id()
    )
    or public.has_admin_role(array['owner', 'services_moderator']::admin_role[])
  );
create policy "blood_sos_private_insert" on public.blood_sos_private_contacts
  for insert with check (
    exists (
      select 1 from public.blood_sos_requests r
      where r.id = sos_id and r.requester_member_id = public.current_member_id()
    )
  );

-- 9. Public Home content
create policy "events_public_read" on public.events for select using (is_published = true);
create policy "events_admin_write" on public.events
  for all using (public.has_admin_role(array['owner', 'communications_admin']::admin_role[]));

create policy "shok_public_read" on public.shok_sandesh for select using (is_published = true);
create policy "shok_admin_write" on public.shok_sandesh
  for all using (public.has_admin_role(array['owner', 'communications_admin']::admin_role[]));

create policy "committee_public_read" on public.committee_members for select using (is_active = true);
create policy "committee_admin_write" on public.committee_members
  for all using (public.has_admin_role(array['owner', 'communications_admin']::admin_role[]));

create policy "site_content_public_read" on public.site_content for select using (true);
create policy "site_content_admin_write" on public.site_content
  for all using (public.has_admin_role(array['owner', 'communications_admin']::admin_role[]));

-- 10. Member-only gallery
create policy "gallery_albums_approved_read" on public.gallery_albums
  for select using (is_published = true and public.is_approved_member());
create policy "gallery_albums_admin_write" on public.gallery_albums
  for all using (public.has_admin_role(array['owner', 'communications_admin']::admin_role[]));

create policy "gallery_photos_approved_read" on public.gallery_photos
  for select using (public.is_approved_member());
create policy "gallery_photos_admin_write" on public.gallery_photos
  for all using (public.has_admin_role(array['owner', 'communications_admin']::admin_role[]));

-- 11. WhatsApp automation & test-mode campaigns (admin only)
create policy "automation_admin_only" on public.automation_settings
  for all using (public.has_admin_role(array['owner', 'communications_admin']::admin_role[]));
create policy "whatsapp_campaigns_admin_only" on public.whatsapp_campaigns
  for all using (public.has_admin_role(array['owner', 'communications_admin']::admin_role[]));
create policy "whatsapp_deliveries_admin_only" on public.whatsapp_deliveries
  for all using (public.has_admin_role(array['owner', 'communications_admin']::admin_role[]));

-- 12. Contact enquiries (public insert, admin read)
create policy "contact_enquiries_insert_public" on public.contact_enquiries
  for insert with check (true);
create policy "contact_enquiries_select_admin" on public.contact_enquiries
  for select using (public.has_admin_role(array['owner', 'membership_admin', 'communications_admin']::admin_role[]));
