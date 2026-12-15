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

1. **CRITICAL — `500 Internal Server Error` pada `POST /submissions/getalllist`:**
   - File backend `/var/www/simutu.my.id/backend/src/modules/submissions/repositories/getAllSubmissions.repository.ts` baris 6 masih melakukan `select` kolom `accountIdSubmitter` (dan perlu diperiksa juga `accountIdReviewer`) pada `prisma.dataSubmission.findMany(...)`:
     ```text
     Unknown field `accountIdSubmitter` for select statement on model `DataSubmission`.
     ```
   - **Tindakan backend yang dibutuhkan:** Hapus/sesuaikan field `accountIdSubmitter` (dan field lain yang sudah dipindahkan ke `action_logs` atau dihapus di `schema.prisma`) pada `getAllSubmissions.repository.ts` serta seluruh repository terkait (`getSpecific`, `history`, `create`, `review`, `departments`, `scoring`), lalu jalankan `npx prisma generate` dan restart service backend.
2. **Sinkronisasi OpenAPI untuk field baru:**
   - Setelah repository diperbaiki, mohon pastikan perubahan skema seperti relasi `periode` pada `scoring_result`, struktur `scoring_method` terbaru, serta `start_date`/`end_date` di `department_pics` terdokumentasi di `/openapi/json` (termasuk `responses` schema agar tidak kosong).
3. **Penanganan akun tanpa role (`401 Invalid account — role` pada `POST /session/current`):**
   - Ketika pengguna berhasil OAuth Google namun akunnya belum memiliki `role` yang dikenali, `POST /session/current` mengembalikan `401 Invalid account`.
   - Saat ini frontend mengarahkan pengguna tersebut ke `/contact-admin` dan menyimpan tiket permohonan akses di BFF (`.data/admin-requests.json`) agar bisa direview oleh Admin/Direktur di Dashboard & `/accounts`.
   - **Usulan backend:** Sediakan endpoint resmi untuk menyimpan dan mengambil daftar permohonan aktivasi/role akun agar tidak bergantung pada penyimpanan file BFF frontend.

---

## 3. Daftar Kekurangan / Usulan Endpoint Backend (v2)

| No | Kekurangan Saat Ini | Penanganan Sementara di Frontend | Status | Usulan untuk Pemilik Backend |
|---:|---|---|---|---|
| 1 | Tidak ada endpoint daftar akun (`GET/POST /users` atau `/accounts/getalllist`) | Direktori akun turunan disimpan di IndexedDB dari respons `accounts/`, `selfedit`, `session/current`, dan `departments/members/getlist` (dibersihkan saat logout), dipadukan dengan komponen `UserSearchSelect` (pencarian Nama/NIP → kirim `uuid`). | Tertangani sebagian | Endpoint daftar/pencarian akun (Nama, NIP, `uuid`) |
| 2 | Tidak ada cara melihat akun yang belum di-approve atau daftar permohonan akses | Mode **Bulk Approve** berbasis daftar email (maks. 50) + antrean tiket lokal `/api/admin-requests` di Dashboard Admin & `/accounts`. | Tertangani sebagian | Endpoint daftar akun dengan filter `is_verified` & antrean permohonan akses |
| 3 | Tidak ada daftar PIC (`pics/getlist`) terpisah | Menampilkan PIC dari `departments/getspecific` / `requirements/getspecific` bila ada; `departments/pics/unassign` sudah tersedia di OpenAPI. | Daftar: tergantung respons detail | Endpoint `pics/getlist` terdedikasi |
| 4 | Callback Google mengembalikan JSON | Ditangani BFF handler (`/accounts/auth/callback/google` & `/api/auth/callback`) atau reverse proxy path callback. | Tergantung `callbackUri` | Redirect resmi ke frontend setelah callback atau pertahankan dukungan `callbackUri` multi-origin |
| 5 | Skema respons banyak yang kosong & `components.schemas` kosong di `/openapi/json` | Skema Zod dibuat toleran (`.nullable().optional()`, `.passthrough()`) di `src/lib/api/schemas/*`. | Tertangani | Lengkapi response schemas & `components.schemas` di OpenAPI |
| 6 | Tidak ada paginasi, search, atau sort server-side | Filter server (`requirement`, `period`, `status`) dipakai untuk mempersempit data, lalu pencarian & pengurutan di klien (`DataTable`). | Tertangani | `limit`, `offset`, `search`, `sort` |
| 7 | Tidak ada notifikasi untuk review / revisi | Polling otomabtis `useReviewQueueQuery` tiap 60 detik dan refetch saat tab aktif. | Tertangani | Notifikasi atau webhook |
| 8 | Tidak ada endpoint dashboard analitik / matriks kepatuhan | Dihitung di klien dari data `submissions/getalllist`, `periods/getalllist`, dan `requirements/getalllist` dengan catatan submission rahasia milik orang lain tidak terlihat. | Tertangani | Endpoint agregasi dashboard |
| 9 | Ekstensi file yang diizinkan belum didokumentasikan di OpenAPI | Frontend tidak meng-hardcode daftar ekstensi; hanya validasi ukuran 10.485.760 byte di `FileDropzone` dan menampilkan pesan `400` backend apa adanya. | Tertangani | Dokumentasikan daftar ekstensi yang diizinkan di OpenAPI |
| 10 | Tidak ada cara mengetahui status PIC pengguna sebelum upload | Tombol upload ditampilkan untuk pengguna login dan `403` ditangani dengan pesan jelas. | Tertangani sebagian | Endpoint "requirement saya" atau flag PIC di sesi |
| 11 | Role `verificator` tidak diizinkan mereview pada `POST /submissions/review` (hanya `admin` / `director`) | Frontend mengikuti spesifikasi backend dan menyembunyikan aksi review & antrian `/review` dari `verificator`. | Mengikuti spesifikasi | Konfirmasi apakah `verificator` seharusnya boleh mereview |
| 12 | Penamaan field & status tidak seragam (`id` vs `category_id`, `/session` vs `/sessions`, upload sukses berstatus `200`, `scoring/scoring/*`) | Adapter/skema frontend menormalkan perbedaan penamaan dan menerima status `200`/`201`. | Tertangani | Standarkan nama field & HTTP status |
| 13 | `selfedit` menerima field `role` | Input `role` disembunyikan bagi non-director dan `403` ditangani. | Tertangani | Validasi & dokumentasi di OpenAPI |
| 14 | Deskripsi callback Google tidak konsisten | Perilaku aktual token direspons diamati langsung di BFF handler. | Tertangani | Perbaiki deskripsi OpenAPI |
| 15 | `POST /entries/download` mengembalikan base64 dalam JSON (`~13,4 MB` untuk file 10 MB) | Dekode bertahap (`base64ToBlob`), timeout BFF 60 detik, tanpa cache TanStack Query (`gcTime: 0`), pratinjau aman hanya PDF & gambar via Blob URL. | Tertangani | Endpoint unduh biner / streaming (`application/octet-stream`) |
| 16 | Tidak ada endpoint `/tasks` untuk widget Tasklist Dashboard | Frontend menggabungkan kewajiban mutu aktif (`requirements` + `periods` + `submissions`) dengan task personal di penyimpanan lokal klien (`idb-keyval`). | Tertangani | Endpoint CRUD `/tasks` untuk sinkronisasi lintas perangkat |

---

## 4. Rencana Ekstensi Multi-Prodi, Skoring AMI, Skoring Manual & Miniworld (v3)

Seluruh spesifikasi perubahan database (`simutu_sys` & `simutu_miniworld`), migrasi aman, aturan RBAC baru (`kaprodi`, `dekan`, `verificator` dengan hak tulis skor manual `DRAFT`), serta kontrak OpenAPI 3.1.0 draf telah didokumentasikan secara terpisah agar tidak mengubah kode backend dari sisi frontend (Keputusan K8):

- **Spesifikasi Skema, RBAC, Skoring & ETL:** [BACKEND-MULTIPRODI-SPEC.md](./BACKEND-MULTIPRODI-SPEC.md)
- **Kontrak OpenAPI 3.1.0 Draf:** [openapi-backend-v3-multiprodi.json](./openapi-backend-v3-multiprodi.json)

Selama endpoint di atas belum tersedia di server backend (`404`/`405`/`501`), BFF frontend (`/api/proxy/*`) menyediakan *fallback* lokal persisten (`.data/multiprodi-store.json`) yang mematuhi kontrak OpenAPI draf tersebut.
