-- ============================================================
-- ALGO SCIENCE LAB - VLSI LMS SUPABASE SCHEMA
-- Full Auth, Profiles, Cloud LMS State, Live Classroom, Chat & WebRTC
-- ============================================================

-- Extensions
create extension if not exists "pgcrypto";

-- 1. User Profiles (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  name text not null default '',
  role text not null default 'student' check (role in ('admin', 'student', 'instructor')),
  phone text default '',
  institution text default '',
  background text default '',
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Unified Cloud LMS State (courses, modules, lessons, batches, enrollments,
--    quizzes, assignments, orders, coupons, certificates, announcements, tickets,
--    reviews, resources, audit_logs, live_classes, settings)
create table if not exists public.lms_state (
  id text primary key default 'primary',
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now(),
  updated_by uuid references auth.users(id) on delete set null
);

-- 3. Normalized Live Class Chat Messages (Supabase Realtime enabled)
create table if not exists public.live_chat_messages (
  id text primary key,
  room_id text not null,
  sender_id text not null,
  sender_name text not null,
  sender_role text not null default 'student',
  message text not null,
  created_at timestamptz default now()
);

-- 4. Normalized Live Class Polls & Votes
create table if not exists public.live_polls (
  id text primary key,
  room_id text not null,
  question text not null,
  options jsonb not null default '[]'::jsonb,
  created_by text,
  created_at timestamptz default now()
);

-- 5. Normalized Live Class Q&A Items
create table if not exists public.live_qa_items (
  id text primary key,
  room_id text not null,
  author text not null,
  question text not null,
  answered boolean not null default false,
  created_at timestamptz default now()
);

-- 6. Normalized Live Class Feedback
create table if not exists public.live_feedback (
  id text primary key,
  room_id text not null,
  student_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text default '',
  created_at timestamptz default now()
);

-- 7. WebRTC Signaling Messages (fallback/persistent log alongside Realtime Broadcast)
create table if not exists public.webrtc_signals (
  id uuid primary key default gen_random_uuid(),
  room_id text not null,
  sender_id text not null,
  target_id text,
  signal_type text not null,
  payload jsonb not null,
  created_at timestamptz default now()
);

-- 8. Trigger to auto-create profile row when a new Auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, role, phone, institution, background)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'student'),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.raw_user_meta_data->>'institution', ''),
    coalesce(new.raw_user_meta_data->>'background', '')
  )
  on conflict (id) do update set
    name = excluded.name,
    role = excluded.role,
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 9. Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.lms_state enable row level security;
alter table public.live_chat_messages enable row level security;
alter table public.live_polls enable row level security;
alter table public.live_qa_items enable row level security;
alter table public.live_feedback enable row level security;
alter table public.webrtc_signals enable row level security;

-- Helper: check if current user is admin
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Profiles policies
drop policy if exists "profiles_select_all_auth" on public.profiles;
create policy "profiles_select_all_auth"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self"
  on public.profiles for insert
  with check (auth.uid() = id);

-- lms_state policies (public catalog read, authenticated write so students can enroll/submit/review and admins manage everything)
drop policy if exists "lms_state_read_all" on public.lms_state;
create policy "lms_state_read_all"
  on public.lms_state for select
  using (true);

drop policy if exists "lms_state_write_auth" on public.lms_state;
create policy "lms_state_write_auth"
  on public.lms_state for insert
  with check (auth.role() = 'authenticated');

drop policy if exists "lms_state_update_auth" on public.lms_state;
create policy "lms_state_update_auth"
  on public.lms_state for update
  using (auth.role() = 'authenticated');

-- Live classroom policies (authenticated users)
drop policy if exists "live_chat_all" on public.live_chat_messages;
create policy "live_chat_all"
  on public.live_chat_messages for all
  using (true) with check (true);

drop policy if exists "live_polls_all" on public.live_polls;
create policy "live_polls_all"
  on public.live_polls for all
  using (true) with check (true);

drop policy if exists "live_qa_all" on public.live_qa_items;
create policy "live_qa_all"
  on public.live_qa_items for all
  using (true) with check (true);

drop policy if exists "live_feedback_all" on public.live_feedback;
create policy "live_feedback_all"
  on public.live_feedback for all
  using (true) with check (true);

drop policy if exists "webrtc_signals_all" on public.webrtc_signals;
create policy "webrtc_signals_all"
  on public.webrtc_signals for all
  using (true) with check (true);

-- Seed initial empty lms_state row if missing
insert into public.lms_state (id, payload)
values ('primary', '{}'::jsonb)
on conflict (id) do nothing;

-- Enable Supabase Realtime for live classroom tables
do $$
begin
  alter publication supabase_realtime add table public.lms_state;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.live_chat_messages;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.live_polls;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.live_qa_items;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.live_feedback;
exception when duplicate_object then null;
end $$;
