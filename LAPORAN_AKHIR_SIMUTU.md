# Laporan Teknis & Implementasi Sistem — SIMUTU Prodi (SPM-Prodi)

## 1. Gambaran Umum Proyek
**SIMUTU Prodi (Sistem Penjaminan Mutu Program Studi)** adalah aplikasi web penjaminan mutu multi-program studi yang dikembangkan dari basis Program Studi S1 Sains Data, **Universitas Sebelas Maret (UNS)**.

Sistem ini menggantikan proses penjaminan mutu manual (pengiriman berkas lewat email/grup chat dan rekapitulasi skor manual di Excel) menjadi satu platform terpadu yang mencakup:
- **Multi-Program Studi (`programstudies`)**: setiap submission terhubung ke satu program studi (`program_study_id`), sehingga sistem dapat menampilkan prodi mana yang sudah dan belum mengumpulkan data. Seluruh program studi saat ini dianggap memiliki daftar kebutuhan data yang sama.
- **Manajemen Akun Terpusat (3 Tab)**: *Semua User* (dengan modal detail, edit inline, soft delete, recovery, dan hapus permanen), *Buat User* (satuan dan bulk CSV), serta *Verifikasi User* (khusus Direktur/Dekan). Fitur *Permohonan Akun* mandiri (`AdminRequestsPanel`) telah dihapus agar pembuatan akun sepenuhnya terkontrol oleh Admin/Direktur.
- **Pengelolaan Master Data & Template Kolom CSV**: kategori data, frekuensi, periode pelaporan, kebutuhan data, dan definisi kolom CSV.
- **Departemen & Penugasan Multi-PIC**: pengelolaan departemen, anggota dosen, dan PIC per kebutuhan data.
- **Pengumpulan Bukti (`Submissions`)**: unggah berkas dengan validasi CSV, batas ukuran 10 MB, tautan bukti eksternal (`proof_link`), kontrol visibilitas (`is_public` / `is_secret`), kolom & filter **Prodi**, serta changelog aktivitas dari `action_logs`.
- **Monitoring Kepatuhan (`Coverage`)**: matriks Prodi × Kebutuhan Data per periode, kartu progres per prodi, daftar "belum mengumpulkan" dengan ekspor CSV, dan tombol kirim pengingat.
- **Scoring Otomatis & Manual (18 Indikator AMI)**: editor rumus Calculated Field berbasis `mathjs`, dukungan input/edit skor manual dengan deskripsi alasan, utas komentar skor, dan timeline riwayat skor.
- **Skrip Seed Excel (`scripts/seed-excel/`)**: parser Python (`openpyxl`) dan loader Bun idempoten untuk memetakan data *Pendataan Rutin* beserta laporan validasi.

---

## 2. Arsitektur & Teknologi

### 2.1 Frontend
- **Framework & Bahasa**: React 19, TypeScript 5.8, Vite 7.
- **Styling & Ikon**: Tailwind CSS 4, Lucide React.
- **Routing & State**: React Router DOM (lazy loading per halaman), TanStack Query (caching & sinkronisasi server state).
- **Form & Validasi**: React Hook Form + Zod (`src/lib/api/schemas/*`).
- **Engine Kalkulasi**: `mathjs` (`src/lib/scoring/formula-engine.ts` dan katalog 18 indikator AMI di `src/lib/scoring/ami-indicators.ts`).
- **Proxy BFF & Fallback Lokal**: Vite BFF plugin (`src/server/bff.ts`) meneruskan request melalui `/api/proxy/*` dengan JWT tersimpan pada HTTP-only cookie (`simutu_session_token`). Untuk endpoint ekstensi yang belum tersedia di backend (`404`/`405`/`501`), `src/server/multiprodi-bff.ts` menyediakan fallback lokal persisten di `.data/multiprodi-store.json`.

### 2.2 Backend & Infrastruktur
- **Endpoint Backend Aktif**: `https://server1.simutu.my.id` (berdasarkan spesifikasi OpenAPI terbaru di `frontend/docs/openapi-server1.json`, total **75 path**).
- **Pola API**: POST-RPC (`operationType`: `CREATE` | `READ` | `UPDATE` | `DELETE`, serta `multipart/form-data` untuk unggah berkas) berbasis ElysiaJS di atas Bun.
- **Basis Data & Sesi**: SQL Server (Prisma ORM) dan Redis (port `6379` untuk OAuth Google, sesi, dan antrean scoring).
- **Keamanan & Autentikasi**: Google OAuth 2.0 (PKCE) via `/accounts/auth/request/google` dan `/accounts/auth/callback/google`, HTTP-only cookie session, serta pratinjau file aman (memblokir MIME berisiko XSS seperti `text/html` dan `image/svg+xml`).
- **Catatan Pemisahan Repo**: Seluruh pengembangan lanjutan dilakukan di sisi frontend, skrip seed, dan dokumentasi tanpa memodifikasi kode di direktori `backend/` (Keputusan K8).

---

## 3. Peran Pengguna & Matriks Hak Akses (RBAC)

Definisi RBAC klien berada di `frontend/src/features/session/rbac.ts`:

| Peran | Hak Akses & Kewenangan |
| --- | --- |
| **Lecturer (Dosen PIC)** | Membaca data referensi; mengunggah & melihat submission sesuai cakupan; membalas komentar skor prodinya; jika berstatus **PIC**, dapat menginput skor manual. |
| **Kaprodi** *(dukungan frontend/spec)* | Membaca & meninjau submission pada prodinya serta mengirim pengingat coverage; tidak mengelola master data maupun input skor manual. |
| **Verificator / Verifier** | Membaca lintas prodi; hak tulis terbatas untuk menginput skor manual berstatus `DRAFT` dan berpartisipasi pada komentar skor; tidak dapat mengubah master data atau memfinalkan skor. |
| **Admin** | Mengelola master data, program studi, keanggotaan prodi, departemen & PIC, akun (buat manual/bulk CSV, edit inline, soft delete, hapus permanen), review submission, scoring otomatis/manual (`FINAL`/override), dan monitoring coverage. |
| **Director / Dekan** | Akses penuh lintas seluruh program studi, termasuk **Verifikasi User** (`approvalprovision`), perubahan role, finalisasi/override skor, serta pengelolaan akun dan master data. |

---

## 4. Rincian Modul & Fitur Sistem

### 4.1 Autentikasi Google OAuth (PKCE)
- Pengguna masuk melalui tombol **Masuk dengan Google** (`/login`) yang meminta URL otorisasi PKCE ke `POST /accounts/auth/request/google` dan menyelesaikan callback di `/accounts/auth/callback/google`.
- Halaman `/contact-admin` hanya berfungsi sebagai informasi penolakan bila akun belum terdaftar/belum diverifikasi; tidak ada lagi panel antrean permohonan akun mandiri di Dashboard maupun halaman Akun.

### 4.2 Manajemen Akun (`/accounts`)
Disusun menjadi **3 tab utama** untuk pengalaman pengelolaan yang ringkas:
1. **Semua User (`list`)**:
   - Menampilkan **Semua User Aktif** yang digabungkan dari `POST /accounts/find` (`search: ""`, `limit: 100`), anggota departemen (`/departments/getalllist` + `/departments/members/getlist`), akun sesi aktif, serta cache lokal (`account-cache.ts`).
   - Dilengkapi pencarian (nama, email, UUID) dan filter berdasarkan role.
   - Setiap baris dapat **diklik langsung** (atau lewat tombol **Cek Detail**) untuk membuka `UserDetailModal` yang menampilkan detail lengkap (`fullname`, `email`, `role`, `sex`, `phone_no`, `address`, status verifikasi, dan UUID).
   - Di dalam `UserDetailModal`, tombol **Edit** mengubah field menjadi input yang dapat diedit langsung lalu disimpan lewat `POST /accounts/editfromadmin`.
   - Tombol **Delete (Soft Delete)** memanggil `POST /accounts/deletefromadmin` (`{ email }`) dan memindahkan akun ke bagian terpisah **Akun Terhapus / Nonaktif (Soft Delete)**.
   - Pada bagian **Akun Terhapus / Nonaktif (Soft Delete)** (dari `POST /accounts/getdeleted/` + cache soft-delete sesi), setiap baris juga dapat diklik untuk membuka modal detail dengan tombol **Aktifkan Kembali (Recovery)** (`POST /accounts/restore` / fallback) dan **Hapus Permanen** (`POST /accounts/purgefromadmin` dengan `{ account_id }`).
2. **Buat User (`create`)**:
   - Formulir pembuatan akun satuan (`POST /accounts/`).
   - **Buat Akun Massal (Bulk CSV)** melalui unggah file `.csv` atau tempel teks CSV dengan format `fullname,email,role,sex,phone_no,address` beserta tombol **Unduh Template CSV**, validasi per baris menggunakan `CreateAccountFormSchema`, dan laporan hasil per baris (`Berhasil` / `Gagal`).
3. **Verifikasi User (`approve`, khusus Direktur/Dekan)**:
   - Persetujuan akun satuan (`POST /accounts/approvalprovision`) dan **Bulk Approve** hingga 50 email sekaligus secara idempoten.

### 4.3 Program Studi (`/programs`)
- Terintegrasi dengan endpoint `server1`:
  - `POST /programstudies/getalllist` — daftar prodi aktif.
  - `POST /programstudies/` — tambah prodi (`name`, `slug`, `sortname`, `level` 2 karakter).
  - `POST /programstudies/edit` — perbarui prodi (`program_study_id`, ...).
  - `POST /programstudies/delete` — soft delete prodi.
  - `POST /programstudies/getdeleted` — daftar prodi terhapus.
  - `POST /programstudies/purge` — hapus permanen prodi.
- Menyediakan pengelolaan **Keanggotaan Prodi** (tambah satuan dan impor massal CSV `email,kode_prodi,nama`).
- Matriks kewajiban kebutuhan data per prodi (`program_requirements`) ditiadakan karena seluruh prodi memiliki daftar kebutuhan data yang sama.

### 4.4 Monitoring Kepatuhan / Coverage (`/coverage`)
- Menggabungkan data `programstudies`, `requirements`, `periods`, dan `submissions` (serta mendukung `POST /coverage` bila tersedia di backend) untuk menampilkan:
  - **Kartu progres per prodi** (jumlah terkumpul / total, persentase, dan ketepatan waktu).
  - **Matriks Prodi × Kebutuhan Data** dengan kode warna status (`belum`, `menunggu_review`, `accept`, `revision`, `reject`, serta label `Terlambat`).
  - **Daftar "Belum Mengumpulkan"** dengan tombol **Ekspor CSV** dan **Kirim Pengingat**.

### 4.5 Master Data Dokumen & Departemen
- Pengelolaan **Kategori Data**, **Frekuensi**, **Periode Pelaporan**, **Kebutuhan Data**, dan **Template Kolom CSV** (`/master/*`).
- Pengelolaan **Departemen**, anggota dosen, dan penugasan **Multi-PIC** (`/departments`).

### 4.6 Pengumpulan Bukti (`Submissions`), Kolom Prodi & Changelog
- **Form Unggah (`/submissions/new`)**: menambahkan pemilih **Program Studi** (otomatis terkunci dengan keterangan `helperText` bila akun hanya terhubung ke 1 prodi) dan mengirim `program_study_id` ke `POST /submissions/` sesuai kontrak `server1`.
- **Daftar Submissions (`/submissions`)**:
  - Menampilkan kolom khusus **Prodi** (badge kode `sortname`/`code`/`slug` + nama prodi, atau `—` untuk data lama tanpa `program_study_id`) di antara *Kebutuhan Data & Berkas* dan *Periode*.
  - Mendukung pengurutan (*sorting*), filter query string (`?program_id=...`), dan pencarian teks berdasarkan nama/kode prodi.
- **Detail Submission (`/submissions/[id]`)**: menampilkan status review, pratinjau file aman, riwayat versi, serta panel **Changelog Submission (`action_logs`)** yang membaca dari `POST /logs/actions/getall` (`table_name: "data_submissions"`, `table_id_related: submission_id`).

### 4.7 Scoring Otomatis, 18 Indikator AMI & Scoring Manual (`/scoring`)
- **Pembaruan Endpoint `server1`**: seluruh panggilan scoring dipindahkan dari `/scoring/scoring/*` ke `/scoring/methods/*` dan `/scoring/results/*` (termasuk `manualinput`, `manualedit`, dan `delete`).
- **Katalog 18 Indikator AMI (`frontend/src/lib/scoring/ami-indicators.ts`)**: mendefinisikan `SCORING_PARAMETERS` untuk jenjang `S1`, `D4`, dan `D3` (provisional), lengkap dengan rumus `mathjs`, label `Provisional` untuk cabang rumus sementara, serta penanda data contoh untuk Dana PkM dan Dana Penelitian (menggantikan nilai `#REF!` dari Excel sumber). Seluruh uji oracle dari Excel lulus di Vitest (`HKI -> 3.5`, `PkM -> 2.2778`, `Penelitian -> 2`, `Dana PkM -> 3.0`, `Dana Penelitian -> 3.2`, `Sitasi -> 4`, `Mhs Penelitian -> 4`, `Mhs PkM -> 4`, `Publikasi -> 4`, `Bukti Sahih #7 -> 3.6`).
- **Scoring Manual (`ManualScoringModal.tsx`)**: mendukung input/edit skor manual (`0–4`) ke `POST /scoring/results/manualinput` / `/scoring/results/manualedit` dengan field **Deskripsi / Alasan Scoring Manual** wajib, badge sumber (`AUTO`/`MANUAL`/`OVERRIDE`), status (`DRAFT`/`FINAL`), tampilan berdampingan skor otomatis vs skor final, filter prodi, dan ringkasan agregat Lv2.
- **Utas Komentar & Riwayat Skor (`ScoringThreadPanel.tsx`)**: diskusi berbalas (`CATATAN` | `PERTANYAAN` | `KEPUTUSAN`) dengan hapus lunak serta timeline riwayat skor append-only.

### 4.8 Skrip Seed Excel (`scripts/seed-excel/`)
- `parse_excel.py` (Python + `openpyxl`): mengurai workbook *Pendataan Rutin* menjadi JSON + laporan validasi (normalisasi slug kolom, penghindaran bentrok simbol `mathjs` dengan akhiran `_val`, inferensi tipe kolom heuristik, deteksi `DOKUMEN` vs `CSV`, penambahan kategori ke-18 *Bukti Keberdampakan*).
- `load_seed.ts` (Bun): loader idempoten dengan kunci alami `category.slug` + `requirement.name`.

---

## 5. Hasil Pengujian & Verifikasi Sistem Terkini

| Pemeriksaan | Cakupan | Hasil |
| --- | --- | --- |
| **Unit, Contract & UI Test** (`vitest run`) | **9 file tes** (`api-client`, `schemas`, `scoring-formula`, `submissions-v2`, `rbac-forms`, `shared-architecture`, `contact-admin`, `multiprodi-ami`, `accounts-page`) | **Lolos — 52/52 tes lulus** |
| **Production Build** (`vite build`) | Kompilasi seluruh modul aplikasi ke `dist/` | **Lolos — 2876 modul terkompilasi** |
| **Syntax Check Python** (`py_compile`) | `scripts/seed-excel/parse_excel.py` | **Lolos** |
| **Integritas Backend** (`git status --short backend`) | Memastikan tidak ada perubahan lokal di direktori backend | **Bersih (0 perubahan)** |
| **TypeScript Typecheck** (`tsc --noEmit`) | File baru & yang dimodifikasi (`accounts/page.tsx`, `UserDetailModal.tsx`, `coverage/page.tsx`, `submissions/*`, `multiprodi-bff.ts`) | **Bersih pada perubahan baru** *(tersisa error lama di komponen non-aktif `AccountDetailPanel.tsx` & `EditAccountModal.tsx`)* |

---

## 6. Catatan Teknis & Rekomendasi Tindak Lanjut
1. **Service Redis di `server1.simutu.my.id`**: saat pengujian terjadi error `connect ECONNREFUSED 127.0.0.1:6379` dari backend `server1`. Pastikan service Redis berjalan pada host `server1`.
2. **Kebutuhan Penyempurnaan Backend `server1`** (tercatat lengkap di `frontend/docs/BACKEND-GAP-CHECKLIST.md` & `frontend/docs/API-INVENTORY.md`):
   - Filter `program_study_id` pada `POST /submissions/getalllist` dan `POST /submissions/history`.
   - Field `description` pada `POST /scoring/results/manualinput` & `/manualedit`.
   - Endpoint `POST /accounts/restore` untuk mengaktifkan kembali akun soft delete.
   - Endpoint agregasi `/coverage` (`vw_program_coverage`) dan endpoint komentar skor/notifikasi pengingat.
3. **Konfigurasi ESLint v9**: `npm run lint` memerlukan migrasi dari `.eslintrc.json` ke flat config `eslint.config.js`.
4. **Pembersihan Komponen Lama**: `AccountDetailPanel.tsx` dan `EditAccountModal.tsx` dapat dibersihkan bila sudah tidak digunakan setelah digantikan oleh `UserDetailModal.tsx`.
5. **File Excel Sumber**: skrip `scripts/seed-excel/parse_excel.py` siap dijalankan segera setelah file `.xlsx` *Pendataan Rutin* tersedia di repositori.

---

## 7. Daftar Artefak Dokumentasi Terkait
- `Implementation Plan SIMUTU — Multi-Prodi, Seed Excel, Skoring AMI & Miniworld.md` — Rencana implementasi menyeluruh Fase 0–7.
- `frontend/docs/openapi-server1.json` — Spesifikasi OpenAPI terbaru dari `https://server1.simutu.my.id/openapi/json` (75 endpoint).
- `frontend/docs/openapi-backend-v3-multiprodi.json` — Kontrak OpenAPI 3.1.0 draf ekstensi Multi-Prodi, Skoring Manual, Komentar & Riwayat.
- `frontend/docs/BACKEND-MULTIPRODI-SPEC.md` — Spesifikasi skema Prisma (`simutu_sys` & `simutu_miniworld`), migrasi, view T-SQL, trigger, dan ETL.
- `frontend/docs/API-INVENTORY.md` — Pemisahan daftar API yang sudah ada vs belum ada di backend.
- `frontend/docs/BACKEND-GAP-CHECKLIST.md` — Checklist kekurangan backend (skema, endpoint, RBAC, ETL, bug eksisting).
- `frontend/docs/permintaan-ke-backend.md` — Catatan temuan gap dan permintaan perubahan ke pemilik backend.
- `frontend/docs/TestScript_Frontend_SIMUTU.xlsx` — Test Script Positif & Negatif.
