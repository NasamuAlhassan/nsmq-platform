-- NSMQ Platform — Student accounts + flexible auth trigger
-- Run after 001_initial_schema.sql in Supabase SQL Editor

alter table public.users
  add column if not exists username text unique;

alter table public.users drop constraint if exists users_admin_email;

alter table public.users add constraint users_role_fields check (
  (role = 'admin' and email is not null)
  or (role = 'student' and username is not null)
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_role text;
  user_username text;
begin
  user_role := coalesce(new.raw_user_meta_data ->> 'role', 'admin');
  user_username := new.raw_user_meta_data ->> 'username';

  insert into public.users (id, name, role, email, username)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    user_role,
    case when user_role = 'admin' then new.email else null end,
    case when user_role = 'student' then user_username else null end
  )
  on conflict (id) do update
    set email = excluded.email,
        name = excluded.name,
        role = excluded.role,
        username = excluded.username;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();