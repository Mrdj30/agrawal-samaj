-- ============================================================================
-- Akola Agrawal Samaj — Migration 0008: Separate Admin Accounts
-- Admin accounts live in their own `public.admin_accounts` table:
--   - NO member_id, NO family_id, NO blood_group
--   - Never counted in member, family, birthday, or blood donor totals
--   - Only an active 'owner' admin can create, update, or disable admins
--   - If a committee person is both admin and member, they use two emails
-- ============================================================================

create table if not exists public.admin_accounts (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  email text unique not null,
  full_name text not null,
  role admin_role not null,
  is_active boolean not null default true,
  created_by uuid references public.admin_accounts(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_admin_accounts_email_lower
  on public.admin_accounts (lower(email));

alter table public.admin_accounts enable row level security;

create or replace function public.is_active_owner_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_accounts
    where auth_user_id = auth.uid()
      and is_active = true
      and role = 'owner'
  );
$$;

-- Active admins can read their own account; only Owner can list/manage all admins
drop policy if exists "admin_accounts_select" on public.admin_accounts;
create policy "admin_accounts_select" on public.admin_accounts
  for select using (
    auth_user_id = auth.uid()
    or public.is_active_owner_admin()
  );

drop policy if exists "admin_accounts_owner_write" on public.admin_accounts;
create policy "admin_accounts_owner_write" on public.admin_accounts
  for all using (public.is_active_owner_admin())
  with check (public.is_active_owner_admin());

-- Prevent any non-owner from modifying roles or disabling owner
create or replace function public.guard_admin_account_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_active_owner_admin() then
    raise exception 'Only an active Owner admin can manage admin accounts.';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_guard_admin_account_changes on public.admin_accounts;
create trigger trg_guard_admin_account_changes
before insert or update or delete on public.admin_accounts
for each row execute function public.guard_admin_account_changes();

-- Seed separate demo Owner admin account (no member or family link)
insert into public.admin_accounts (email, full_name, role, is_active)
values ('admin@example.com', 'Samaj Administrator', 'owner'::admin_role, true)
on conflict (email) do nothing;
