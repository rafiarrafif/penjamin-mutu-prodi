# Permintaan ke Pemilik Backend — SIMUTU (v2)

Dokumen ini mencatat seluruh temuan gap API backend dan konfigurasi autentikasi yang diamati selama implementasi frontend SIMUTU v2 berdasarkan `simutu-frontend-implementation-plan-v2.md` (43 endpoint: mencakup modul Accounts, Sessions, Departments, Documents, **Submissions**, dan **Entries**).

> **Catatan:** Frontend menangani seluruh keterbatasan di bawah ini tanpa memodifikasi kode backend sama sekali (Bagian 0). Daftar ini adalah usulan untuk pemilik backend.

---

## 1. Konfigurasi Google OAuth `redirect_uri` & Reverse Proxy

1. **Dukungan `redirect_uri` mengarah ke frontend callback:**
   - `POST /accounts/auth/request/google` menerima parameter `redirect_uri` / `redirectUri`, namun callback Google di backend mengembalikan JSON sehingga browser dapat berhenti di respons JSON mentah bila tidak ditangani lewat BFF / reverse proxy.
   - Mohon pastikan callback Google mengizinkan origin frontend `/accounts/auth/callback/google` (atau gunakan reverse proxy path `/accounts/auth/callback/google` menuju Next.js frontend).
2. **Konsistensi deskripsi & respons `GET /accounts/auth/callback/google`:**
   - Dokumentasi OpenAPI menyebut tanpa JWT, padahal respons `200` mengembalikan `token`. Mohon perbarui deskripsi OpenAPI dan sediakan redirect ke frontend bila memungkinkan.

---

## 2. Daftar Kekurangan / Usulan Endpoint Backend (15 Poin — v2)

| No | Kekurangan Saat Ini | Penanganan Sementara di Frontend (Tangga 1–3) | Status | Usulan untuk Pemilik Backend |
|---:|---|---|---|---|
| 1 | Tidak ada endpoint daftar akun | Direktori akun turunan disimpan di IndexedDB dari respons `accounts/`, `selfedit`, `session/current`, dan `departments/members/getlist` (dibersihkan saat logout), ditambah input manual UUID `account_id`. | Tertangani sebagian | Endpoint daftar akun |
| 2 | Tidak ada cara melihat akun yang belum di-approve | Mode **Bulk Approve** berbasis daftar email (maks. 50) yang idempoten (`200` / `201` / `404`), serta tombol salin email setelah admin membuat akun. | Tertangani sebagian | Filter `is_verified` |
| 3 | Tidak ada daftar PIC (`pics/getlist`) dan tidak ada `pics/unassign` | Menampilkan PIC dari `departments/getspecific` / `requirements/getspecific` bila ada; pesan jelas saat hapus departemen kena `409`; pencabutan PIC dilakukan pemilik backend. | Daftar: tergantung respons. Unassign: **terblokir** (tangga 5) | Endpoint `pics/getlist` dan `pics/unassign` |
| 4 | Callback Google mengembalikan JSON | Ditangani BFF Next.js route handler (`/accounts/auth/callback/google` & `/api/auth/callback`) atau reverse proxy path callback. | Tergantung `redirect_uri` | Redirect resmi ke frontend setelah callback |
| 5 | Skema respons banyak yang kosong & `components.schemas` kosong | Skema Zod dibuat toleran (`.optional()`, `.passthrough()`) di `src/lib/api/schemas/*`. | Tertangani | Lengkapi response schemas & `components.schemas` |
| 6 | Tidak ada paginasi, search, atau sort server-side | Filter server (`requirement`, `period`, `status`) dipakai untuk mempersempit data, lalu pencarian & pengurutan di klien (`DataTable`). | Tertangani | `limit`, `offset`, `search`, `sort` |
| 7 | Tidak ada notifikasi untuk review / revisi | Polling otomatis `useReviewQueueQuery` tiap 60 detik dan refetch saat tab aktif. | Tertangani | Notifikasi atau webhook |
| 8 | Tidak ada endpoint dashboard analitik / matriks kepatuhan | Dihitung di klien dari data `submissions/getalllist`, `periods/getalllist`, dan `requirements/getalllist` dengan catatan bahwa submission rahasia milik orang lain tidak terlihat. | Tertangani | Endpoint agregasi dashboard |
| 9 | Ekstensi file yang diizinkan belum didokumentasikan di OpenAPI | Frontend tidak meng-hardcode daftar ekstensi; hanya validasi ukuran 10.485.760 byte di `FileDropzone` dan menampilkan pesan `400` backend apa adanya. | Tertangani | Dokumentasikan daftar ekstensi yang diizinkan di OpenAPI |
| 10 | Tidak ada cara mengetahui status PIC pengguna sebelum upload | Tombol upload ditampilkan untuk pengguna login dan `403` ditangani dengan pesan jelas. | Tertangani sebagian | Endpoint "requirement saya" atau flag PIC di sesi |
| 11 | Role `verificator` tidak diizinkan mereview pada `POST /submissions/review` (hanya `admin` / `director`) | Frontend mengikuti spesifikasi backend dan menyembunyikan aksi review & antrian `/review` dari `verificator`. | Mengikuti spesifikasi | Konfirmasi apakah `verificator` seharusnya boleh mereview |
| 12 | Penamaan field & status tidak seragam (`id` vs `category_id`, `/session` vs `/sessions`, upload sukses berstatus `200`) | Adapter/skema frontend menormalkan perbedaan penamaan dan menerima status `200`/`201`. | Tertangani | Standarkan nama field & HTTP status |
| 13 | `selfedit` menerima field `role` | Input `role` disembunyikan bagi non-director dan `403` ditangani. | Tertangani | Validasi & dokumentasi di OpenAPI |
| 14 | Deskripsi callback Google tidak konsisten | Perilaku aktual token direspons diamati langsung di BFF handler. | Tertangani | Perbaiki deskripsi OpenAPI |
| 15 | `POST /entries/download` mengembalikan base64 dalam JSON (`~13,4 MB` untuk file 10 MB) | Dekode bertahap (`base64ToBlob`), timeout BFF 60 detik, tanpa cache TanStack Query (`gcTime: 0`), pratinjau aman hanya PDF & gambar via Blob URL. | Tertangani | Endpoint unduh biner / streaming (`application/octet-stream`) |
