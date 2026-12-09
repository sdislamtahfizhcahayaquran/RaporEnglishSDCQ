-- =====================================================================
-- RaporEnglishSDCQ — database setup
-- Jalankan sekali di Supabase: SQL Editor → New query → tempel → Run.
-- Aman dijalankan ulang.
--
-- PENTING: sebelum Run, ganti teks password admin di baris paling
-- bawah file ini (yang ditandai >>> <<<) dengan password pilihan Anda.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- Tabel ----------
create table if not exists public.terms (
  id            text primary key,              -- contoh: 2026/2027-1-END
  academic_year text not null,
  semester      int  not null check (semester in (1, 2)),
  period        text not null check (period in ('MID', 'END')),
  report_date   text not null default '',
  locked        boolean not null default false,
  locked_at     timestamptz,
  created_at    timestamptz not null default now(),
  unique (academic_year, semester, period)
);

create table if not exists public.app_settings (
  id                  int primary key default 1 check (id = 1),
  active_term         text references public.terms(id),
  principal_name      text not null default '',
  principal_signature text not null default '',   -- gambar (data URL), sudah termasuk cap
  updated_at          timestamptz not null default now()
);

create table if not exists public.tutors (
  name       text primary key,
  sign_mode  text not null default 'wet' check (sign_mode in ('wet', 'digital')),
  signature  text not null default '',            -- gambar (data URL)
  updated_at timestamptz not null default now()
);

create table if not exists public.reports (
  term_id        text not null references public.terms(id),
  student_id     text not null,                   -- id siswa di CQlass / EkskulSDCQ
  student_name   text not null,
  tutor_name     text not null default '',
  assignment_id  text not null default '',
  gender         text not null default '' check (gender in ('', 'L', 'P')),
  class_name     text not null default '',
  level          text not null default 'starter',
  attendance     int,
  meetings       int,
  shields        jsonb not null default '{"listening":0,"readwrite":0,"speaking":0}',
  checkpoint     numeric,
  final_test     numeric,
  attributes     jsonb not null default '{}',
  readiness      text not null default '',
  strengths      int[] not null default '{}',
  next_steps     int[] not null default '{}',
  comment        text not null default '',
  grade_auto     text not null default '' check (grade_auto in ('', 'A', 'B', 'C', 'D')),
  grade_override text not null default '' check (grade_override in ('', 'A', 'B', 'C', 'D')),
  grade          text not null default '' check (grade in ('', 'A', 'B', 'C', 'D')),
  updated_at     timestamptz not null default now(),
  primary key (term_id, student_id)
);

create table if not exists public.admin_secret (
  id        int primary key default 1 check (id = 1),
  pass_hash text not null
);

-- Predikat A–D untuk CQlass (rapor IKM baris English Club).
create or replace view public.cqlass_english_grades
with (security_invoker = true) as
  select t.academic_year, t.semester, t.period, t.locked,
         r.student_id, r.student_name, r.grade
  from public.reports r join public.terms t on t.id = r.term_id;

-- ---------- Updated_at otomatis ----------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;

drop trigger if exists reports_touch on public.reports;
create trigger reports_touch before update on public.reports
  for each row execute function public.touch_updated_at();
-- Level kelompok per tutor (satu tutor = satu level).
alter table public.tutors add column if not exists level text not null default '';
-- Komentar versi Bahasa Indonesia (kosong = terjemahan otomatis).
alter table public.reports add column if not exists comment_id text not null default '';

drop trigger if exists tutors_touch on public.tutors;
create trigger tutors_touch before update on public.tutors
  for each row execute function public.touch_updated_at();

-- ---------- Aturan akses ----------
create or replace function public.is_term_locked(p_term text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select locked from public.terms where id = p_term), false)
$$;

alter table public.terms        enable row level security;
alter table public.app_settings enable row level security;
alter table public.tutors       enable row level security;
alter table public.reports      enable row level security;
alter table public.admin_secret enable row level security;   -- tanpa policy = tertutup

drop policy if exists terms_read on public.terms;
create policy terms_read on public.terms for select using (true);

drop policy if exists settings_read on public.app_settings;
create policy settings_read on public.app_settings for select using (true);

drop policy if exists tutors_read on public.tutors;
create policy tutors_read on public.tutors for select using (true);
drop policy if exists tutors_insert on public.tutors;
create policy tutors_insert on public.tutors for insert with check (true);
drop policy if exists tutors_update on public.tutors;
create policy tutors_update on public.tutors for update using (true) with check (true);

drop policy if exists reports_read on public.reports;
create policy reports_read on public.reports for select using (true);
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert
  with check (not public.is_term_locked(term_id));
drop policy if exists reports_update on public.reports;
create policy reports_update on public.reports for update
  using (not public.is_term_locked(term_id))
  with check (not public.is_term_locked(term_id));

revoke all on public.admin_secret from anon, authenticated;
grant select on public.terms, public.app_settings, public.cqlass_english_grades to anon, authenticated;
grant select, insert, update on public.tutors, public.reports to anon, authenticated;

-- ---------- Fungsi admin (dicek dengan password) ----------
create or replace function public.admin_ok(p_password text) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from public.admin_secret
                 where pass_hash = extensions.crypt(p_password, pass_hash))
$$;

create or replace function public.admin_login(p_password text) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select public.admin_ok(p_password)
$$;

create or replace function public.admin_save_settings(
  p_password text, p_principal_name text, p_principal_signature text
) returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.admin_ok(p_password) then raise exception 'Wrong admin password'; end if;
  update public.app_settings
     set principal_name = coalesce(p_principal_name, principal_name),
         principal_signature = coalesce(p_principal_signature, principal_signature),
         updated_at = now()
   where id = 1;
end $$;

create or replace function public.admin_open_term(
  p_password text, p_academic_year text, p_semester int, p_period text, p_report_date text
) returns text language plpgsql security definer set search_path = public, extensions as $$
declare v_id text := p_academic_year || '-' || p_semester || '-' || p_period;
begin
  if not public.admin_ok(p_password) then raise exception 'Wrong admin password'; end if;
  insert into public.terms (id, academic_year, semester, period, report_date)
  values (v_id, p_academic_year, p_semester, p_period, coalesce(p_report_date, ''))
  on conflict (id) do update set report_date = excluded.report_date;
  update public.app_settings set active_term = v_id, updated_at = now() where id = 1;
  return v_id;
end $$;

create or replace function public.admin_set_lock(p_password text, p_term text, p_locked boolean)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.admin_ok(p_password) then raise exception 'Wrong admin password'; end if;
  update public.terms
     set locked = p_locked, locked_at = case when p_locked then now() else null end
   where id = p_term;
end $$;

create or replace function public.admin_change_password(p_old text, p_new text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.admin_ok(p_old) then raise exception 'Wrong admin password'; end if;
  if length(coalesce(p_new, '')) < 6 then raise exception 'Password must be at least 6 characters'; end if;
  update public.admin_secret set pass_hash = extensions.crypt(p_new, extensions.gen_salt('bf')) where id = 1;
end $$;

revoke all on function public.admin_ok(text) from public, anon, authenticated;
grant execute on function public.admin_login(text) to anon, authenticated;
grant execute on function public.admin_save_settings(text, text, text) to anon, authenticated;
grant execute on function public.admin_open_term(text, text, int, text, text) to anon, authenticated;
grant execute on function public.admin_set_lock(text, text, boolean) to anon, authenticated;
grant execute on function public.admin_change_password(text, text) to anon, authenticated;

-- ---------- Data awal ----------
insert into public.terms (id, academic_year, semester, period)
values ('2026/2027-1-END', '2026/2027', 1, 'END')
on conflict (id) do nothing;

insert into public.app_settings (id, active_term) values (1, '2026/2027-1-END')
on conflict (id) do nothing;

-- >>> GANTI password admin di baris ini sebelum Run <<<
insert into public.admin_secret (id, pass_hash)
values (1, extensions.crypt('GANTI_PASSWORD_ADMIN', extensions.gen_salt('bf')))
on conflict (id) do nothing;

-- Placement test siswa baru (lihat juga update-placement.sql).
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
