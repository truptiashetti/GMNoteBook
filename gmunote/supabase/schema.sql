-- =====================================================================
-- GMNoteBook — Full database schema (Supabase / PostgreSQL)
-- Run this in your Supabase project: SQL Editor → New query → paste → Run
-- Idempotent: safe to re-run. All tables protected by Row Level Security.
-- =====================================================================

-- 1. PROFILES ----------------------------------------------------------
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  full_name     text,
  phone         text,
  college       text,
  department    text,
  program       text,
  semester      text,
  usn           text,
  email         text,
  gender        text check (gender in ('male','female')) default 'female',
  avatar_url    text,
  xp            integer not null default 0,
  streak_days   integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists profiles_email_idx on public.profiles (lower(email));

-- 2. NOTES -------------------------------------------------------------
create table if not exists public.notes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  title       text not null default 'Untitled document',
  subject     text not null default 'Other',
  tags        text[] not null default '{}',
  html        text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists notes_user_idx on public.notes(user_id, updated_at desc);

-- 3. PLANNER TASKS -----------------------------------------------------
create table if not exists public.tasks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  title      text not null,
  subject    text not null default 'General',
  due_date   date not null default current_date,
  priority   text not null default 'med' check (priority in ('low','med','high')),
  reminder   boolean not null default true,
  done       boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists tasks_user_idx on public.tasks(user_id, due_date);

-- 4. EXAMS -------------------------------------------------------------
create table if not exists public.exams (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null,
  exam_date  date not null,
  created_at timestamptz not null default now()
);
create index if not exists exams_user_idx on public.exams(user_id, exam_date);

-- 5. QUIZ ATTEMPTS -----------------------------------------------------
create table if not exists public.quiz_attempts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  topic        text not null,
  score        integer not null,
  total        integer not null,
  level        text,
  details      jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index if not exists quiz_attempts_user_idx on public.quiz_attempts(user_id, created_at desc);

-- 6. MOCK INTERVIEWS ---------------------------------------------------
create table if not exists public.mock_interviews (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  track       text not null,
  score       integer not null,
  questions   integer not null default 0,
  answers     jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists interviews_user_idx on public.mock_interviews(user_id, created_at desc);

-- 7. RESUMES (one row per user) ----------------------------------------
create table if not exists public.resumes (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  full_name    text not null default '',
  title        text not null default '',
  email        text not null default '',
  phone        text not null default '',
  summary      text not null default '',
  skills       jsonb not null default '[]'::jsonb,
  experiences  jsonb not null default '[]'::jsonb,
  projects     jsonb not null default '[]'::jsonb,
  certificates jsonb not null default '[]'::jsonb,
  achievements jsonb not null default '[]'::jsonb,
  updated_at   timestamptz not null default now()
);

-- 8. SKILL LEVELS ------------------------------------------------------
create table if not exists public.user_skills (
  user_id    uuid not null references auth.users(id) on delete cascade,
  skill      text not null,
  level      smallint not null default 0 check (level between 0 and 5),
  updated_at timestamptz not null default now(),
  primary key (user_id, skill)
);

-- 9. RESOURCES ---------------------------------------------------------
create table if not exists public.resources (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  type        text not null check (type in ('PDF','Video','eBook','Article')),
  title       text not null,
  author      text not null default 'You',
  tag         text not null default 'Uploaded',
  size        text,
  url         text,
  key_points  jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists resources_user_idx on public.resources(user_id, created_at desc);

-- 10. CHAT MESSAGES ----------------------------------------------------
create table if not exists public.chat_messages (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       text not null check (role in ('user','ai')),
  text       text not null,
  mode       text,
  created_at timestamptz not null default now()
);
create index if not exists chat_user_idx on public.chat_messages(user_id, created_at);

-- 11. SHARED NOTES (collaboration) -------------------------------------
create table if not exists public.shared_notes (
  id            uuid primary key default gen_random_uuid(),
  note_id       uuid not null references public.notes(id) on delete cascade,
  sender_id     uuid not null references auth.users(id)   on delete cascade,
  recipient_id  uuid not null references auth.users(id)   on delete cascade,
  message       text not null default '',
  read          boolean not null default false,
  created_at    timestamptz not null default now()
);
create index if not exists shared_notes_recipient_idx on public.shared_notes(recipient_id, created_at desc);
create index if not exists shared_notes_sender_idx    on public.shared_notes(sender_id, created_at desc);

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
alter table public.profiles        enable row level security;
alter table public.notes           enable row level security;
alter table public.tasks           enable row level security;
alter table public.exams           enable row level security;
alter table public.quiz_attempts   enable row level security;
alter table public.mock_interviews enable row level security;
alter table public.resumes         enable row level security;
alter table public.user_skills     enable row level security;
alter table public.resources       enable row level security;
alter table public.chat_messages   enable row level security;
alter table public.shared_notes    enable row level security;

-- Owner-only policies (idempotent via duplicate_object catch)
do $$ begin
  create policy "profiles select own" on public.profiles for select using (auth.uid() = id);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "profiles insert own" on public.profiles for insert with check (auth.uid() = id);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "profiles update own" on public.profiles for update using (auth.uid() = id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "notes all own" on public.notes
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

-- Recipients can SELECT notes that have been shared with them
do $$ begin
  create policy "notes select if shared with me" on public.notes for select
    using (exists (
      select 1 from public.shared_notes s
      where s.note_id = notes.id and s.recipient_id = auth.uid()
    ));
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "tasks all own" on public.tasks
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "exams all own" on public.exams
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "quiz all own" on public.quiz_attempts
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "interviews all own" on public.mock_interviews
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "resumes all own" on public.resumes
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "skills all own" on public.user_skills
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "resources all own" on public.resources
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "chat all own" on public.chat_messages
    for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

-- Shared-notes policies
do $$ begin
  create policy "shared insert by sender" on public.shared_notes for insert
    with check (
      auth.uid() = sender_id
      and exists (
        select 1 from public.notes n where n.id = shared_notes.note_id and n.user_id = auth.uid()
      )
    );
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "shared select party" on public.shared_notes for select
    using (auth.uid() = sender_id or auth.uid() = recipient_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "shared update recipient" on public.shared_notes for update
    using (auth.uid() = recipient_id) with check (auth.uid() = recipient_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "shared delete party" on public.shared_notes for delete
    using (auth.uid() = sender_id or auth.uid() = recipient_id);
exception when duplicate_object then null; end $$;

-- =====================================================================
-- FUNCTIONS
-- =====================================================================

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone, college, department, program, semester, usn)
  values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.raw_user_meta_data ->> 'college', ''),
    coalesce(new.raw_user_meta_data ->> 'department', ''),
    coalesce(new.raw_user_meta_data ->> 'program', ''),
    coalesce(new.raw_user_meta_data ->> 'semester', ''),
    coalesce(new.raw_user_meta_data ->> 'usn', '')
  )
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- Look up a user by email (privacy-safe — returns id + full_name only)
create or replace function public.find_user_by_email(_email text)
returns table (id uuid, full_name text)
language sql stable security definer set search_path = public as $$
  select p.id, coalesce(p.full_name, '') as full_name
  from public.profiles p
  where lower(p.email) = lower(_email)
    and auth.uid() is not null
    and p.id <> auth.uid()
  limit 1;
$$;
revoke all on function public.find_user_by_email(text) from public;
grant execute on function public.find_user_by_email(text) to authenticated;

-- List the current user's collaborators (people they've shared with or who shared with them)
create or replace function public.list_my_collaborators()
returns table (id uuid, full_name text, email text, last_at timestamptz)
language sql stable security definer set search_path = public as $$
  with parties as (
    select recipient_id as uid, max(created_at) as last_at
      from public.shared_notes where sender_id = auth.uid() group by recipient_id
    union
    select sender_id as uid, max(created_at) as last_at
      from public.shared_notes where recipient_id = auth.uid() group by sender_id
  ),
  agg as (select uid, max(last_at) as last_at from parties group by uid)
  select p.id, coalesce(p.full_name,'') as full_name, coalesce(p.email,'') as email, a.last_at
  from agg a join public.profiles p on p.id = a.uid
  order by a.last_at desc
  limit 20;
$$;
revoke all on function public.list_my_collaborators() from public;
grant execute on function public.list_my_collaborators() to authenticated;

-- =====================================================================
-- REALTIME (so the Notifications badge updates live)
-- =====================================================================
do $$ begin
  alter publication supabase_realtime add table public.shared_notes;
exception when duplicate_object then null; end $$;

-- =====================================================================
-- STORAGE (Auto-create notes bucket and policies)
-- =====================================================================
insert into storage.buckets (id, name, public) 
values ('notes', 'notes', true) 
on conflict (id) do nothing;

do $$ begin
  create policy "Public Access" on storage.objects for select using ( bucket_id = 'notes' );
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "Auth Insert" on storage.objects for insert with check ( bucket_id = 'notes' and auth.role() = 'authenticated' );
exception when duplicate_object then null; end $$;

-- Done. Backend is ready 🎉
