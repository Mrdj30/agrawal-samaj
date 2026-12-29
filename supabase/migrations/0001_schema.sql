-- ============================================================================
-- Akola Agrawal Samaj — Migration 0001: Database Schema
-- Enforces:
--   1. Isolated private mobile numbers (never stored on `members`)
--   2. Isolated Blood SOS coordinator phones
--   3. Dedicated `user_roles` table (no role column on `members`)
--   4. Matrimonial strictly opt-in and legal age (18+) at DB constraint level
--   5. WhatsApp campaigns explicitly default to 'test' mode
-- ============================================================================

create extension if not exists "pgcrypto";

-- Enums
do $$ begin
  create type approval_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type admin_role as enum (
    'owner',
    'membership_admin',
    'services_moderator',
    'communications_admin'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type blood_sos_status as enum (
    'pending',
    'matching',
    'donors_notified',
    'fulfilled',
    'rejected'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type contact_request_status as enum ('pending', 'accepted', 'declined');
exception when duplicate_object then null; end $$;

do $$ begin
  create type message_type as enum ('event', 'shok_sandesh', 'birthday', 'anniversary');
exception when duplicate_object then null; end $$;

do $$ begin
  create type delivery_status as enum ('delivered', 'queued', 'failed');
exception when duplicate_object then null; end $$;

-- 1. Families
create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  family_code text unique not null,
  family_name text not null,
  head_member_name text not null,
  gotra text not null,
  city text not null default 'Akola',
  -- Designated family-head contact only (intentionally visible to approved members)
  designated_contact_phone text,
  created_at timestamptz not null default now()
);

-- 2. Members (NO private_mobile column and NO role column)
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  member_code text unique not null,
  family_id uuid references public.families(id) on delete set null,
  full_name text not null,
  relationship text not null,
  dob date,
  anniversary date,
  blood_group text,
  is_family_head boolean not null default false,
  status approval_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Isolated private mobile numbers & WhatsApp opt-in
create table if not exists public.member_private_contacts (
  member_id uuid primary key references public.members(id) on delete cascade,
  private_mobile text unique not null,
  whatsapp_opt_in boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 4. Dedicated least-privilege RBAC roles table
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  role admin_role not null,
  granted_by uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (member_id, role)
);

-- 5. Membership requests queue
create table if not exists public.membership_requests (
  id uuid primary key default gen_random_uuid(),
  reference_code text unique not null,
  full_name text not null,
  phone text not null,
  gotra text not null,
  reference_name text,
  status approval_status not null default 'pending',
  reviewed_by uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 6. Business directory (public-designated business phone)
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  business_code text unique not null,
  owner_member_id uuid references public.members(id) on delete set null,
  name text not null,
  category text not null,
  city text not null default 'Akola',
  hours text,
  address text,
  description text,
  business_phone text not null,
  status approval_status not null default 'pending',
  created_at timestamptz not null default now()
);

-- 7. Matrimonial profiles (strictly opt-in & 18+ legal age)
create table if not exists public.matrimonial_profiles (
  id uuid primary key default gen_random_uuid(),
  profile_code text unique not null,
  member_id uuid not null references public.members(id) on delete cascade,
  display_name text not null,
  age int not null check (age >= 18),
  gotra text not null,
  city text not null,
  education_occupation text not null,
  about text,
  consent_given boolean not null check (consent_given = true),
  status approval_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.matrimonial_contact_requests (
  id uuid primary key default gen_random_uuid(),
  from_member_id uuid not null references public.members(id) on delete cascade,
  to_profile_id uuid not null references public.matrimonial_profiles(id) on delete cascade,
  status contact_request_status not null default 'pending',
  created_at timestamptz not null default now(),
  unique (from_member_id, to_profile_id)
);

-- 8. Blood SOS & anonymous opted-in donors
create table if not exists public.blood_donors (
  id uuid primary key default gen_random_uuid(),
  donor_code text unique not null,
  member_id uuid unique not null references public.members(id) on delete cascade,
  blood_group text not null,
  city text not null default 'Akola',
  available_today boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.blood_sos_requests (
  id uuid primary key default gen_random_uuid(),
  sos_code text unique not null,
  requester_member_id uuid references public.members(id) on delete set null,
  blood_group text not null,
  units_needed int not null check (units_needed > 0),
  hospital_city text not null,
  needed_by timestamptz,
  notes text,
  status blood_sos_status not null default 'pending',
  created_at timestamptz not null default now()
);

-- Isolated coordinator phone (never exposed to general members)
create table if not exists public.blood_sos_private_contacts (
  sos_id uuid primary key references public.blood_sos_requests(id) on delete cascade,
  coordinator_phone text not null
);

-- 9. Community content (public-safe published items)
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_date date not null,
  time_label text,
  venue text,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.shok_sandesh (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null,
  published_date date not null default current_date,
  is_published boolean not null default true
);

create table if not exists public.committee_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role_title text not null,
  profession text,
  photo_url text,
  sort_order int not null default 0,
  is_active boolean not null default true
);

create table if not exists public.site_content (
  key text primary key,
  value text not null,
  updated_by uuid references public.members(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- 10. Member-only gallery
create table if not exists public.gallery_albums (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  event_date date not null,
  venue text not null default 'Samaj Bhavan',
  photo_count int not null default 0,
  cover_url text,
  is_published boolean not null default true
);

create table if not exists public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references public.gallery_albums(id) on delete cascade,
  storage_path text not null,
  caption text,
  sort_order int not null default 0
);

-- 11. WhatsApp automation & test-mode campaign log
create table if not exists public.automation_settings (
  id int primary key default 1 check (id = 1),
  birthday_enabled boolean not null default true,
  anniversary_enabled boolean not null default true,
  schedule_time text not null default '09:00 AM IST',
  birthday_template text not null,
  anniversary_template text not null,
  updated_by uuid references public.members(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.whatsapp_campaigns (
  id uuid primary key default gen_random_uuid(),
  campaign_code text unique not null,
  type message_type not null,
  audience_filter text not null,
  body text not null,
  mode text not null default 'test' check (mode in ('test', 'live')),
  created_by uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.whatsapp_deliveries (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.whatsapp_campaigns(id) on delete cascade,
  recipient_label text not null,
  status delivery_status not null default 'queued',
  updated_at timestamptz not null default now()
);

-- 12. Contact enquiries
create table if not exists public.contact_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact text not null,
  message text not null,
  created_at timestamptz not null default now()
);

-- Directory-safe view (physically excludes member_private_contacts)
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
  m.is_family_head,
  case
    when m.is_family_head then f.designated_contact_phone
    else null
  end as public_contact_phone
from public.members m
left join public.families f on f.id = m.family_id
where m.status = 'approved';
