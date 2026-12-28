# Finhab

PWA pencatat keuangan: transaksi, budget, dashboard, target tabungan. Tanpa build step.

## Coba di laptop (mode demo)

    python -m http.server 5188 --bind 127.0.0.1 --directory "D:/Python Learn/finhab"

Lalu buka http://localhost:5188

## Setup Supabase

1. Buka supabase.com, buat akun, lalu **New project** (paket Free). Region: Singapore atau Tokyo.
2. Menu **SQL Editor**, tempel seluruh isi `supabase/schema.sql`, klik **Run**. Harus muncul "Success".
3. Salin **Project URL** dan **anon / publishable key** (Project Settings > API) ke `config.js`.
   Key ini memang boleh terlihat publik; data dilindungi Row Level Security.
   **Jangan pernah** memakai `service_role` / secret key.
4. **Authentication > URL Configuration**: isi Site URL dan Redirect URLs dengan alamat aplikasi
   (saat tes: `http://localhost:5188`, setelah online: alamat GitHub Pages).
5. Email bawaan Supabase sangat dibatasi (hanya untuk uji coba). Sebelum dibuka untuk umum,
   pasang SMTP sendiri di Authentication, atau matikan "Confirm email" selama uji coba.

## Wajib dites setelah tersambung

- [ ] Daftar, masuk, keluar, lupa kata sandi
- [ ] Dua akun berbeda tidak bisa melihat data satu sama lain
- [ ] Mata uang terkunci setelah ada transaksi
- [ ] Hapus akun menghilangkan semua data

## Sebelum online

- Isi email kontak di `privacy.html`.
- Upload **hanya isi folder `finhab`** ke repository GitHub baru, lalu aktifkan GitHub Pages.
- Di HP: buka alamatnya, lalu "Tambahkan ke layar utama".
