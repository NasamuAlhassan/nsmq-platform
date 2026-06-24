-- Optional demo data for Phase 1 student flow testing
-- Run after 001_initial_schema.sql

insert into contests (title, session_code, status)
values ('Phase 1 Trial Session', 'DEMO01', 'published')
on conflict (session_code) do nothing;