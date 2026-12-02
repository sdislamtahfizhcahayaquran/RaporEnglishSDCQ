# RaporEnglishSDCQ

Aplikasi rapor ekskul English Club SD Islam Tahfizh Cahaya Qur'an (jalur Cambridge Young Learners).

- **Peserta dan kehadiran** dibaca dari EkskulSDCQ (English Club), hanya baca.
- **Nilai, tanda tangan, dan status kunci** tersimpan di Supabase project sendiri (`hxzhxqkngrlrnziodpcd`).
- **Predikat A–D untuk CQlass** dihitung dari rata-rata tiga shield (A ≥ 4,0 · B 3,0–3,9 · C 2,0–2,9 · D < 2,0) dan bisa diganti tutor. CQlass membacanya dari view `cqlass_english_grades`.

## Halaman

| Halaman | Isi |
|---|---|
| Students | Input nilai per siswa, tersimpan otomatis |
| Print | Cetak rapor A4, satu halaman per siswa. Ada tanda "DRAFT" sampai term dikunci admin |
| Tutors | Pilihan tanda tangan basah atau digital, plus upload tanda tangan |
| Admin | Login password: buka term (Mid-term / End of semester), tanda tangan kepsek (sudah termasuk cap), kunci term, progres, unduh CSV predikat |

## Setup database (sekali saja)

1. Buka Supabase, lalu **SQL Editor → New query**.
2. Tempel isi `supabase/setup.sql`, ganti teks password admin di baris paling bawah, lalu klik **Run**.

## Deploy

GitHub Pages: **Settings → Pages → Deploy from a branch → `main` / root**.
