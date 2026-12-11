# Laporan Teknis & Implementasi Sistem — SIMUTU Prodi (SPM-Prodi)

## 1. Gambaran Umum Proyek
**SIMUTU Prodi (Sistem Penjaminan Mutu Program Studi)** adalah aplikasi web penjaminan mutu untuk **Program Studi S1 Sains Data, Fakultas Teknologi Informasi dan Sains Data (FATISDA), Universitas Sebelas Maret (UNS)**.

Sistem ini dibangun untuk menggantikan proses penjaminan mutu manual (pengiriman berkas melalui email/grup chat dan rekapitulasi skor manual di Excel) menjadi satu platform terpadu yang mencakup:
- Pengelolaan master data dokumen mutu dan definisi skema kolom CSV.
- Pengelolaan departemen dan penugasan dosen penanggung jawab (**PIC**).
- Pengumpulan bukti mutu (**Submissions**) beserta validasi struktur CSV, batas ukuran file, tautan bukti eksternal (`proof_link`), serta kontrol visibilitas (`is_public` dan `is_secret`).
- Peninjauan status pengajuan (`hold`, `accept`, `reject`, `revision`) disertai pelacakan riwayat versi.
- Perhitungan skor mutu otomatis menggunakan fitur **Calculated Field (`mathjs` standar)**.

---

## 2. Arsitektur & Teknologi

### 2.1 Frontend
- **Framework & Bahasa**: React 19, TypeScript 5.8, Vite 7.
- **Styling & Ikon**: Tailwind CSS 4, Lucide React.
- **Routing & State**: React Router DOM (dengan lazy loading per halaman), TanStack Query (caching & sinkronisasi data server).
- **Form & Validasi**: React Hook Form + Zod.
- **Engine Kalkulasi**: `mathjs` (parsing AST, validasi fungsi/variabel, dan simulasi formula di sisi klien).

### 2.2 Backend & Infrastruktur
- **API & Runtime**: REST API berpola **POST-RPC** (`operationType`: `CREATE` | `READ` | `UPDATE` | `DELETE`, serta `multipart/form-data` untuk unggah berkas) berbasis ElysiaJS di atas Bun.
- **Basis Data & Sesi**: SQL Server (melalui Prisma ORM) dan Redis untuk penyimpanan sesi.
- **Kontrak API**: Terdokumentasi pada spesifikasi OpenAPI 3.1.2 (`frontend/docs/openapi-backend.json`).
- **Keamanan Transport & Sesi**: Seluruh request frontend melewati proxy `/api/proxy/*` dengan token JWT tersimpan dalam HTTP-only cookie, serta autentikasi Google OAuth 2.0 (PKCE).

---

## 3. Peran Pengguna & Matriks Hak Akses (RBAC)

Sistem membagi hak akses ke dalam 4 peran:

| Peran | Hak Akses & Kewenangan |
| --- | --- |
| **Lecturer (Dosen PIC)** | Membaca & mencari seluruh data referensi (departemen, periode, frekuensi, kategori, kebutuhan data, daftar user); melakukan CRUD submission serta memicu/membatalkan kalkulasi skor khusus kebutuhan data yang menjadi PIC departemen aktifnya; mengelola profil akun sendiri. |
| **Verificator** | Bersifat **Read-Only** — hanya dapat melihat seluruh data pemantauan, submission, dokumen, dan hasil scoring tanpa aksi tulis/mutasi. |
| **Admin** | Mengelola seluruh master data, departemen & penugasan PIC, akun (satuan & bulk CSV), antrean review submission, metode & kalkulasi scoring, serta notifikasi (kecuali approval provision dan perubahan role). |
| **Director (Kaprodi/Direktur)** | Memiliki akses penuh terhadap seluruh fitur manajemen, peninjauan, scoring, dan pemantauan mutu program studi. |

---

## 4. Rincian Modul & Fitur Sistem

### 4.1 Autentikasi Google OAuth (PKCE) & Akun Belum Terdaftar
- Pengguna masuk melalui tombol **Masuk dengan Google** (`/login`) yang meminta URL otorisasi PKCE (`POST /accounts/auth/request/google`) dan menyelesaikan callback di `/accounts/auth/callback/google`.
- Apabila akun Google pengguna belum terdaftar di database (`403`), sistem mengarahkan ke halaman `/contact-admin` yang menampilkan pesan penolakan yang jelas beserta kontak resmi Program Studi Sains Data FATISDA UNS.

### 4.2 Manajemen Akun & Pencarian User
- Mendukung tambah akun satuan, edit profil/NIP (opsional 18 karakter), nonaktifkan akun, dan pencarian akun berdasarkan Nama/NIP (`POST /accounts/find`) yang mengirimkan UUID ke endpoint terkait.
- Mendukung **Bulk Create Akun melalui CSV** yang memvalidasi kesesuaian header dan isi baris terhadap template sebelum dikirim.

### 4.3 Master Data Dokumen & Template Kolom CSV
- Pengelolaan **Kategori Data**, **Frekuensi** (preset bulanan, kuartalan, semester, tahunan), **Periode Pelaporan** (pembuatan multi-periode otomatis sesuai rentang dan frekuensi), serta **Kebutuhan Data**.
- Pada detail **Kebutuhan Data**, Admin mendefinisikan **Template Kolom CSV** (nama kolom yang valid sebagai simbol `mathjs` dan tipe data `string`, `number`, atau `boolean`), dengan deteksi otomatis beragam pemisah CSV (koma `,`, titik koma `;`, atau tab `\t`).

### 4.4 Departemen & Penugasan Multi-PIC
- Pengelolaan daftar departemen, penambahan dan pengeditan anggota dosen (otomatis menyaring dosen yang belum terdaftar pada departemen tersebut), serta penetapan atau pencopotan **multi-PIC** per kebutuhan data.

### 4.5 Pengumpulan Bukti (`Submissions`)
- Unggah 1 berkas per submission dengan batas ukuran maksimal **10 MB** (`10.485.760` byte).
- Jika berkas bertipe CSV, sistem otomatis memparse, memvalidasi kelengkapan kolom terhadap template kebutuhan data, dan menampilkan pratinjau tabel sebelum dikirim.
- Mendukung field:
  - **`proof_link`**: tautan URL opsional menuju dokumen asli atau repositori bukti eksternal.
  - **`is_public`**: penanda visibilitas publik (data dapat diperiksa tanpa login).
  - **`is_secret`**: penanda dokumen rahasia (akses dibatasi untuk PIC terkait, Verifikator, Admin, dan Director). Flag `is_public` dan `is_secret` bersifat saling eksklusif pada form unggah.
- Pengajuan yang melewati `end_date` periode otomatis ditandai **Terlambat**, dan unggah ulang pada pasangan kebutuhan data + periode yang sama otomatis membentuk versi baru tanpa menimpa versi sebelumnya.

### 4.6 Review, Pratinjau Aman & Inspeksi Data
- Admin/Director memeriksa submission melalui antrean review untuk menetapkan status **`accept`**, **`reject`**, atau **`revision`** (catatan reviewer wajib diisi untuk `reject` dan `revision`).
- Pratinjau berkas dilakukan secara aman (hanya mengizinkan PDF dan gambar raster; MIME `text/html` dan `image/svg+xml` diblokir untuk mencegah XSS), disertai fitur unduh berkas base64 dan modal inspeksi isi tabel CSV per submission.

### 4.7 Scoring Calculated Field (`mathjs` Standar)
- Editor rumus bergaya Calculated Field Tableau memungkinkan penyusunan formula berbasis kolom template dengan penandaan warna untuk kolom valid, sisip kolom/fungsi di posisi kursor, target keberhasilan (`success_rate`), dan simulasi perhitungan lokal.
- Validasi AST di klien diselaraskan dengan validator backend menggunakan fungsi **`mathjs` standar** (`mean`, `sum`, `count`, `min`, `max`, `median`, `mode`, `std`, `round`), dan otomatis menolak fungsi non-standar (seperti `avg`, `countd`, `iif`, `zn`) dengan pesan saran (misalnya menyarankan `mean(...)` untuk `avg(...)`).
- Eksekusi kalkulasi skor menampilkan pilihan submission secara jelas (nama file, kebutuhan data, periode, dan status) serta mendukung pembatalan job yang sedang berjalan (`abort`).

### 4.8 Notifikasi & Audit Log
- Mendukung pembuatan notifikasi (termasuk template notifikasi rutin) per penerima atau per departemen, serta pengeditan dan penghapusan notifikasi.
- Seluruh aktivitas penting tercatat dan dapat ditelusuri pada halaman Audit Log.

---

## 5. Hasil Pengujian & Verifikasi Sistem

| Pemeriksaan | Cakupan | Hasil |
| --- | --- | --- |
| **TypeScript Typecheck** (`tsc --noEmit`) | Seluruh source code & test frontend | **Lolos** (0 error) |
| **Unit, Contract & Smoke Test** (`vitest`) | 8 file tes (API client, skema Zod, formula `mathjs`, submissions & dropzone, RBAC & form, shared UI, contact-admin, dan system smoke test) | **Lolos** — **40/40 tes lulus** |
| **Audit Kontrak OpenAPI** | Pemindaian seluruh pemanggilan `call()` / `callMultipart()` terhadap `openapi-backend.json` | **Lolos** — **59/59 pemanggilan API sesuai** |
| **Production Build** (`vite build`) | Kompilasi seluruh modul aplikasi ke `dist/` | **Lolos** — 2877 modul terkompilasi |

---

## 6. Daftar Artefak Dokumentasi Terkait
- `BRD_Updated_SIMUTU.docx` — Business Requirements Document versi terkini.
- `SRS_Updated_SIMUTU.docx` — Software Requirements Specification versi terkini.
- `FSD-TSD_Updated_SIMUTU.docx` — Functional & Technical Specification Document versi terkini.
- `frontend/docs/TestScript_Frontend_SIMUTU.xlsx` — Test Script Positif (12 kasus) & Negatif (12 kasus).
- `frontend/docs/system-qa-report.md` — Laporan QA, smoke test, kontrak API, dan matriks A/B testing.
