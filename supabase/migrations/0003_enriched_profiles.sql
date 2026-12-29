-- ============================================================================
-- Akola Agrawal Samaj — Migration 0003: Additive Enriched Profile Fields
-- Non-destructive migration for:
--   1. Member profile fields (gender, occupation, education, marital_status,
--      native_place, current_city, photo_url, is_blood_donor)
--   2. Family metadata (area, address_line, pincode, native_place,
--      total_members_verified, updated_at)
--   3. Blood donor consent & availability (consent_given, last_donated_date,
--      preferred_contact_window, weight_eligible)
--   4. Business listings (owner_name, area, email, website, established_year,
--      services, is_verified)
--   5. Matrimonial profiles (gender, height, education, occupation, income_range,
--      marital_status, native_place, family_background, partner_preferences)
-- Privacy rules and RLS policies from 0002_rls.sql remain unchanged.
-- ============================================================================

do $$ begin
  create type gender_type as enum ('male', 'female', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type marital_status_type as enum ('single', 'married', 'widowed', 'divorced');
exception when duplicate_object then null; end $$;

-- 1. Enriched member profile fields (NO private_mobile added here)
alter table public.members
  add column if not exists gender gender_type,
  add column if not exists occupation text,
  add column if not exists education text,
  add column if not exists marital_status marital_status_type,
  add column if not exists native_place text,
  add column if not exists current_city text default 'Akola',
  add column if not exists photo_url text,
  add column if not exists is_blood_donor boolean not null default false;

-- 2. Enriched family metadata
alter table public.families
  add column if not exists area text,
  add column if not exists address_line text,
  add column if not exists pincode text,
  add column if not exists native_place text,
  add column if not exists total_members_verified boolean not null default false,
  add column if not exists updated_at timestamptz not null default now();

-- 3. Blood donor consent & availability (anonymous donor_code only; no phone here)
alter table public.blood_donors
  add column if not exists consent_given boolean not null default false,
  add column if not exists last_donated_date date,
  add column if not exists preferred_contact_window text,
  add column if not exists weight_eligible boolean not null default true;

-- Enforce opt-in consent when marked available today
alter table public.blood_donors
  drop constraint if exists chk_donor_consent_for_availability;
alter table public.blood_donors
  add constraint chk_donor_consent_for_availability
  check (not available_today or consent_given = true);

-- 4. Enriched business listings
alter table public.businesses
  add column if not exists owner_name text,
  add column if not exists area text,
  add column if not exists email text,
  add column if not exists website text,
  add column if not exists established_year int,
  add column if not exists services text[] not null default '{}',
  add column if not exists is_verified boolean not null default false;

-- 5. Enriched matrimonial profiles (keeps age >= 18 and consent_given = true)
alter table public.matrimonial_profiles
  add column if not exists gender gender_type,
  add column if not exists height text,
  add column if not exists education text,
  add column if not exists occupation text,
  add column if not exists income_range text,
  add column if not exists marital_status marital_status_type default 'single',
  add column if not exists native_place text,
  add column if not exists family_background text,
  add column if not exists partner_preferences text;

-- Refresh directory-safe view to include new non-private member fields
-- (Still physically excludes member_private_contacts)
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
  case
    when m.is_family_head then f.designated_contact_phone
    else null
  end as public_contact_phone
from public.members m
left join public.families f on f.id = m.family_id
where m.status = 'approved';
