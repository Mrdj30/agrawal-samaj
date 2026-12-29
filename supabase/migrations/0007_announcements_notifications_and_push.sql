-- ============================================================================
-- Akola Agrawal Samaj — Migration 0007:
--   1. Unified `community_posts` table (Events/Karyakram, Shok Sandesh, Announcements)
--   2. `notifications` & `notification_reads` for approved members
--   3. `push_tokens` for expo-notifications push delivery
--   4. Trigger: auto-create notification row when a post is published
--   5. RLS + Supabase Realtime publication
-- ============================================================================

do $$ begin
  create type post_type as enum ('event', 'shok_sandesh', 'announcement');
exception when duplicate_object then null; end $$;

do $$ begin
  create type post_status as enum ('draft', 'scheduled', 'published', 'archived');
exception when duplicate_object then null; end $$;

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  post_type post_type not null,
  title text not null,
  description text not null,
  event_date date,
  event_time text,
  venue text,
  photo_url text,
  publish_at timestamptz not null default now(),
  expires_at timestamptz,
  status post_status not null default 'draft',
  created_by uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.community_posts(id) on delete cascade,
  post_type post_type not null default 'announcement',
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.notification_reads (
  notification_id uuid not null references public.notifications(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (notification_id, member_id)
);

create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  expo_push_token text not null,
  platform text not null default 'unknown',
  updated_at timestamptz not null default now(),
  unique (member_id, expo_push_token)
);

-- Trigger: auto-create notification for approved members when a post publishes
create or replace function public.notify_on_post_publish()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    insert into public.notifications (post_id, post_type, title, body)
    values (
      new.id,
      new.post_type,
      case
        when new.post_type = 'announcement' then 'Important announcement: ' || new.title
        when new.post_type = 'shok_sandesh' then 'Shok Sandesh: ' || new.title
        else 'New event: ' || new.title
      end,
      left(new.description, 220)
    );
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_notify_on_post_publish on public.community_posts;
create trigger trg_notify_on_post_publish
before insert or update on public.community_posts
for each row execute function public.notify_on_post_publish();

-- Enable RLS on all new tables
alter table public.community_posts enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_reads enable row level security;
alter table public.push_tokens enable row level security;

-- community_posts policies
drop policy if exists "posts_select_approved" on public.community_posts;
create policy "posts_select_approved" on public.community_posts
  for select using (
    (status = 'published' and public.is_approved_member())
    or public.has_admin_role(array['owner', 'communications_admin']::admin_role[])
  );

drop policy if exists "posts_write_admin" on public.community_posts;
create policy "posts_write_admin" on public.community_posts
  for all using (
    public.has_admin_role(array['owner', 'communications_admin']::admin_role[])
  )
  with check (
    public.has_admin_role(array['owner', 'communications_admin']::admin_role[])
  );

-- notifications policies
drop policy if exists "notifications_select_approved" on public.notifications;
create policy "notifications_select_approved" on public.notifications
  for select using (public.is_approved_member());

drop policy if exists "notifications_admin_write" on public.notifications;
create policy "notifications_admin_write" on public.notifications
  for all using (
    public.has_admin_role(array['owner', 'communications_admin']::admin_role[])
  )
  with check (
    public.has_admin_role(array['owner', 'communications_admin']::admin_role[])
  );

-- notification_reads policies (self only)
drop policy if exists "notification_reads_self" on public.notification_reads;
create policy "notification_reads_self" on public.notification_reads
  for all using (member_id = public.current_member_id())
  with check (member_id = public.current_member_id());

-- push_tokens policies (self only)
drop policy if exists "push_tokens_self" on public.push_tokens;
create policy "push_tokens_self" on public.push_tokens
  for all using (member_id = public.current_member_id())
  with check (member_id = public.current_member_id());

-- Enable Realtime on community_posts and notifications
do $$
begin
  begin
    alter publication supabase_realtime add table public.community_posts;
  exception when duplicate_object then null; end;
  begin
    alter publication supabase_realtime add table public.notifications;
  exception when duplicate_object then null; end;
end $$;
