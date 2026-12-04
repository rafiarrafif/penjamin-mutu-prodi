# Implementation Plan Frontend SIMUTU

Rencana ini menyesuaikan seluruh endpoint pada spesifikasi OpenAPI `https://server0.simutu.my.id/openapi/json` (Elysia, OpenAPI 3.1.2, 36 endpoint, autentikasi Google OAuth + JWT bearer).

Cakupan: auth dan sesi, akun, departemen (beserta anggota dan PIC), serta master dokumen (kategori, frekuensi, periode, requirement). Modul submission, upload, verifikasi, dan skoring belum ada di API, sehingga belum masuk rencana (lihat bagian 9).

---

## 0. Aturan Wajib: Backend Tidak Boleh Diubah

> **PERINTAH WAJIB: seluruh pekerjaan dalam rencana ini hanya boleh dilakukan di proyek frontend. DILARANG KERAS mengubah file backend sama sekali.** Backend diperlakukan sebagai sistem eksternal yang read-only.

Aturan ini berlaku untuk manusia maupun agen atau alat AI yang mengerjakan rencana ini.

**Dilarang:**

- Mengubah, menambah, menghapus, memindahkan, atau memformat ulang file apa pun di repositori atau direktori backend: kode sumber, konfigurasi, `.env`, migrasi dan skema database, seed, `package.json` dan lockfile, Dockerfile, skrip CI/CD, serta dokumentasinya.
- Menjalankan migrasi, seed, atau perintah lain yang mengubah database atau state server backend.
- Menjalankan formatter, linter dengan `--fix`, codemod, atau perintah git yang mengubah state (commit, checkout, reset, stash, pull) di direktori backend.
- Menambah endpoint, mengubah skema respons, mengubah CORS, atau mengubah `redirect_uri` di sisi backend.
- Mengirim request tulis (`CREATE`, `UPDATE`, `DELETE`) ke server nyata saat pengembangan. Gunakan mock (MSW), atau instance dev khusus jika pemilik backend menyediakannya.

**Diperbolehkan:**

- Membaca spesifikasi `/openapi/json`, dan membaca kode backend hanya untuk memahami (tanpa menyimpan perubahan apa pun).
- Memanggil API dengan operasi `READ` untuk mengamati bentuk respons.
- Mengatur infrastruktur di luar file backend (misalnya reverse proxy untuk bagian 1.2) dengan persetujuan pemilik sistem.

**Jika suatu tugas tampak mustahil tanpa mengubah backend:** berhenti, jangan ubah apa pun, catat di `docs/permintaan-ke-backend.md` (masalah, endpoint terkait, usulan perubahan) untuk ditindaklanjuti pemilik backend, lalu lanjutkan dengan penanganan sementara di frontend (bagian 9).

**Pengaman teknis:**

- Frontend berada di repositori atau direktori terpisah dari backend. Jika terpaksa satu monorepo, semua perintah dijalankan dari dalam folder frontend dan path backend dikecualikan.
- Skrip pra-commit dan CI yang gagal jika diff menyentuh path backend.
- Jika backend ada di mesin yang sama, jadikan direktorinya read-only (`chmod -R a-w <path-backend>`).

---

## 1. Keputusan Arsitektur

| Area | Pilihan | Alasan |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript | Layout per role mudah, route handler bisa dipakai sebagai proxy |
| UI | Tailwind CSS + shadcn/ui | Tabel, dialog, form, dan toast sudah tersedia |
| Data fetching | TanStack Query | Cache, invalidasi setelah mutasi, state loading dan error |
| Form | react-hook-form + zod | Batas `maxLength`, `enum`, dan `pattern` dari spesifikasi langsung jadi validasi |
| Tipe request | `openapi-typescript` dari `/openapi/json` | Tipe tidak ditulis tangan |
| Tipe respons | zod manual | Banyak endpoint tidak punya skema respons (bagian 9) |
| Pengujian | Vitest, React Testing Library, Playwright, MSW | Unit, komponen, E2E, dan mock API |

### 1.1 Autentikasi lewat BFF

Token JWT dikembalikan di body JSON. Jangan simpan di `localStorage`.

- Buat satu route handler Next.js, `/api/proxy/[...path]`.
- Token disimpan di cookie `httpOnly`, `Secure`, `SameSite=Lax`.
- Proxy menempelkan `Authorization: Bearer <token>` ke setiap request ke backend.
- Manfaat: token tidak terbaca JavaScript (aman dari XSS) dan tidak ada masalah CORS.

### 1.2 Alur login Google

Endpoint callback ada di backend dan mengembalikan JSON, sehingga browser akan berhenti di halaman JSON mentah jika tidak ditangani. Karena backend tidak boleh diubah (bagian 0), penanganannya hanya lewat frontend dan infrastruktur.

Langkah awal: lihat nilai `redirect_uri` pada `authorizationUrl` yang dikembalikan `POST /accounts/auth/request/google` (hanya membaca URL-nya; tidak ada perubahan apa pun di backend). Lalu pilih:

- **Opsi A:** jika `redirect_uri` sudah menunjuk ke origin frontend, Next.js route handler di path itu meneruskan `code`, `state`, dan `error` ke backend (server ke server), menerima `token`, menyimpannya di cookie `httpOnly`, lalu redirect ke dashboard.
- **Opsi B:** jika `redirect_uri` menunjuk ke host backend, pasang reverse proxy (misalnya Nginx) di depan host itu. Path persis `/accounts/auth/callback/google` diarahkan ke Next.js, sedangkan path lain tetap ke backend. Ini konfigurasi infrastruktur, bukan perubahan file backend, dan perlu persetujuan pemilik sistem.
- **Jika keduanya tidak memungkinkan:** berhenti dan catat di `docs/permintaan-ke-backend.md`. Jangan mengubah backend.

---

## 2. Struktur Folder

```
src/
  app/
    (public)/login/page.tsx
    (public)/auth/callback/page.tsx
    (app)/layout.tsx                    # shell + guard sesi
    (app)/dashboard/page.tsx
    (app)/profile/page.tsx
    (app)/accounts/page.tsx             # admin ke atas
    (app)/departments/page.tsx
    (app)/departments/[id]/page.tsx     # tab: Info | Anggota | PIC
    (app)/master/categories/page.tsx
    (app)/master/categories/[id]/page.tsx
    (app)/master/frequencies/page.tsx
    (app)/master/periods/page.tsx
    (app)/master/requirements/page.tsx
    (app)/master/requirements/[id]/page.tsx
    api/proxy/[...path]/route.ts
  lib/api/
    client.ts          # fungsi call(path, operationType, body)
    envelope.ts        # parser envelope respons
    errors.ts          # ApiError + pemetaan status
    schemas/*.ts       # zod: request dan respons per modul
  features/
    session/ accounts/ departments/ documents/
  components/
    DataTable, FormDialog, ConfirmDialog, RoleGate, PageHeader, EmptyState
```

---

## 3. Fondasi (dikerjakan sekali, dipakai semua modul)

### 3.1 Client API

Semua endpoint memakai `POST` dengan `operationType` (`CREATE`, `READ`, `UPDATE`, `DELETE`). Buat satu fungsi `call(path, operationType, body)` yang menambahkan `operationType` otomatis. Setiap fungsi dibungkus hook TanStack Query: operasi `READ` memakai `useQuery`, operasi lain memakai `useMutation`.

### 3.2 Envelope respons

- Sukses: `{ success: true, status, message: { title, description }, data: [] }`
- Gagal: `{ success: false, status, message, errors: [] }`

Parser mengembalikan `data` untuk sukses dan melempar `ApiError` (berisi `status`, `message`, `errors`) untuk gagal.

### 3.3 Pemetaan error global

| Status | Perlakuan |
|---|---|
| 400 | Tampilkan `errors[]` di bawah field form terkait |
| 401 | Hapus cookie, redirect ke `/login` |
| 403 | Toast "tidak punya akses"; jangan redirect |
| 404 | Toast, lalu refetch daftar (data mungkin sudah dihapus pihak lain) |
| 409 | Pesan spesifik per endpoint (lihat bagian 5) |
| 502 | Pesan khusus saat login Google: profil Google tidak valid |
| 5xx | Toast generik dengan tombol coba lagi |

### 3.4 Guard sesi dan RBAC di UI

- Layout `(app)` memanggil `POST /session/current` saat dimuat. Hasilnya (id, role, email) disimpan di context.
- Komponen `<RoleGate min="admin">` menyembunyikan menu dan tombol sesuai role.
- Pengecekan sebenarnya tetap dilakukan backend. Pengecekan di frontend hanya untuk tampilan.

### 3.5 Komponen bersama

- `DataTable`: search dan sort di sisi klien (API tidak punya paginasi).
- `FormDialog`: dialog form dengan validasi zod.
- `ConfirmDialog`: konfirmasi aksi hapus.
- `EmptyState` dan `Skeleton` untuk keadaan kosong dan loading.

---

## 4. Matriks Hak Akses (menu dan tombol)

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

Catatan asumsi:

- Verificator dan lecturer diasumsikan sama-sama read-only.
- Beberapa operasi tidak menyebut role di spesifikasi (edit atau hapus frekuensi, periode, requirement, serta hapus departemen). Diasumsikan admin ke atas. Perlu dikonfirmasi.

---

## 5. Halaman dan Pemetaan Endpoint

### 5.1 Auth dan sesi

| Halaman / aksi | Endpoint | Catatan UI |
|---|---|---|
| `/login` | `POST /accounts/auth/request/google` | Tombol "Masuk dengan Google"; `data[0].authorizationUrl` dipakai untuk redirect. Hanya untuk pengguna yang belum login |
| `/auth/callback` | `GET /accounts/auth/callback/google?code&state&error` | Tangani `error` dari Google. 400: state kedaluwarsa, ulangi login. 403: "Akun belum terdaftar atau email Google belum terverifikasi". 502: profil Google tidak valid |
| Muat sesi | `POST /session/current` | Dipanggil di layout |
| Tombol Keluar | `POST /sessions/revokecurrent` | Setelah sukses, hapus cookie dan redirect ke `/login`. 404 (sesi sudah dicabut) diperlakukan sebagai sukses |

### 5.2 Akun

| Halaman / aksi | Endpoint | Catatan UI |
|---|---|---|
| `/profile` | `POST /accounts/selfedit` | Field: email, fullname, sex, phone_no, address. Field `role` hanya tampil untuk director. 409: email bentrok |
| `/accounts` (buat) | `POST /accounts/` | Wajib: fullname, email, role, sex. Opsional: phone_no (maks 15), address. 409: email sudah dipakai |
| `/accounts` (edit) | `POST /accounts/editfromadmin` | Butuh `account_id`. Dropdown role nonaktif untuk non-director. Tombol edit disembunyikan untuk baris director |
| `/accounts` (hapus) | `POST /accounts/deletefromadmin` | Konfirmasi dengan mengetik email. Sesi aktif akun ikut dicabut. Tidak tersedia untuk director |
| `/accounts` (approve) | `POST /accounts/approvalprovision` | Hanya director. Respons 201 berarti akun sudah terverifikasi; tampilkan sebagai info, bukan error |

### 5.3 Departemen

| Halaman / aksi | Endpoint | Catatan UI |
|---|---|---|
| `/departments` (daftar) | `POST /departments/getalllist` | |
| `/departments/[id]` tab Info | `POST /departments/getspecific` | 403 untuk lecturer yang bukan anggota aktif |
| Buat | `POST /departments/` | `name` 1 sampai 115 karakter, `description` maks 255 |
| Edit | `POST /departments/edit` | `description` boleh `null` (menghapus deskripsi) |
| Hapus | `POST /departments/delete` | 409: masih punya PIC aktif, arahkan ke tab PIC |
| Tab Anggota (daftar) | `POST /departments/members/getlist` | Toggle `include_ended` untuk riwayat |
| Tambah anggota | `POST /departments/members/assign` | `account_id` (UUID) diisi manual atau dipilih dari akun yang tersimpan di cache klien (bagian 9), `start_date` opsional. 409: sudah menjadi anggota aktif |
| Akhiri keanggotaan | `POST /departments/members/unassign` | `end_date` opsional. 404: tidak ada keanggotaan aktif |
| Tab PIC | `POST /departments/pics/assign` | Pilih requirement dari `documents/requirements/getalllist`. 409: PIC aktif sudah ada. 201 juga berlaku untuk PIC yang dipulihkan |

### 5.4 Master dokumen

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
| Requirement (detail) | `POST /documents/requirements/getspecific` | Butuh `requirement_id` |
| Requirement (buat) | `POST /documents/requirements/` | Wajib: category_id, frequency_code, name (maks 500) |
| Requirement (edit) | `POST /documents/requirements/edit` | 409: frekuensi tidak bisa diubah karena sudah ada submission |
| Requirement (hapus) | `POST /documents/requirements/delete` | PIC assignment ikut terhapus; tampilkan peringatan di dialog konfirmasi |

Dependensi antar-entitas: periode dan requirement bergantung pada frekuensi. Requirement juga bergantung pada kategori. PIC bergantung pada departemen dan requirement. Urutan pengerjaan UI mengikuti dependensi ini.

---

## 6. Fase Pengerjaan

| Fase | Isi | Estimasi | Hasil yang bisa diperiksa |
|---|---|---|---|
| **0. Kontrak** | Ambil spesifikasi dan generate tipe. Tulis skema zod respons. Siapkan mock (MSW). Terapkan aturan wajib bagian 0 (pengaman backend) dan tentukan opsi login (bagian 1.2) | 1 sampai 2 hari | Tipe ter-generate, mock berjalan |
| **1. Fondasi dan auth** | Proxy BFF, client API, login Google, callback, guard sesi, shell dengan sidebar per role, logout | 3 sampai 4 hari | Login sampai dashboard dan logout berfungsi di tiap role |
| **2. Profil dan akun** | `/profile`, `/accounts` lengkap dengan aturan director | 3 hari | Aturan 403 dan 409 tampil benar di UI |
| **3. Master dokumen** | Urutan: frekuensi, periode, kategori, requirement | 5 sampai 6 hari | CRUD tiap entitas dan filter berfungsi |
| **4. Departemen** | Daftar, detail, anggota (dengan riwayat), PIC | 4 sampai 5 hari | Hapus departemen dengan PIC aktif ditolak dengan pesan jelas |
| **5. Pengerasan** | Pengecekan role di semua tombol, state kosong dan error, aksesibilitas dasar, tes, deploy | 3 sampai 4 hari | Semua skenario bagian 7 lulus |

Total sekitar 3 sampai 4 minggu untuk satu orang. Jika dikerjakan berdua, fase 3 dan 4 dapat berjalan paralel setelah fase 1 selesai.

### Definition of done per halaman

- Semua endpoint terkait terhubung dan memakai skema zod.
- Loading, kosong, dan error tertangani.
- Tombol dan menu mengikuti `RoleGate`.
- Setiap respons 4xx yang tercantum di spesifikasi punya pesan yang jelas.
- Ada minimal satu tes E2E untuk alur utamanya.
- Tidak ada perubahan apa pun di path backend (diff bersih, sesuai bagian 0).

---

## 7. Pengujian

- **Unit:** skema zod, fungsi `call`, dan pemetaan `ApiError`.
- **Komponen:** `RoleGate` dan form (batas karakter, enum, pattern `code` frekuensi).
- **E2E (Playwright dengan mock):**
  - login tiap role dan logout;
  - director menyetujui akun, termasuk kasus 201 (sudah terverifikasi);
  - admin gagal mengubah role dan gagal mengedit akun director;
  - hapus departemen dengan PIC aktif ditolak;
  - hapus frekuensi yang masih dipakai ditolak;
  - hapus periode yang sudah punya submission ditolak;
  - 401 saat sesi dicabut berujung ke `/login`.
- **Guard backend:** skrip CI yang gagal jika ada perubahan di path backend (bagian 0).

---

## 8. Aturan Invalidasi Cache (TanStack Query)

| Mutasi | Query yang diinvalidasi |
|---|---|
| Buat, edit, hapus akun / approve | daftar akun (jika tersedia), `session` bila akun sendiri |
| Buat, edit, hapus departemen | `departments`, `department:{id}` |
| Assign / unassign anggota | `department:{id}:members` |
| Assign PIC | `department:{id}:pics` (jika tersedia), `requirement:{id}` |
| CRUD kategori | `categories`, `category:{id}`, `requirements` |
| CRUD frekuensi | `frequencies`, `periods`, `requirements` |
| CRUD periode | `periods` |
| CRUD requirement | `requirements`, `requirement:{id}`, `category:{id}` |

---

## 9. Kekurangan API dan Penanganannya Tanpa Mengubah Backend

Sesuai bagian 0, semua kekurangan di bawah ditangani di frontend. Kolom paling kanan hanya usulan yang dicatat di `docs/permintaan-ke-backend.md` untuk dikerjakan pemilik backend. Frontend tidak menunggu dan tidak mengerjakannya sendiri.

| No | Kekurangan | Penanganan di frontend | Usulan untuk pemilik backend |
|---|---|---|---|
| 1 | Tidak ada endpoint daftar akun | Form akun memakai input manual: `account_id` (UUID) ditempel, email diketik untuk hapus dan approve. Akun yang dibuat atau diedit selama sesi disimpan di cache klien agar bisa dipilih ulang di combobox anggota departemen | Endpoint daftar akun |
| 2 | Tidak ada cara melihat akun yang belum diapprove | Director memasukkan email manual di `approvalprovision` (respons 201 berarti sudah terverifikasi). Setelah admin membuat akun, tampilkan tombol salin email untuk diteruskan ke director | Filter `is_verified` pada daftar akun |
| 3 | Tidak ada daftar PIC dan tidak ada unassign PIC | Tab PIC hanya berisi form assign, ditambah PIC dari respons `requirements/getspecific` jika ada. Hapus departemen yang ditolak 409 menampilkan pesan bahwa PIC aktif harus dicabut oleh pengelola backend | `pics/getlist` dan `pics/unassign` |
| 4 | Callback Google mengembalikan JSON dan deskripsinya tidak konsisten (tertulis tanpa JWT, tetapi respons 200 mengembalikan `token`) | Bagian 1.2 (opsi A atau B). Perilaku nyata diamati dari respons, bukan dari deskripsi | Perbaiki deskripsi, sediakan redirect ke frontend |
| 5 | Skema respons banyak yang kosong dan `components.schemas` kosong | Skema zod toleran (field opsional, `passthrough`), pemetaan bentuk data dipusatkan di satu adapter di `lib/api`. Bentuk respons diamati dari operasi `READ` | Lengkapi skema respons dan `components.schemas` |
| 6 | Tidak ada paginasi, search, sort | Search dan sort di sisi klien lewat `DataTable` | `limit`, `offset`, filter |
| 7 | Role belum jelas pada beberapa operasi | Asumsi di bagian 4. Tombol ditampilkan sesuai asumsi, dan 403 dari backend ditangani dengan toast | Dokumentasikan role per endpoint |
| 8 | Nama field dan tipe tidak konsisten (`id` vs `category_id`, `account_id` string vs uuid, `sex` enum vs string, `/session` vs `/sessions`) | Adapter di `lib/api` menormalkan nama field. Nilai `id` kategori (uuid atau slug) dipastikan dari respons create yang mengembalikan `id` dan `slug` | Samakan nama dan tipe |
| 9 | `selfedit` menerima field `role` | Field disembunyikan untuk non-director, dan 403 ditangani | Validasi dan dokumentasi |
| 10 | Submission, upload, verifikasi, skoring, dashboard, notifikasi belum ada | Di luar cakupan rencana ini. `features/` disiapkan untuk menampung modul tersebut nanti | Rilis endpoint-nya terlebih dulu |

---

## 10. Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Bentuk `data` berubah setelah skema dilengkapi | Parser zod gagal | Skema terpusat di `lib/api/schemas`, mock mudah disesuaikan |
| `redirect_uri` Google tidak mengarah ke frontend | Login tidak jalan di frontend terpisah | Reverse proxy untuk path callback (opsi B bagian 1.2); jika tidak mungkin, catat sebagai permintaan ke pemilik backend |
| Tidak ada daftar akun | Halaman akun dan anggota kurang nyaman dipakai | Input manual dan cache klien (bagian 9); endpoint baru hanya diusulkan |
| Departemen terkunci karena PIC tidak bisa dicabut | Admin tidak bisa menghapus departemen | Pesan yang jelas di UI; pencabutan PIC dilakukan pemilik backend |
| Token dicuri lewat XSS | Pengambilalihan sesi | Cookie `httpOnly` lewat BFF, hindari `localStorage` |
| Perubahan tak sengaja di file backend | Melanggar aturan bagian 0 dan bisa merusak sistem | Repositori terpisah, direktori backend read-only, guard CI |

---

## Lampiran: Daftar 36 Endpoint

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
| Lainnya | 1 | `GET /` (index, tanpa skema respons) |
