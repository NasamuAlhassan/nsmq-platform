-- NSMQ Team Selection Platform — Phase 1 schema
-- Run in Supabase SQL Editor or via supabase db push

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums (as check constraints on text columns per spec)
-- ---------------------------------------------------------------------------

create table public.users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null check (role in ('admin', 'student')),
  email text unique,
  created_at timestamptz not null default now(),
  constraint users_admin_email check (
    (role = 'admin' and email is not null) or (role = 'student')
  )
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  round_type text not null check (
    round_type in ('fundamentals', 'speed_race', 'potd', 'true_false', 'riddles')
  ),
  subject text not null check (
    subject in ('biology', 'chemistry', 'physics', 'maths')
  ),
  body text not null,
  answer text not null,
  accepted_answers jsonb,
  time_limit int not null check (time_limit in (10, 30)),
  clues jsonb,
  image_url text,
  created_at timestamptz not null default now(),
  created_by uuid references public.users (id) on delete set null
);

create table public.contests (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  session_code text unique not null,
  status text not null default 'draft' check (
    status in ('draft', 'published', 'active', 'ended')
  ),
  current_round text check (
    current_round is null or current_round in (
      'fundamentals', 'speed_race', 'potd', 'true_false', 'riddles'
    )
  ),
  current_question_index int not null default 0,
  started_at timestamptz,
  ended_at timestamptz,
  created_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Only one active contest at a time (v1)
create unique index contests_one_active_idx
  on public.contests ((true))
  where status = 'active';

create table public.contest_questions (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references public.contests (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete restrict,
  round_order int not null,
  unique (contest_id, question_id),
  unique (contest_id, round_order)
);

create table public.contest_students (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references public.contests (id) on delete cascade,
  student_id uuid not null references public.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  status text not null default 'waiting' check (
    status in ('waiting', 'active', 'completed')
  ),
  final_score int,
  unique (contest_id, student_id)
);

create table public.responses (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references public.contests (id) on delete cascade,
  student_id uuid not null references public.users (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete restrict,
  answer_given text,
  is_correct boolean,
  score_awarded int,
  clue_index int,
  idempotency_key text unique,
  question_shown_at timestamptz not null,
  answered_at timestamptz,
  response_time_ms int generated always as (
    case
      when answered_at is not null
        then (extract(epoch from (answered_at - question_shown_at)) * 1000)::int
      else null
    end
  ) stored
);

create table public.potd_marks (
  id uuid primary key default gen_random_uuid(),
  response_id uuid not null references public.responses (id) on delete cascade,
  marks int not null check (marks between 0 and 10),
  marked_by uuid references public.users (id) on delete set null,
  marked_at timestamptz not null default now(),
  notes text,
  unique (response_id)
);

-- ---------------------------------------------------------------------------
-- Admin profile sync from Supabase Auth
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, name, role, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    'admin',
    new.email
  )
  on conflict (id) do update
    set email = excluded.email,
        name = excluded.name;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_admin();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.users enable row level security;
alter table public.questions enable row level security;
alter table public.contests enable row level security;
alter table public.contest_questions enable row level security;
alter table public.contest_students enable row level security;
alter table public.responses enable row level security;
alter table public.potd_marks enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users
    where id = auth.uid() and role = 'admin'
  );
$$;

-- users
create policy "Admins manage users"
  on public.users for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Users read own row"
  on public.users for select
  using (id = auth.uid());

-- questions
create policy "Admins full access questions"
  on public.questions for all
  using (public.is_admin())
  with check (public.is_admin());

-- contests
create policy "Admins full access contests"
  on public.contests for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Students read joinable contests"
  on public.contests for select
  using (status in ('published', 'active'));

-- contest_questions
create policy "Admins full access contest_questions"
  on public.contest_questions for all
  using (public.is_admin())
  with check (public.is_admin());

-- contest_students
create policy "Admins full access contest_students"
  on public.contest_students for all
  using (public.is_admin())
  with check (public.is_admin());

-- responses
create policy "Admins full access responses"
  on public.responses for all
  using (public.is_admin())
  with check (public.is_admin());

-- potd_marks
create policy "Admins full access potd_marks"
  on public.potd_marks for all
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Realtime (enable in Supabase Dashboard → Database → Replication)
-- Tables: contests, contest_students
-- ---------------------------------------------------------------------------