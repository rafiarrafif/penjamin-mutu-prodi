# Permintaan ke Pemilik Backend — SIMUTU (v2)

Dokumen ini mencatat seluruh temuan gap API backend, error runtime, dan konfigurasi autentikasi yang diamati selama integrasi frontend SIMUTU terhadap `https://server0.simutu.my.id/openapi/json` (mencakup modul Google OAuth, Accounts, Sessions, Departments, Documents, Submissions, Entries, dan Scoring).

> **Catatan:** Frontend menangani seluruh keterbatasan di bawah ini tanpa memodifikasi kode backend sama sekali (*Zero Backend Changes*). Daftar ini adalah temuan bug dan usulan perbaikan untuk pemilik backend.

---

## 1. Konfigurasi Google OAuth (`callbackUri`) & Reverse Proxy

1. **Dukungan `callbackUri` untuk multi-origin (lokal & produksi):**
   - `POST /accounts/auth/request/google` kini sudah menerima field opsional `callbackUri` di `requestBody` (OpenAPI terbaru).
   - Mohon pastikan origin frontend lokal (`http://localhost:5173/accounts/auth/callback/google`) dan domain produksi (`https://simutu.my.id/accounts/auth/callback/google`) terdaftar pada whitelist `callbackUri` backend dan *Authorized redirect URIs* di Google Cloud Console agar login dari localhost tidak gagal atau ter-redirect paksa ke domain lain.
2. **Konsistensi deskripsi & respons `GET /accounts/auth/callback/google`:**
   - Deskripsi OpenAPI menyebut *"create a session without issuing a JWT"*, padahal respons `200` mengembalikan `data[0].token` (signed JWT untuk `bearerAuth`). Mohon selaraskan deskripsi OpenAPI dengan perilaku aktual.

---

## 2. Temuan Bug Kritis & Sinkronisasi Skema Database Terbaru

Mengacu pada perubahan skema database backend terbaru (10 poin perubahan: rename `department_histories` → `department_members`, penghapusan `deleted_at`/`updated_at` di `department_members`, penambahan `start_date`/`end_date` & key independen di `department_pics`, tabel `data_requirement_columns`, penggabungan `scoring_formula` ke `scoring_method`, penghapusan `proof_link` & penambahan `created_at`/`updated_at` + relasi `periods` di `scoring_result`, pemindahan `account_id_updater` ke `action_logs`, serta `sub` nullable di `accounts`):

1. **SELESAI (Terverifikasi `200 OK` di Bruno) — `POST /submissions/getalllist`:**
   - Error `Unknown field accountIdSubmitter` pada `getAllSubmissions.repository.ts` sudah teratasi (`200 OK` di Bruno).
2. **SELESAI (Terverifikasi `201 Created` di Bruno) — Migrasi Kolom `nip` & `sex` pada OpenAPI 3.1.2 (`/accounts/`, `/accounts/editfromadmin`, `/accounts/selfedit`):**
   - Pembuatan akun dengan `nip` (`POST /accounts/`) sudah berhasil `201 Created` di Bruno.
3. **SELESAI — `POST /departments/pics/assign` & repository `getAccountPicRequirementIds.repository.ts`:**
   - `POST /departments/pics/assign` sudah diperbaiki di backend (`assignPic`).
   - Pastikan juga query `prisma.departmentPic.findMany(...)` pada `getAccountPicRequirementIds.repository.ts` sudah selaras dengan skema `department_pics` dan `department_members` terbaru (`db_structure.dbml`).
4. **CRITICAL — `active_members` tanpa `email` & masalah N+1 pada scope departemen dosen (B02 & B03):**
   - `POST /departments/getspecific` mengembalikan `active_members` berisi `account_id`, `fullname`, dan `start_date` tanpa `email`.
   - Tidak ada endpoint bulk untuk mengambil keanggotaan departemen & penugasan PIC milik user yang sedang login dalam 1 request, sehingga frontend terpaksa memanggil `departments/getalllist` + `members/getlist` + `getspecific` per departemen (N+1).
   - **Tindakan backend yang dibutuhkan:** Tambahkan `email` pada item `active_members` di `departments/getspecific`, dan sediakan endpoint ringkas (misalnya `/departments/my-scope` atau perbaiki `/departments/getaccountpicrequirementids`) agar dosen langsung memperoleh daftar departemen aktif dan kebutuhan data PIC-nya dalam 1 request.
5. **Sinkronisasi OpenAPI untuk field baru:**
   - Setelah repository diperbaiki, mohon pastikan perubahan skema seperti relasi `periode` pada `scoring_result`, struktur `scoring_method` terbaru, serta `start_date`/`end_date` di `department_pics` terdokumentasi di `/openapi/json` (termasuk `responses` schema agar tidak kosong).
6. **Penanganan akun belum terdaftar / tanpa role (`401` / `403` pada `POST /session/current`) & `POST /accounts/find`:**
   - OpenAPI 3.1.2 sudah menyediakan `POST /accounts/find` untuk pencarian & paginasi daftar akun aktif (Nama, NIP, Email) yang kini diintegrasikan di `UserSearchSelect`.
   - Untuk pengguna yang gagal login karena akun belum terdaftar atau belum memiliki `role` yang dikenali, frontend kini mengarahkan pengguna ke halaman pemberitahuan error (`/contact-admin`) yang menampilkan kontak resmi **Program Studi Sains Data** (`sd.fatisda@unit.uns.ac.id`, Gedung FMIPA B Lt 4 UNS) untuk keperluan pengiriman informasi maupun surat permohonan resmi (tanpa form pengajuan web terpisah).

---

## 3. Daftar Kekurangan / Usulan Endpoint Backend (v2)

| No | Kekurangan Saat Ini | Penanganan Sementara di Frontend | Status | Usulan untuk Pemilik Backend |
|---:|---|---|---|---|
| 1 | Endpoint daftar/pencarian akun aktif (`POST /accounts/find`) | Tersedia di OpenAPI 3.1.2 dan terintegrasi pada komponen `UserSearchSelect` (pencarian Nama/NIP/Email → kirim `uuid`) serta manajemen akun & assign member. | **Selesai (OpenAPI 3.1.2)** | Pertahankan kompatibilitas paginasi & field `nip` |
| 2 | Tidak ada cara melihat akun yang belum di-approve (`is_verified = false`) | Mode **Bulk Approve** berbasis daftar email (maks. 50) di tab `Approve (Direktur)` pada `/accounts`; pengguna belum terdaftar diarahkan ke `/contact-admin` (kontak resmi Prodi Sains Data). | Tertangani sebagian | Endpoint daftar akun dengan filter `is_verified` |
| 3 | Tidak ada daftar PIC (`pics/getlist`) terpisah | Menampilkan PIC dari `departments/getspecific` / `requirements/getspecific` bila ada; `departments/pics/unassign` sudah tersedia di OpenAPI. | Daftar: tergantung respons detail | Endpoint `pics/getlist` terdedikasi |
| 4 | Callback Google mengembalikan JSON | Ditangani BFF handler (`/accounts/auth/callback/google` & `/api/auth/callback`) atau reverse proxy path callback. | Tergantung `callbackUri` | Redirect resmi ke frontend setelah callback atau pertahankan dukungan `callbackUri` multi-origin |
| 5 | Skema respons banyak yang kosong & `components.schemas` kosong di `/openapi/json` | Skema Zod dibuat toleran (`.nullable().optional()`, `.passthrough()`) di `src/lib/api/schemas/*`. | Tertangani | Lengkapi response schemas & `components.schemas` di OpenAPI |
| 6 | Tidak ada paginasi, search, atau sort server-side | Filter server (`requirement`, `period`, `status`) dipakai untuk mempersempit data, lalu pencarian & pengurutan di klien (`DataTable`). | Tertangani | `limit`, `offset`, `search`, `sort` |
| 7 | Tidak ada notifikasi untuk review / revisi | Polling otomatis `useReviewQueueQuery` tiap 60 detik dan refetch saat tab aktif. | Tertangani | Notifikasi atau webhook |
| 8 | Tidak ada endpoint dashboard analitik / matriks kepatuhan | Dihitung di klien dari data `submissions/getalllist`, `periods/getalllist`, dan `requirements/getalllist` dengan catatan submission rahasia milik orang lain tidak terlihat. | Tertangani | Endpoint agregasi dashboard |
| 9 | Ekstensi file yang diizinkan belum didokumentasikan di OpenAPI | Frontend tidak meng-hardcode daftar ekstensi; hanya validasi ukuran 10.485.760 byte di `FileDropzone` dan menampilkan pesan `400` backend apa adanya. | Tertangani | Dokumentasikan daftar ekstensi yang diizinkan di OpenAPI |
| 10 | Tidak ada cara mengetahui status PIC pengguna dalam 1 request (N+1) | Frontend menghitung dari `departments/getalllist` + `members/getlist` + `getspecific` khusus role `lecturer` (cache `staleTime` 2 menit) dan fallback bila endpoint `403`. | Tertangani sebagian | Endpoint ringkas "departemen & PIC saya" + `email` di `active_members` |
| 11 | Role `verificator` bersifat **READ-only** (tidak bisa review/upload/trigger scoring) | Frontend menyembunyikan seluruh aksi mutasi (`Unggah`, `Review`, `Hitung Skor`, `Batalkan`, CRUD) dari `verificator`. | Sesuai desain | Pertahankan akses READ-only pada seluruh endpoint baca untuk `verificator` |
| 12 | Penamaan field & path tidak seragam (`id` vs `category_id`, `/session` vs `/sessions`, OpenAPI `/scoring/scoring/*` padahal rute live `/scoring/*`) | Adapter/skema frontend menormalkan perbedaan penamaan, menerima `200`/`201`, dan memanggil rute live `/scoring/methods/*` & `/scoring/results/*`. | Tertangani | Standarkan nama field, HTTP status, & path OpenAPI `/scoring/*` |
| 13 | `selfedit` menerima field `role` | Input `role` disembunyikan bagi non-director dan `403` ditangani. | Tertangani | Validasi & dokumentasi di OpenAPI |
| 14 | Deskripsi callback Google tidak konsisten | Perilaku aktual token direspons diamati langsung di BFF handler. | Tertangani | Perbaiki deskripsi OpenAPI |
| 15 | `POST /entries/download` mengembalikan base64 dalam JSON (`~13,4 MB` untuk file 10 MB) | Dekode bertahap (`base64ToBlob`), timeout BFF 60 detik, tanpa cache TanStack Query (`gcTime: 0`), pratinjau aman hanya PDF & gambar via Blob URL. | Tertangani | Endpoint unduh biner / streaming (`application/octet-stream`) |
| 16 | Tidak ada endpoint `/tasks` untuk widget Tasklist Dashboard | Frontend menggabungkan kewajiban mutu aktif (`requirements` + `periods` + `submissions`) dengan task personal di penyimpanan lokal klien (`idb-keyval`). | Tertangani | Endpoint CRUD `/tasks` untuk sinkronisasi lintas perangkat |

---

## 4. Matriks Izin Endpoint READ per Role (Terverifikasi `200 OK` di Bruno)

- **`lecturer` (Dosen):**
  - **READ-only (terverifikasi aman `200 OK` di Bruno):** `/departments/getalllist`, `/documents/periods/getalllist`, `/documents/frequencies/getalllist`, `/documents/categories/getalllist`, `/documents/requirements/getalllist`, `/accounts/find`.
  - **Perlu dicek:** `/departments/getspecific` (pastikan menggunakan `department_id` UUID valid dan mengembalikan `200 OK` untuk anggota aktif departemen serta menyertakan `email` di `active_members`).
  - **CRUD terbatas PIC departemen aktif:** `/submissions/*`, `/entries/*` (yang menjadi PIC departemen aktifnya).
  - **Trigger & Abort Scoring terbatas PIC departemen aktif:** `/scoring/scoring/calculate`, `/scoring/scoring/results/abort`.
  - **Akun sendiri:** `/accounts/selfedit`, `/session/current`, `/sessions/revokecurrent`.
- **`verificator` (Verifikator):**
  - **READ-only** pada seluruh endpoint baca di atas (tanpa mutasi/upload/review/scoring trigger).
- **`admin` (Admin):**
  - Seluruh endpoint kecuali `/accounts/approvalprovision` (dan pengubahan role / edit-delete akun `director`).
- **`director` (Direktur):**
  - Akses penuh ke seluruh endpoint termasuk `/accounts/approvalprovision`.
