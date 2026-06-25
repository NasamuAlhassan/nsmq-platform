-- NSMQ Platform — security hardening
-- Run after 002_student_auth.sql in the Supabase SQL Editor.
--
-- Why: the original handle_new_user() defaulted any auth user created without
-- role metadata to 'admin'. That is a privilege-escalation footgun. Admin and
-- student creation both set role explicitly, so the safe default is 'student'.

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
  -- Least privilege by default. Unknown/missing role becomes 'student'.
  user_role := coalesce(new.raw_user_meta_data ->> 'role', 'student');
  if user_role not in ('admin', 'student') then
    user_role := 'student';
  end if;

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
