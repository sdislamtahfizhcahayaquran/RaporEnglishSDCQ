-- Jalankan sekali di Supabase → SQL Editor → Run.
-- Menambah kolom level kelompok untuk setiap tutor.
alter table public.tutors add column if not exists level text not null default '';
notify pgrst, 'reload schema';
