-- Akola Agrawal Samaj — Supabase PostgreSQL Schema Blueprint
-- Enforces the core privacy rule: private personal mobile numbers are never exposed in member directory views.

create extension if not exists "pgcrypto";

-- Enum types
create type approval_status as enum ('pending', 'approved', 'rejected');
create type admin_role as enum ('owner', 'membership_admin', 'services_moderator', 'communications_admin');
create type blood_sos_status as enum ('pending', 'matching', 'donors_notified', 'fulfilled', 'rejected');
create type message_delivery_status as enum ('delivered', 'queued', 'failed');

-- Families
create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  family_code text unique not null,              -- e.g. F-1042
  family_name text not null,                     -- e.g. Agrawal family
  head_member_name text not null,
  gotra text not null,
  city text not null default 'Akola',
  designated_contact_phone text,                 -- Only family-head contact is shown to approved members
  created_at timestamptz not null default now()
);

-- Members (auth_user_id maps to auth.users)
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid references auth.users(id) on delete set null,
  member_code text unique not null,              -- e.g. M-1024
  family_id uuid references public.families(id) on delete set null,
  full_name text not null,
  relationship text not null,                    -- Head, Spouse, Daughter, Son
  dob date,
  anniversary date,
  blood_group text,
  private_mobile text unique,                    -- Protected by RLS: never returned in directory list
  is_family_head boolean not null default false,
  whatsapp_opt_in boolean not null default true,
  status approval_status not null default 'pending',
  role admin_role,
  created_at timestamptz not null default now()
);

-- Business directory
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  business_code text unique not null,            -- e.g. BIZ-101
  owner_member_id uuid references public.members(id) on delete set null,
  name text not null,
  category text not null,
  description text,
  address text,
  hours text,
  business_phone text not null,                  -- Designated business contact
  city text not null default 'Akola',
  status approval_status not null default 'pending',
  created_at timestamptz not null default now()
);

-- Matrimonial opt-in profiles
create table if not exists public.matrimonial_profiles (
  id uuid primary key default gen_random_uuid(),
  profile_code text unique not null,             -- e.g. M-208
  member_id uuid references public.members(id) on delete cascade,
  display_name text not null,
  age int not null check (age >= 18),
  gotra text not null,
  city text not null,
  education_occupation text not null,
  about text,
  consent_given boolean not null default false,
  status approval_status not null default 'pending',
  created_at timestamptz not null default now()
);

-- Blood SOS requests
create table if not exists public.blood_sos_requests (
  id uuid primary key default gen_random_uuid(),
  sos_code text unique not null,                 -- e.g. SOS-0042
  requester_member_id uuid references public.members(id) on delete set null,
  blood_group text not null,
  units_needed int not null check (units_needed > 0),
  hospital_city text not null,
  needed_by timestamptz,
  private_coordinator_phone text not null,       -- Admin/coordinator only
  notes text,
  status blood_sos_status not null default 'pending',
  created_at timestamptz not null default now()
);

-- Community events & Shok Sandesh
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_date date not null,
  time_label text,
  venue text,
  description text,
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

-- Gallery albums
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

-- Row Level Security enabled by default
alter table public.families enable row level security;
alter table public.members enable row level security;
alter table public.businesses enable row level security;
alter table public.matrimonial_profiles enable row level security;
alter table public.blood_sos_requests enable row level security;
alter table public.events enable row level security;
alter table public.shok_sandesh enable row level security;
alter table public.gallery_albums enable row level security;

-- Public-safe view for member directory (explicitly omits private_mobile)
create or replace view public.member_directory_view as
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
