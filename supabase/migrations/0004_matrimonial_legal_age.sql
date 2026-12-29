-- ============================================================================
-- Akola Agrawal Samaj — Migration 0004: Matrimonial Legal Age & Biodata
-- Enforces legal marriage age at DB level (female 18+, male 21+)
-- and adds full family details + PDF biodata metadata.
-- ============================================================================

alter table public.matrimonial_profiles
  add column if not exists dob date,
  add column if not exists birth_place text,
  add column if not exists current_address text,
  add column if not exists father_name text,
  add column if not exists father_occupation text,
  add column if not exists mother_name text,
  add column if not exists mother_occupation text,
  add column if not exists siblings text,
  add column if not exists biodata_storage_path text,
  add column if not exists biodata_size_bytes int check (biodata_size_bytes <= 5242880);

alter table public.matrimonial_profiles
  drop constraint if exists chk_matrimonial_legal_age;
alter table public.matrimonial_profiles
  add constraint chk_matrimonial_legal_age
  check (
    (gender = 'female' and age >= 18)
    or (gender = 'male' and age >= 21)
    or (gender is null and age >= 18)
  );
