-- Jalankan sekali di Supabase (project rapor English) → SQL Editor → Run.
-- Tabel hasil placement test siswa baru.
create table if not exists public.placement_tests (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  student_name   text not null,
  class_name     text not null default '',
  gender         text not null default '' check (gender in ('', 'L', 'P')),
  tester         text not null default '',
  answers        jsonb not null default '{}',
  part_scores    jsonb not null default '[]',
  speaking       jsonb not null default '{}',
  online_score   int not null default 0,
  speaking_score int not null default 0,
  total          int not null default 0,
  level          text not null default '',
  final_level    text not null default '',
  notes          text not null default ''
);
alter table public.placement_tests enable row level security;
drop policy if exists placement_read on public.placement_tests;
create policy placement_read on public.placement_tests for select using (true);
drop policy if exists placement_insert on public.placement_tests;
create policy placement_insert on public.placement_tests for insert with check (true);
grant select, insert on public.placement_tests to anon, authenticated;
notify pgrst, 'reload schema';
