# Implementation Plan Frontend SIMUTU (v2)

Rencana ini menggantikan versi sebelumnya dan menyesuaikan seluruh endpoint pada spesifikasi OpenAPI `https://server0.simutu.my.id/openapi/json` (Elysia, OpenAPI 3.1.2, autentikasi Google OAuth + JWT bearer), per 3 Desember 2026.

Jumlah endpoint sekarang **43** (sebelumnya 36). Tambahan: **Submissions (5)** dan **Entries (2)**. Dengan tambahan ini, alur inti sistem (unggah dokumen, review, unduh) akhirnya bisa dibangun.

---

## 0. Aturan Wajib: Backend Tidak Boleh Diubah

> **PERINTAH WAJIB: seluruh pekerjaan dalam rencana ini hanya boleh dilakukan di proyek frontend. DILARANG KERAS mengubah file backend sama sekali.** Backend diperlakukan sebagai sistem eksternal yang read-only.

Aturan ini berlaku untuk manusia maupun agen atau alat AI yang mengerjakan rencana ini.

**Dilarang:**

- Mengubah, menambah, menghapus, memindahkan, atau memformat ulang file apa pun di repositori atau direktori backend: kode sumber, konfigurasi, `.env`, migrasi dan skema database, seed, `package.json` dan lockfile, Dockerfile, skrip CI/CD, serta dokumentasinya.
- Menjalankan migrasi, seed, atau perintah lain yang mengubah database atau state server backend.
- Menjalankan formatter, linter dengan `--fix`, codemod, atau perintah git yang mengubah state (commit, checkout, reset, stash, pull) di direktori backend.
- Menambah endpoint, mengubah skema respons, mengubah CORS, mengubah batas ukuran upload, atau mengubah `redirect_uri` di sisi backend.
- Mengirim request tulis (`CREATE`, `UPDATE`, `DELETE`) ke server nyata saat pengembangan. Gunakan mock (MSW), atau instance dev khusus jika pemilik backend menyediakannya.

**Diperbolehkan:**

- Membaca spesifikasi `/openapi/json`, dan membaca kode backend hanya untuk memahami (tanpa menyimpan perubahan apa pun).
- Memanggil API dengan operasi `READ` untuk mengamati bentuk respons.
- Menjalankan alur login normal (menyimpan verifier PKCE sementara di Redis adalah perilaku normal backend).
- Mengatur infrastruktur milik frontend di luar file backend (misalnya reverse proxy di depan aplikasi frontend), dengan persetujuan pemilik sistem.

### Tangga penanganan jika buntu

Jika suatu fitur tampak mustahil tanpa mengubah backend, **cari solusi alternatif lebih dulu**, dengan urutan berikut. Naik ke anak tangga berikutnya hanya jika anak tangga sebelumnya benar-benar tidak mungkin.

| Tangga | Solusi | Contoh di rencana ini |
|---|---|---|
| 1 | Selesaikan di kode frontend: adapter, cache, derivasi dari data lain, input manual | Direktori akun turunan, matriks kepatuhan, bulk approve |
| 2 | Selesaikan di BFF/proxy frontend: agregasi beberapa panggilan, normalisasi respons, streaming | Proxy multipart untuk upload, penggabungan data |
| 3 | Selesaikan di infrastruktur frontend: routing path, header, batas ukuran body | Reverse proxy untuk path callback Google |
| 4 | Selesaikan lewat proses di luar kode, atas keputusan pemilik backend sendiri | Pemilik backend mencabut PIC secara manual |
| 5 | Tandai fitur sebagai **terblokir**, catat di `docs/permintaan-ke-backend.md` (masalah, endpoint, alternatif yang sudah dicoba, usulan), lalu lanjut ke pekerjaan lain | Unassign PIC |

**Jangan pernah mengubah backend sendiri**, termasuk pada tangga 5. Perubahan backend sepenuhnya keputusan pemilik backend.

### Pengaman teknis

- Frontend berada di repositori atau direktori terpisah dari backend. Jika terpaksa satu monorepo, semua perintah dijalankan dari dalam folder frontend dan path backend dikecualikan.
- Skrip pra-commit dan CI yang gagal jika diff menyentuh path backend.
- Jika backend ada di mesin yang sama, jadikan direktorinya read-only (`chmod -R a-w <path-backend>`).

---

## 1. Ringkasan Perubahan dari Versi Sebelumnya

| Area | Sebelumnya | Sekarang |
|---|---|---|
| Jumlah endpoint | 36 | 43 |
| Submissions | Belum ada | Upload (multipart), daftar versi terbaru, detail, riwayat versi, review |
| Entries | Belum ada | Unduh file (base64), atur visibilitas rahasia |
| Role verificator | Belum punya halaman | Spesifikasi hanya mengizinkan admin atau director untuk review (lihat bagian 5) |
| Dashboard | Tidak mungkin | Bisa diturunkan dari data submissions (bagian 7) |
| Kekurangan lama | Tanpa daftar akun, tanpa daftar dan unassign PIC | Tetap ada, ditangani lewat tangga penanganan (bagian 12) |

---

## 2. Keputusan Arsitektur

| Area | Pilihan | Alasan |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript | Layout per role mudah, route handler bisa dipakai sebagai proxy |
| UI | Tailwind CSS + shadcn/ui | Tabel, dialog, form, dan toast sudah tersedia |
| Data fetching | TanStack Query | Cache, invalidasi setelah mutasi, polling untuk antrian review |
| Form | react-hook-form + zod | Batas `maxLength`, `enum`, dan `pattern` dari spesifikasi langsung jadi validasi |
| Tipe request | `openapi-typescript` dari `/openapi/json` | Tipe tidak ditulis tangan |
| Tipe respons | zod manual | Banyak endpoint tidak punya skema respons (bagian 12) |
| Penyimpanan lokal | IndexedDB (`idb-keyval`) | Direktori akun turunan, dibersihkan saat logout |
| Daftar panjang | TanStack Table + TanStack Virtual | Tidak ada paginasi di API |
| Pengujian | Vitest, React Testing Library, Playwright, MSW | Unit, komponen, E2E, mock API |

### 2.1 Autentikasi lewat BFF

Token JWT dikembalikan di body JSON. Jangan simpan di `localStorage`.

- Buat satu route handler Next.js, `/api/proxy/[...path]`.
- Token disimpan di cookie `httpOnly`, `Secure`, `SameSite=Lax`.
- Proxy menempelkan `Authorization: Bearer <token>` ke setiap request ke backend.
- Manfaat: token tidak terbaca JavaScript (aman dari XSS) dan tidak ada masalah CORS.

### 2.2 Proxy untuk upload multipart (baru)

`POST /submissions/` memakai `multipart/form-data` dengan file hingga 10 MB (10.485.760 byte).

- Route handler berjalan di runtime Node (`export const runtime = "nodejs"`).
- Body **di-stream**, tidak di-buffer: teruskan `request.body` dengan `duplex: "half"` dan salin header `content-type` asli (boundary harus tetap utuh).
- Tolak lebih awal dengan 413 jika `content-length` lebih dari sekitar 11 MB (10 MB file ditambah overhead multipart).
- Jangan lewatkan path `/api/proxy` melalui middleware Next.js yang membaca body, agar tidak terkena batas ukuran body middleware.
- Reverse proxy di depan frontend (jika ada) perlu `client_max_body_size` sekitar 12 MB. Ini konfigurasi infrastruktur frontend, bukan backend.
- Fetch tidak punya progress upload. Untuk progress bar, kirim lewat `XMLHttpRequest` ke `/api/proxy/submissions/`.

### 2.3 Respons unduhan besar

`POST /entries/download` mengembalikan file sebagai base64 di dalam JSON. File 10 MB menjadi sekitar 13,4 MB. Atur timeout proxy minimal 60 detik dan jangan menyimpan hasilnya di cache TanStack Query (`gcTime: 0`).

### 2.4 Alur login Google

Endpoint callback ada di backend dan mengembalikan JSON, sehingga browser akan berhenti di halaman JSON mentah jika tidak ditangani. Karena backend tidak boleh diubah, penanganannya hanya lewat frontend dan infrastruktur.

Langkah awal: lihat nilai `redirect_uri` pada `authorizationUrl` yang dikembalikan `POST /accounts/auth/request/google`. Lalu pilih:

- **Opsi A (tangga 1):** jika `redirect_uri` sudah menunjuk ke origin frontend, Next.js route handler di path itu meneruskan `code`, `state`, dan `error` ke backend (server ke server), menerima `token`, menyimpannya di cookie `httpOnly`, lalu redirect ke dashboard.
- **Opsi B (tangga 3):** jika `redirect_uri` menunjuk ke host backend, pasang reverse proxy (misalnya Nginx) di depan host itu. Path persis `/accounts/auth/callback/google` diarahkan ke Next.js, sedangkan path lain tetap ke backend. Ini konfigurasi infrastruktur, bukan perubahan file backend, dan perlu persetujuan pemilik sistem.
- **Jika keduanya tidak memungkinkan (tangga 5):** login Google di frontend terpisah ditandai terblokir dan dicatat di `docs/permintaan-ke-backend.md`. Jangan mengubah backend.

---

## 3. Struktur Folder

```
src/
  app/
    (public)/login/page.tsx
    (public)/auth/callback/page.tsx
    (app)/layout.tsx                      # shell + guard sesi
    (app)/dashboard/page.tsx              # ringkasan + matriks kepatuhan (turunan)
    (app)/profile/page.tsx
    (app)/accounts/page.tsx               # admin ke atas
    (app)/departments/page.tsx
    (app)/departments/[id]/page.tsx       # tab: Info | Anggota | PIC
    (app)/master/categories/page.tsx
    (app)/master/categories/[id]/page.tsx
    (app)/master/frequencies/page.tsx
    (app)/master/periods/page.tsx
    (app)/master/requirements/page.tsx
    (app)/master/requirements/[id]/page.tsx
    (app)/submissions/page.tsx            # daftar versi terbaru
    (app)/submissions/new/page.tsx        # upload
    (app)/submissions/[id]/page.tsx       # detail, entri, review, riwayat
    (app)/review/page.tsx                 # antrian review (status hold), admin/director
    api/proxy/[...path]/route.ts
  lib/api/
    client.ts          # call(path, operationType, body), callMultipart(...)
    envelope.ts        # parser envelope respons
    errors.ts          # ApiError + pemetaan status
    download.ts        # base64 -> Blob -> unduh/preview
    schemas/*.ts       # zod: request dan respons per modul
  lib/directory/       # direktori akun turunan (IndexedDB)
  features/
    session/ accounts/ departments/ documents/ submissions/ entries/ derived/
  components/
    DataTable, FormDialog, ConfirmDialog, RoleGate, PageHeader, EmptyState,
    StatusBadge, FileDropzone, UploadProgress, EntryList
docs/
  permintaan-ke-backend.md                # catatan untuk pemilik backend (bagian 0)
```

---

## 4. Fondasi (dikerjakan sekali, dipakai semua modul)

### 4.1 Client API

Semua endpoint JSON memakai `POST` dengan `operationType` (`CREATE`, `READ`, `UPDATE`, `DELETE`). Buat satu fungsi `call(path, operationType, body)` yang menambahkan `operationType` otomatis. Untuk `POST /submissions/` buat `callMultipart(path, formData)` yang mengisi `operationType=CREATE` sebagai field form. Setiap fungsi dibungkus hook TanStack Query: operasi `READ` memakai `useQuery`, operasi lain memakai `useMutation`.

### 4.2 Envelope respons

- Sukses: `{ success: true, status, message: { title, description }, data: [] }`
- Gagal: `{ success: false, status, message, errors: [] }`

Parser mengembalikan `data` untuk sukses dan melempar `ApiError` (berisi `status`, `message`, `errors`) untuk gagal. Catatan: upload sukses berstatus **200**, bukan 201, jadi jangan menguji `status === 201` untuk operasi buat.

### 4.3 Pemetaan error global

| Status | Perlakuan |
|---|---|
| 400 | Tampilkan `errors[]` di bawah field form terkait; untuk upload, tampilkan pesan ekstensi atau ukuran apa adanya |
| 401 | Hapus cookie, redirect ke `/login` |
| 403 | Toast "tidak punya akses"; jangan redirect. Pesan khusus untuk dokumen rahasia dan upload non-PIC |
| 404 | Toast, lalu refetch daftar (data mungkin sudah dihapus pihak lain) |
| 409 | Pesan spesifik per endpoint (bagian 6) |
| 413 | Pesan "ukuran file melebihi 10 MB" (dari proxy) |
| 502 | Pesan khusus saat login Google: profil Google tidak valid |
| 5xx | Toast generik dengan tombol coba lagi |

### 4.4 Guard sesi dan RBAC di UI

- Layout `(app)` memanggil `POST /session/current` saat dimuat. Hasilnya (id, role, email) disimpan di context.
- Komponen `<RoleGate min="admin">` menyembunyikan menu dan tombol sesuai role.
- Pengecekan sebenarnya tetap dilakukan backend. Pengecekan di frontend hanya untuk tampilan.

### 4.5 Komponen bersama

- `DataTable`: search dan sort di sisi klien, dengan virtualisasi untuk daftar panjang.
- `FormDialog` dan `ConfirmDialog`.
- `StatusBadge`: `hold` = "Menunggu review", `accept` = "Diterima", `reject` = "Ditolak", `revision` = "Perlu revisi". Jangan hanya mengandalkan warna; sertakan ikon dan teks.
- `FileDropzone` dengan validasi ukuran 10.485.760 byte di sisi klien. Ekstensi yang diizinkan **tidak ada di spesifikasi**, jadi jangan di-hardcode; andalkan pesan 400 dari backend.
- `EntryList`: daftar file per submission dengan tombol unduh dan, untuk admin atau director, sakelar rahasia.
- `EmptyState` dan `Skeleton`.

---

## 5. Matriks Hak Akses (menu dan tombol)

Tanda `?` berarti spesifikasi tidak menyebutkan role itu.

| Fitur | lecturer | verificator | admin | director |
|---|---|---|---|---|
| Lihat master data (kategori, frekuensi, periode, requirement) | ✔ | ✔ | ✔ | ✔ |
| CRUD master data | ✘ | ✘ | ✔ | ✔ |
| Lihat departemen | hanya yang diikuti (aktif) | idem | ✔ | ✔ |
| CRUD departemen, anggota, PIC | ✘ | ✘ | ✔ | ✔ |
| Buat, edit, hapus akun | ✘ | ✘ | ✔ | ✔ |
| Approve akun | ✘ | ✘ | ✘ | ✔ |
| Ubah `role` | ✘ | ✘ | ✘ | ✔ |
| Edit atau hapus akun director | ✘ | ✘ | ✘ | ✘ |
| Lihat daftar, detail, riwayat submission | ✔ (yang terlihat) | ✔ (yang terlihat) | ✔ | ✔ |
| Upload submission | ✔ jika PIC atau pengunggah asli | ? | ? | ? |
| Review submission (accept, reject, revision) | ✘ | ✘ | ✔ | ✔ |
| Ubah visibilitas rahasia entry | ✘ | ✘ | ✔ | ✔ |
| Unduh entry | ✔ (yang terlihat) | ✔ (yang terlihat) | ✔ | ✔ |

Catatan asumsi:

- Spesifikasi review menyebut **"Only an admin or director may review"**, sehingga role verificator **tidak** bisa mereview, padahal namanya mengisyaratkan sebaliknya. Frontend mengikuti spesifikasi. Jika memang verificator seharusnya bisa review, itu keputusan pemilik backend dan dicatat di `docs/permintaan-ke-backend.md`.
- Untuk upload, spesifikasi hanya menyebut "PIC membership or submitter ownership is required". Tombol upload ditampilkan untuk semua role yang berpotensi, dan 403 ditangani dengan pesan jelas.
- Beberapa operasi master data tidak menyebut role (edit atau hapus frekuensi, periode, requirement, hapus departemen). Diasumsikan admin ke atas.

---

## 6. Halaman dan Pemetaan Endpoint

### 6.1 Auth dan sesi

| Halaman / aksi | Endpoint | Catatan UI |
|---|---|---|
| `/login` | `POST /accounts/auth/request/google` | Tombol "Masuk dengan Google"; `data[0].authorizationUrl` dipakai untuk redirect. Hanya untuk pengguna yang belum login |
| `/auth/callback` | `GET /accounts/auth/callback/google?code&state&error` | Tangani `error` dari Google. 400: state kedaluwarsa, ulangi login. 403: "Akun belum terdaftar atau email Google belum terverifikasi". 502: profil Google tidak valid |
| Muat sesi | `POST /session/current` | Dipanggil di layout |
| Tombol Keluar | `POST /sessions/revokecurrent` | Setelah sukses, hapus cookie dan data IndexedDB, lalu redirect ke `/login`. 404 (sesi sudah dicabut) diperlakukan sebagai sukses |

### 6.2 Akun

| Halaman / aksi | Endpoint | Catatan UI |
|---|---|---|
| `/profile` | `POST /accounts/selfedit` | Field: email, fullname, sex, phone_no, address. Field `role` hanya tampil untuk director. 409: email bentrok |
| `/accounts` (buat) | `POST /accounts/` | Wajib: fullname, email, role, sex. Opsional: phone_no (maks 15), address. 409: email sudah dipakai. Hasil disimpan ke direktori akun turunan |
| `/accounts` (edit) | `POST /accounts/editfromadmin` | Butuh `account_id`, dipilih dari direktori turunan atau ditempel manual. Dropdown role nonaktif untuk non-director. Tombol edit disembunyikan untuk baris director |
| `/accounts` (hapus) | `POST /accounts/deletefromadmin` | Konfirmasi dengan mengetik email. Sesi aktif akun ikut dicabut. Tidak tersedia untuk director |
| `/accounts` (approve) | `POST /accounts/approvalprovision` | Hanya director. 201 berarti sudah terverifikasi: tampilkan sebagai info. Tersedia juga mode **bulk approve** (bagian 7.4) |

### 6.3 Departemen

| Halaman / aksi | Endpoint | Catatan UI |
|---|---|---|
| `/departments` (daftar) | `POST /departments/getalllist` | |
| `/departments/[id]` tab Info | `POST /departments/getspecific` | 403 untuk lecturer yang bukan anggota aktif |
| Buat | `POST /departments/` | `name` 1 sampai 115 karakter, `description` maks 255 |
| Edit | `POST /departments/edit` | `description` boleh `null` (menghapus deskripsi) |
| Hapus | `POST /departments/delete` | 409: masih punya PIC aktif, arahkan ke tab PIC |
| Tab Anggota (daftar) | `POST /departments/members/getlist` | Toggle `include_ended` untuk riwayat. Data ini juga mengisi direktori akun turunan |
| Tambah anggota | `POST /departments/members/assign` | `account_id` (UUID) dipilih dari direktori turunan atau ditempel manual, `start_date` opsional. 409: sudah menjadi anggota aktif |
| Akhiri keanggotaan | `POST /departments/members/unassign` | `end_date` opsional. 404: tidak ada keanggotaan aktif |
| Tab PIC | `POST /departments/pics/assign` | Pilih requirement dari `documents/requirements/getalllist`. 409: PIC aktif sudah ada. 201 juga berlaku untuk PIC yang dipulihkan |

### 6.4 Master dokumen

| Halaman / aksi | Endpoint | Catatan UI |
|---|---|---|
| Kategori (daftar) | `POST /documents/categories/getalllist` | |
| Kategori (detail) | `POST /documents/categories/getspecific` | Menampilkan requirement milik kategori itu. Field bernama `id` (string, maks 255) |
| Kategori (buat) | `POST /documents/categories/` | `name` maks 250. Slug dibuat backend; tampilkan read-only |
| Kategori (edit) | `POST /documents/categories/edit` | Field bernama `category_id` |
| Kategori (hapus) | `POST /documents/categories/delete` | Soft delete |
| Frekuensi (daftar) | `POST /documents/frequencies/getalllist` | |
| Frekuensi (buat) | `POST /documents/frequencies/` | `code` hanya `[A-Za-z0-9_-]`, maks 32; `label` maks 225. 409: kode sudah ada |
| Frekuensi (edit) | `POST /documents/frequencies/edit` | `code` jadi pengenal, tampil read-only; hanya `label` yang diubah |
| Frekuensi (hapus) | `POST /documents/frequencies/delete` | 409: masih dipakai |
| Periode (daftar) | `POST /documents/periods/getalllist` | Filter `frequency_code` dan `year` (2000 sampai 2100). Body opsional |
| Periode (buat) | `POST /documents/periods/` | Wajib: frequency_code, label (maks 64), year, start_date, end_date. Opsional: month (1 sampai 12), semester (1 atau 2). Validasi `end_date >= start_date` di klien |
| Periode (edit) | `POST /documents/periods/edit` | Butuh `period_id` |
| Periode (hapus) | `POST /documents/periods/delete` | 409: periode sudah punya submission |
| Requirement (daftar) | `POST /documents/requirements/getalllist` | Filter `category_id` dan `frequency_code`. Body opsional |
| Requirement (detail) | `POST /documents/requirements/getspecific` | Butuh `requirement_id`. Tambahkan tombol "Unggah dokumen" yang membuka `/submissions/new` dengan requirement terisi |
| Requirement (buat) | `POST /documents/requirements/` | Wajib: category_id, frequency_code, name (maks 500) |
| Requirement (edit) | `POST /documents/requirements/edit` | 409: frekuensi tidak bisa diubah karena sudah ada submission |
| Requirement (hapus) | `POST /documents/requirements/delete` | PIC assignment ikut terhapus; tampilkan peringatan di dialog konfirmasi |

### 6.5 Submissions (baru)

| Halaman / aksi | Endpoint | Catatan UI |
|---|---|---|
| `/submissions` (daftar versi terbaru) | `POST /submissions/getalllist` | Filter opsional: `data_requirement_id`, `period_id`, `status` (`hold`, `accept`, `reject`, `revision`). Hanya data yang "terlihat" bagi akun; submission rahasia milik orang lain tidak muncul. Combobox requirement dari `requirements/getalllist`, combobox periode dari `periods/getalllist` |
| `/submissions/[id]` (detail) | `POST /submissions/getspecific` | 403: tampilkan halaman "Dokumen rahasia, tidak dapat diakses akun ini". 404: halaman tidak ditemukan. Menampilkan metadata, status, pesan reviewer, dan daftar entry |
| Riwayat versi (tab di detail) | `POST /submissions/history` | `data_requirement_id` dan `period_id` wajib; diambil dari detail submission. Versi diurutkan terbaru dulu. Versi lama diberi banner "bukan versi terbaru" |
| `/submissions/new` (upload) | `POST /submissions/` (`multipart/form-data`) | Field: `operationType=CREATE`, `data_requirement_id`, `period_id`, `file` (maks 10 MB), `is_secret` (default `false`). Combobox periode **difilter sesuai `frequency_code` requirement** supaya 400 "invalid frequency" tidak terjadi. Tombol dinonaktifkan selama upload untuk mencegah versi ganda. Sukses berstatus 200 |
| Upload revisi | sama dengan upload | Tombol "Unggah revisi" muncul di detail saat status `revision` atau `reject`; requirement dan periode terisi otomatis. Upload ulang untuk pasangan requirement dan periode yang sama membuat versi baru |
| Review | `POST /submissions/review` | `status` salah satu dari `accept`, `reject`, `revision`; `reviewer_message` maks 255 karakter. Hanya admin atau director. Disarankan (kebijakan UI, bukan syarat API) mewajibkan pesan untuk `reject` dan `revision`. Tombol hanya aktif jika status `hold` dan versi terbaru |

Penanganan error upload dan review:

| Kode | Endpoint | Pesan di UI |
|---|---|---|
| 400 | upload | Tampilkan pesan backend (ekstensi tidak diizinkan, ukuran melebihi batas, atau frekuensi tidak cocok) |
| 403 | upload | "Hanya PIC departemen atau pengunggah sebelumnya yang dapat mengunggah dokumen ini" |
| 404 | upload | "Requirement atau periode tidak ditemukan"; refetch combobox |
| 409 | review | "Submission sudah direview atau bukan versi terbaru"; refetch detail dan riwayat |

### 6.6 Entries (baru)

| Halaman / aksi | Endpoint | Catatan UI |
|---|---|---|
| Unduh file | `POST /entries/download` | Respons berisi file base64 beserta metadata. Dekode ke `Blob` secara bertahap (per potongan, bukan satu `atob` raksasa), lalu unduh. Pratinjau inline **hanya** untuk PDF dan gambar lewat blob URL; tipe lain hanya unduh (hindari render HTML atau SVG di origin aplikasi). Panggil `URL.revokeObjectURL` setelah selesai. 403: entry rahasia. 404: file tidak ada di penyimpanan |
| Atur visibilitas rahasia | `POST /entries/setsecret` | Sakelar per entry dengan dialog konfirmasi. Hanya admin atau director. 409 berarti nilainya sudah sama: tampilkan sebagai info lalu refetch |

---

## 7. Fitur Turunan (tanpa endpoint tambahan)

Fitur ini dibangun hanya dari endpoint yang ada (tangga 1 dan 2), tanpa menyentuh backend.

### 7.1 Antrian review

- Halaman `/review` untuk admin dan director.
- Sumber: `submissions/getalllist` dengan `status = hold`.
- Karena tidak ada notifikasi, gunakan polling `refetchInterval` 60 detik dan refetch saat tab kembali fokus. Tampilkan lencana jumlah di sidebar.

### 7.2 Matriks kepatuhan

- Baris: requirement (`requirements/getalllist`). Kolom: periode (`periods/getalllist`, difilter frekuensi). Sel: status submission terbaru dari `submissions/getalllist`.
- Sel kosong berarti "belum ada atau tidak terlihat". Submission rahasia milik orang lain tidak muncul di daftar, sehingga sel kosong tidak selalu berarti belum diunggah. Tampilkan catatan ini di UI.
- Pengambilan data dijalankan paralel lewat satu fungsi agregasi di BFF agar halaman cepat.

### 7.3 Dashboard ringkasan

- Jumlah submission per status (dihitung klien dari satu panggilan `getalllist`).
- Jumlah antrian `hold`, jumlah `revision` yang menunggu perbaikan, dan periode yang sedang berjalan (dari `start_date` dan `end_date`).

### 7.4 Direktori akun turunan dan bulk approve

**Direktori akun turunan** menggantikan endpoint daftar akun yang tidak ada.

- Sumber: respons `accounts/` (create), `accounts/selfedit`, `session/current`, `departments/members/getlist` untuk semua departemen (admin dan director), serta data pengunggah di submissions jika tersedia.
- Disimpan di IndexedDB per browser (tidak dibagikan antar pengguna), hanya field yang perlu (id, nama, email jika ada), dan dihapus saat logout.
- Dipakai oleh combobox anggota departemen dan form edit akun.
- Keterbatasan: akun yang belum pernah muncul di sumber mana pun tidak ada di direktori. Sediakan input manual `account_id` sebagai cadangan.

**Bulk approve** untuk director.

- Textarea berisi daftar email (maks 50), diproses berurutan satu per satu lewat `approvalprovision`.
- Aman diulang karena endpoint idempoten (201 jika sudah terverifikasi).
- Hasil ditampilkan dalam tabel: 200 diverifikasi, 201 sudah terverifikasi, 404 tidak ditemukan, atau error lain.

---

## 8. Alur Status Submission

```
Upload (PIC) ──► hold ──► review (admin/director)
                            ├─► accept     (selesai)
                            ├─► reject     ──► upload versi baru ──► hold ...
                            └─► revision   ──► upload versi baru ──► hold ...
```

- `hold` adalah status awal setiap versi baru.
- Review hanya berlaku untuk versi terbaru yang masih `hold` (di luar itu backend menjawab 409).
- Tiap upload ulang menambah versi; riwayat versi diambil lewat `submissions/history`.
- Status dan transisi di atas disimpulkan dari spesifikasi. Bentuk respons nyata diamati dulu lewat operasi `READ` sebelum UI dikunci.

---

## 9. Fase Pengerjaan

| Fase | Isi | Estimasi | Hasil yang bisa diperiksa |
|---|---|---|---|
| **0. Kontrak dan pengaman** | Ambil spesifikasi dan generate tipe. Tulis skema zod. Siapkan mock (MSW, termasuk multipart dan base64). Terapkan aturan bagian 0 (repositori terpisah, guard CI). Amati bentuk respons lewat `READ`. Tentukan opsi login (bagian 2.4) | 2 sampai 3 hari | Tipe ter-generate, mock jalan, guard CI aktif |
| **1. Fondasi dan auth** | Proxy BFF (JSON dan multipart), client API, login Google, callback, guard sesi, shell dengan sidebar per role, logout | 3 sampai 4 hari | Login sampai dashboard dan logout berfungsi di tiap role |
| **2. Profil dan akun** | `/profile`, `/accounts`, direktori akun turunan, bulk approve | 3 sampai 4 hari | Aturan 403 dan 409 tampil benar; bulk approve melaporkan 200, 201, 404 |
| **3. Master dokumen** | Urutan: frekuensi, periode, kategori, requirement | 5 sampai 6 hari | CRUD tiap entitas dan filter berfungsi |
| **4. Departemen** | Daftar, detail, anggota (dengan riwayat), PIC | 4 sampai 5 hari | Hapus departemen dengan PIC aktif ditolak dengan pesan jelas |
| **5. Submissions** | Daftar, detail, riwayat, upload (stream, progress, filter periode), upload revisi | 6 sampai 7 hari | Upload 10 MB berhasil lewat proxy; 400, 403, 404 tertangani |
| **6. Review dan entries** | Dialog review, antrian review, unduh base64, pratinjau aman, sakelar rahasia | 4 hari | Review tidak bisa dua kali pada versi yang sama; unduh file utuh |
| **7. Turunan dan pengerasan** | Dashboard, matriks kepatuhan, RoleGate menyeluruh, state kosong dan error, aksesibilitas dasar, tes, deploy | 5 sampai 6 hari | Semua skenario bagian 10 lulus |

Total sekitar 6 sampai 7 minggu untuk satu orang. Jika dikerjakan berdua, fase 3 dan 4 bisa paralel setelah fase 1, lalu fase 5 dan 6 dilanjutkan setelah keduanya selesai (submissions bergantung pada requirement, periode, dan departemen).

### Definition of done per halaman

- Semua endpoint terkait terhubung dan memakai skema zod.
- Loading, kosong, dan error tertangani.
- Tombol dan menu mengikuti `RoleGate`.
- Setiap respons 4xx yang tercantum di spesifikasi punya pesan yang jelas.
- Ada minimal satu tes E2E untuk alur utamanya.
- Tidak ada perubahan apa pun di path backend (diff bersih, sesuai bagian 0).

---

## 10. Pengujian

- **Unit:** skema zod, fungsi `call` dan `callMultipart`, pemetaan `ApiError`, dekode base64 ke Blob, filter periode berdasarkan frekuensi.
- **Komponen:** `RoleGate`, form (batas karakter, enum, pattern `code` frekuensi), `FileDropzone` (batas 10.485.760 byte), `StatusBadge`.
- **E2E (Playwright dengan mock):**
  - login tiap role dan logout;
  - director menyetujui akun, termasuk kasus 201, dan bulk approve campuran 200, 201, 404;
  - admin gagal mengubah role dan gagal mengedit akun director;
  - hapus departemen dengan PIC aktif ditolak;
  - hapus frekuensi yang masih dipakai ditolak;
  - hapus periode yang sudah punya submission ditolak;
  - upload berhasil, upload dengan file di atas 10 MB ditolak, upload oleh non-PIC mendapat 403;
  - review `revision`, lalu upload versi baru, lalu review `accept`;
  - review kedua pada versi yang sama mendapat 409 dan UI melakukan refetch;
  - unduh entry dan sakelar rahasia (termasuk 409 saat nilainya sama);
  - 401 saat sesi dicabut berujung ke `/login`.
- **Guard backend:** skrip CI yang gagal jika ada perubahan di path backend (bagian 0).

---

## 11. Aturan Invalidasi Cache (TanStack Query)

| Mutasi | Query yang diinvalidasi |
|---|---|
| Buat, edit, hapus akun / approve | direktori akun, `session` bila akun sendiri |
| Buat, edit, hapus departemen | `departments`, `department:{id}` |
| Assign / unassign anggota | `department:{id}:members`, direktori akun |
| Assign PIC | `department:{id}`, `requirement:{id}` |
| CRUD kategori | `categories`, `category:{id}`, `requirements` |
| CRUD frekuensi | `frequencies`, `periods`, `requirements` |
| CRUD periode | `periods`, matriks kepatuhan |
| CRUD requirement | `requirements`, `requirement:{id}`, `category:{id}`, matriks kepatuhan |
| Upload submission | `submissions`, `submission:{id}`, `history:{requirement}:{period}`, antrian review, matriks kepatuhan, dashboard |
| Review submission | `submissions`, `submission:{id}`, `history:{requirement}:{period}`, antrian review, matriks kepatuhan, dashboard |
| Set secret entry | `submission:{id}`, `submissions` |
| Download entry | tidak ada (tanpa cache, `gcTime: 0`) |

---

## 12. Kekurangan API dan Penanganannya Tanpa Mengubah Backend

Setiap kekurangan ditangani dengan tangga penanganan di bagian 0. Kolom "Usulan" hanya dicatat di `docs/permintaan-ke-backend.md` untuk keputusan pemilik backend; frontend tidak menunggu dan tidak mengerjakannya.

| No | Kekurangan | Alternatif yang ditempuh (berurutan) | Status | Usulan untuk pemilik backend |
|---|---|---|---|---|
| 1 | Tidak ada endpoint daftar akun | (1) Direktori akun turunan dari respons yang ada (bagian 7.4); (2) input manual `account_id` | Tertangani sebagian | Endpoint daftar akun |
| 2 | Tidak ada cara melihat akun yang belum diapprove | (1) Bulk approve berbasis email yang idempoten (bagian 7.4); (2) tombol salin email untuk diteruskan ke director saat admin membuat akun | Tertangani sebagian | Filter `is_verified` |
| 3 | Tidak ada daftar PIC dan tidak ada unassign PIC | (1) Amati apakah `getspecific` departemen atau requirement memuat PIC, tampilkan jika ada; (2) pesan jelas saat hapus departemen kena 409; (4) pencabutan PIC dilakukan pemilik backend sendiri | Daftar: tergantung respons. Unassign: **terblokir** (tangga 5) | `pics/getlist` dan `pics/unassign` |
| 4 | Callback Google mengembalikan JSON | Bagian 2.4 (opsi A atau B) | Tergantung `redirect_uri` | Redirect ke frontend setelah callback |
| 5 | Skema respons banyak yang kosong; `components.schemas` kosong | Skema zod toleran, adapter tunggal di `lib/api`, bentuk respons diamati lewat `READ` | Tertangani | Lengkapi skema respons |
| 6 | Tidak ada paginasi atau sort di endpoint daftar | Gunakan filter server yang ada (requirement, periode, status) untuk mempersempit data, lalu sort dan virtualisasi di klien | Tertangani | `limit`, `offset` |
| 7 | Tidak ada notifikasi | Polling antrian review tiap 60 detik dan saat tab fokus (bagian 7.1) | Tertangani | Notifikasi atau webhook |
| 8 | Tidak ada endpoint dashboard atau agregasi | Hitung di klien atau BFF dari data yang ada (bagian 7.2 dan 7.3) | Tertangani, dengan catatan data rahasia | Endpoint agregasi |
| 9 | Ekstensi file yang diizinkan tidak didokumentasikan | Jangan di-hardcode; validasi ukuran di klien, tampilkan pesan 400 backend apa adanya | Tertangani | Dokumentasikan ekstensi yang diizinkan |
| 10 | Tidak ada cara mengetahui apakah pengguna adalah PIC sebelum mengunggah | Tampilkan tombol upload secara luas dan tangani 403 dengan pesan jelas; amati apakah data departemen yang dilihat lecturer memuat info PIC | Tertangani sebagian | Endpoint "requirement saya" atau flag PIC di sesi |
| 11 | Role verificator tidak bisa review menurut spesifikasi | Ikuti spesifikasi; sembunyikan tombol review dari verificator | Mengikuti spesifikasi | Konfirmasi apakah verificator seharusnya bisa review |
| 12 | Nama field dan tipe tidak konsisten (`id` vs `category_id`, `account_id` string vs uuid, `sex` enum vs string, `/session` vs `/sessions`, upload berstatus 200 bukan 201) | Adapter di `lib/api` menormalkan nama field dan status. Nilai `id` kategori (uuid atau slug) dipastikan dari respons create | Tertangani | Samakan nama dan tipe |
| 13 | `selfedit` menerima field `role` | Field disembunyikan untuk non-director, dan 403 ditangani | Tertangani | Validasi dan dokumentasi |
| 14 | Deskripsi callback tidak konsisten (tertulis tanpa JWT, respons 200 mengembalikan `token`) | Perilaku nyata diamati dari respons, bukan dari deskripsi | Tertangani | Perbaiki deskripsi |
| 15 | Unduhan berupa base64 dalam JSON | Dekode bertahap di klien, timeout proxy lebih panjang, tanpa cache (bagian 2.3) | Tertangani untuk file hingga 10 MB | Endpoint unduh biner |

---

## 13. Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Bentuk `data` berubah setelah skema dilengkapi | Parser zod gagal | Skema terpusat di `lib/api/schemas`, mock mudah disesuaikan |
| `redirect_uri` Google tidak mengarah ke frontend dan reverse proxy tidak memungkinkan | Login tidak jalan di frontend terpisah | Tangga 3, lalu tangga 5 (catat sebagai permintaan ke pemilik backend) |
| Upload 10 MB gagal di proxy atau reverse proxy | Fitur inti tidak berfungsi | Stream body, batas 413 awal, `client_max_body_size` sekitar 12 MB, tes upload di fase 5 |
| File berbahaya diunduh atau dipratinjau | XSS atau eksekusi konten | Pratinjau hanya PDF dan gambar lewat blob URL, selain itu hanya unduh |
| Matriks kepatuhan menyesatkan karena submission rahasia tak terlihat | Keputusan salah | Label sel "belum ada atau tidak terlihat" dan catatan di UI |
| Direktori akun turunan tidak lengkap | Akun tertentu tidak bisa dipilih | Input manual `account_id` sebagai cadangan |
| Departemen terkunci karena PIC tidak bisa dicabut | Admin tidak bisa menghapus departemen | Pesan jelas di UI; pencabutan PIC dilakukan pemilik backend |
| Pengguna menekan upload dua kali | Versi ganda | Tombol dinonaktifkan selama upload, satu `AbortController` per upload |
| Token dicuri lewat XSS | Pengambilalihan sesi | Cookie `httpOnly` lewat BFF, hindari `localStorage` |
| Perubahan tak sengaja di file backend | Melanggar aturan bagian 0 dan bisa merusak sistem | Repositori terpisah, direktori backend read-only, guard CI |

---

## Lampiran: Daftar 43 Endpoint

| Kelompok | Jumlah | Endpoint |
|---|---|---|
| Google OAuth | 2 | `POST /accounts/auth/request/google`, `GET /accounts/auth/callback/google` |
| Accounts | 5 | `/accounts/`, `/accounts/approvalprovision`, `/accounts/editfromadmin`, `/accounts/deletefromadmin`, `/accounts/selfedit` |
| Sessions | 2 | `/session/current`, `/sessions/revokecurrent` |
| Departments | 9 | `/departments/getalllist`, `/getspecific`, `/members/getlist`, `/` (create), `/edit`, `/delete`, `/members/assign`, `/members/unassign`, `/pics/assign` |
| Documents: categories | 5 | `getalllist`, `getspecific`, `/` (create), `/edit`, `/delete` |
| Documents: frequencies | 4 | `getalllist`, `/` (create), `/edit`, `/delete` |
| Documents: periods | 4 | `getalllist`, `/` (create), `/edit`, `/delete` |
| Documents: requirements | 5 | `getalllist`, `getspecific`, `/` (create), `/edit`, `/delete` |
| **Submissions (baru)** | 5 | `/submissions/` (upload, multipart), `/submissions/getalllist`, `/submissions/getspecific`, `/submissions/history`, `/submissions/review` |
| **Entries (baru)** | 2 | `/entries/download`, `/entries/setsecret` |
| Lainnya | 1 | `GET /` (index, tanpa skema respons) |
