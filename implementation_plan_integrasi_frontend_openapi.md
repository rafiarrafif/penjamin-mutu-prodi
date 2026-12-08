# Implementation Plan: Integrasi Frontend Penuh & Optimasi Performa (OpenAPI)

**Target API Specification:** `https://server0.simutu.my.id/openapi`  
**Prinsip Utama:** Zero Backend Changes • 100% Design Consistency • DRY Architecture • LCP < 2.5s

---

## 0. Protokol Anti-Halusinasi & Determinisme Output (Prompt Guardrails)

Agar setiap eksekusi prompt (baik saat men-generate kode, membuat adapter, maupun melakukan refactoring per modul) **selalu stabil, konsisten, dan tidak berhalusinasi**, wajib terapkan ketentuan dan mekanisme kontrol berikut sebelum dan selama proses pengembangan:

### A. Single Source of Truth (Grounding Wajib)
* **Larangan Menebak Kontrak API:** Dilarang keras mengasumsikan nama *endpoint*, nama properti JSON (misal menebak `user_id` vs `uuid`, atau `nama` vs `full_name`), maupun tipe data tanpa merujuk langsung pada file hasil generasi `src/types/api.generated.ts`.
* **Context Injection Berlapis:** Saat meminta AI mengerjakan satu modul tertentu, sertakan **hanya** potongan skema OpenAPI yang relevan untuk modul tersebut beserta 1 contoh file modul yang sudah selesai sebagai *few-shot reference* agar pola kodenya identik 100%.

### B. Strict Architectural Guardrails (Batasan Eksekusi)
Setiap prompt pengembangan fitur wajib menyertakan aturan pengunci (*hard constraints*) berikut:
1. **Strict TypeScript (`noImplicitAny`, `strictNullChecks`):** Jika kode memanggil field yang tidak ada di `api.generated.ts`, compiler TypeScript harus langsung menggagalkan build (*fail-fast*).
2. **Import Path Locking:** Dilarang membuat komponen UI dasar baru (Button, Input, Modal, Table, Badge). AI hanya diizinkan mengimpor komponen UI dari direktori design system yang sudah ada (misal `@/components/ui/*`).
3. **Rule of One (Anti-Duplikasi):** Dilarang menulis `fetch`/`axios` langsung di dalam komponen React. Semua pemanggilan jaringan wajib melewati `api-client.ts` dan generic hooks `use-resource.ts`.

### C. Verifikasi & Self-Check Otomatis Sebelum Output Final
Setiap kali men-generate kode per modul, jalankan daftar periksa (*checklist*) deterministik berikut:
* [ ] Apakah seluruh *endpoint* dan *field payload* cocok 100% dengan `api.generated.ts`?
* [ ] Apakah aksi *Create / Add Data* sudah menggunakan pola tombol pojok + Pop-up/Modal (*lazy-loaded*)?
* [ ] Apakah seluruh pemilihan user menampilkan **Nama / NIP** di UI namun mengirimkan **`uuid`** di payload?
* [ ] Apakah seluruh komponen visual menggunakan kelas/komponen bawaan codebase tanpa merusak desain awal?

### D. Template Prompt Standar untuk Eksekusi per Modul (Copy-Paste Ready)
Gunakan templat terstruktur ini setiap kali mengeksekusi integrasi modul baru agar struktur output tidak pernah berubah-ubah:

```text
Konteks: Implementasi modul [NAMA_MODUL] berdasarkan kontrak OpenAPI di `src/types/api.generated.ts`.
Referensi Pola: Ikuti 100% struktur kode pada modul referensi `[PATH_MODUL_SELESAI]`.

Aturan Ketat (Zero Hallucination):
1. Gunakan HANYA endpoint dan tipe data dari `paths["/endpoint-terkait"]` di `api.generated.ts`. Jika ada field yang tidak ditemukan, berhenti dan tanyakan—jangan mengarang nama field.
2. Pertahankan 100% komponen UI dan styling yang sudah ada di codebase.
3. Gunakan `PageHeaderAction` di pojok kanan atas + `ActionModal` (di-load secara lazy/dynamic) untuk form Tambah/Edit Data.
4. Untuk pemilihan user, gunakan komponen `UserSearchSelect` (tampil Nama & NIP, simpan & kirim `uuid`).
5. Gunakan generic hooks `useResourceList` dan `useResourceMutation`. Jangan tulis fetch manual.

Output yang diminta: Hanya kode lengkap untuk file-file modul [NAMA_MODUL] tanpa penjelasan panjang yang tidak perlu.
```

---

## 1. Audit Codebase & Pemetaan Endpoint

### A. Protokol Audit Codebase Saat Ini
* **Inventarisasi Desain & Komponen UI:** Petakan seluruh komponen primitif yang sudah ada (Button, Input, Table, Card, Badge, Toast/Alert, dan Modal/Dialog bawaan dari design system). Seluruh elemen baru wajib mewarisi *design tokens* (warna, *spacing*, *border-radius*, dan tipografi) yang sudah ada.
* **Deteksi & Eliminasi Duplikasi Awal:** Tandai semua *utility functions*, *fetchers* manual (`fetch`/`axios` yang tersebar), dan tipe data lokal yang tumpang tindih untuk dikonsolidasikan ke dalam satu *single source of truth*.

### B. Otomatisasi Ekstraksi Kontrak OpenAPI
* Tarik dokumen spesifikasi dari `https://server0.simutu.my.id/openapi` (atau file JSON OpenAPI di balik endpoint tersebut) dan jalankan generator tipe otomatis (`openapi-typescript`) untuk menghasilkan `src/types/api.generated.ts`.
* **Aturan Mutlak:** Tidak ada pembuatan `interface` atau `type` manual untuk *request body*, *query params*, maupun *response payload*. Semua wajib merujuk langsung pada `paths` dan `components['schemas']` hasil generasi OpenAPI.

### C. Matriks Pemetaan Endpoint ke Modul UI

| Domain / Tag OpenAPI | Endpoint & Method | Modul / Halaman UI | Pola Interaksi & Aksi |
| :--- | :--- | :--- | :--- |
| **Auth & Profile** | `POST /auth/login`, `GET /auth/me`, `POST /auth/refresh` | Login & Global Session Context | Penyimpanan token aman, *auto-refresh interceptor*, dan RBAC guard di client. |
| **Users / Pegawai** | `GET /users`, `POST /users`, `PUT/PATCH /users/{uuid}`, `DELETE /users/{uuid}` | Manajemen Pengguna & Komponen `UserSearchSelect` | Tabel data + Tombol pojok kanan atas (*Create Modal*) + *Server-side/Client-side search* Nama/NIP. |
| **Tasklist / Tugas** | `GET /tasks` (atau endpoint terkait), `POST /tasks`, `PATCH /tasks/{id}`, `DELETE /tasks/{id}` | **Dashboard Utama (Semua User)** & Modul Task | Widget *inline* di Dashboard dengan *Optimistic UI* untuk *toggle status* & *quick-add modal*. |
| **Master & Referensi** | `GET /[master]`, `POST /[master]`, `PUT /[master]/{id}`, `DELETE /[master]/{id}` | Halaman Master Data | Tabel terpaginasi + Tombol pojok kanan atas (*Create/Edit Modal*). |
| **Transaksi / Mutu / Audit** | `GET /[domain]`, `POST /[domain]`, `PATCH /[domain]/{id}` | Halaman Operasional & Detail | *Master-detail view*, filter URL state, dan modal aksi (termasuk *assign user* via UUID). |

---

## 2. Arsitektur Shared Components & Utilities (Anti-Redundansi)

Bangun 4 lapisan abstraksi inti berikut untuk menegakkan prinsip DRY (*Don't Repeat Yourself*):

### A. Centralized API Client (`src/lib/api-client.ts`)
* **Type-Safe Fetcher (`openapi-fetch` atau wrapper terketik):** Mengikat langsung `paths` dari `api.generated.ts` sehingga URL, parameter, dan tipe kembalian divalidasi pada waktu kompilasi (*compile-time*).
* **Request/Response Normalization:** Menangani penyisipan header `Authorization: Bearer <token>`, serialisasi *query params*, serta normalisasi struktur error backend menjadi format objek error tunggal yang konsisten untuk ditampilkan di Toast/Form.
* **Data Adapter Layer (`src/lib/adapters/`):** Karena backend tidak boleh diubah (*Zero Backend Changes*), seluruh penyesuaian format antara input UI dengan ekspektasi backend (format tanggal ISO-8601, konversi string kosong menjadi `null`, atau pembungkusan `FormData`) ditangani terpusat di fungsi adapter sebelum memanggil API client.

### B. Generic CRUD Factory Hooks (`src/hooks/use-resource.ts`)
Hindari menulis `useQuery` dan `useMutation` berulang-ulang untuk setiap endpoint:
* `useResourceList(endpoint, queryParams)`: Menangani *caching*, *pagination*, *filtering*, dan *keepPreviousData* agar tabel tidak berkedip saat pindah halaman.
* `useResourceMutation(endpoint, invalidateKeys)`: Otomatis melakukan invalidasi cache terkait, menampilkan notifikasi sukses/gagal menggunakan komponen Toast design system, dan menutup modal saat mutasi berhasil.

### C. Reusable Modal Form Wrapper (`src/components/shared/ActionModal.tsx`)
Memenuhi aturan **Pola Interaksi Tambah Data (Pop-up / Modal)**:
* **Header Action Slot (`PageHeaderAction.tsx`):** Tombol aksi standar yang selalu terpasang konsisten di pojok kanan atas kontainer tabel/header halaman.
* **Controlled Modal Shell (`ActionModal.tsx`):** Membungkus komponen Dialog/Modal bawaan design system dengan manajemen *state* standar (`isOpen`, `isSubmitting`, `resetOnClose`, *focus trap*, dan *keyboard Esc handler*).
* **Zero Page Navigation:** Seluruh alur *Create* dan *Quick Edit* dieksekusi di dalam modal ini tanpa berpindah rute halaman.

### D. Smart User Search & UUID Mapper (`src/components/shared/UserSearchSelect.tsx`)
Memenuhi aturan **Smart User Search & UUID Mapping**:
* **Dual-Field Search (Nama & NIP):** Input *combobox/autocomplete* dilengkapi *debouncing* (`300ms`) yang menembak endpoint pencarian user (`GET /users?search=...` atau memfilter cache daftar user jika endpoint belum mendukung parameter pencarian spesifik—100% ditangani di frontend).
* **Visual vs. Value Decoupling:**
  * **Tampilan di UI (Option & Selected Badge):** Merender kombinasi jelas **`Nama Lengkap — NIP: 1988xxxx`** menggunakan tipografi design system.
  * **Nilai Form State & Payload:** Secara internal mengikat `value` pada properti **`user.uuid`**. Saat form disubmit, field yang dikirim ke API dipastikan bertipe string UUID valid sesuai kontrak OpenAPI.
* **Support Single & Multi-Select:** Mendukung mode pemilihan satu user (`string` UUID) maupun banyak user (`string[]` UUID) dalam satu komponen reusable.

---

## 3. Strategi Optimasi Performa & LCP (< 2.5 Detik)

Langkah teknis wajib untuk menjaga **Largest Contentful Paint (LCP) < 2.5s** dan **Cumulative Layout Shift (CLS) = 0** saat memuat Dashboard utama (termasuk widget Tasklist) dan halaman data lainnya:

1. **Code Splitting & Dynamic Imports untuk Seluruh Modal:**
   * Seluruh komponen Pop-up/Modal dan form berat di dalamnya **tidak boleh masuk ke initial bundle**.
   * Gunakan `React.lazy` atau `next/dynamic` (`{ ssr: false }`). Bundle form hanya diunduh saat pengguna mengklik tombol aksi di pojok halaman (atau di-*prefetch* saat *hover* tombol).
2. **Prioritas Rendering Jalur Kritis (Critical Rendering Path) di Dashboard:**
   * **LCP Element Protection:** Render kerangka struktur halaman atas lipatan (*above-the-fold*) secara instan tanpa diblokir oleh *waterfall* API calls.
   * **Parallel Data Fetching:** Jalankan query profil user, ringkasan metrik dashboard, dan daftar Tasklist secara paralel (`useQueries` / paralel `useQuery`), bukan berurutan.
3. **Zero Cumulative Layout Shift (CLS = 0) dengan Skeleton Dimensi Tetap:**
   * Berikan `min-height` dan struktur skeleton yang identik ukurannya dengan baris item Tasklist dan baris tabel data sebelum data dari `server0.simutu.my.id` tiba.
4. **Optimistic UI Updates pada Widget Tasklist:**
   * Saat user mencentang tugas selesai atau mengubah status task di Dashboard, perbarui cache TanStack Query secara instan di sisi client (`onMutate`) tanpa menunggu respons jaringan, dan lakukan *rollback* otomatis hanya jika server mengembalikan error.
5. **Memoization & Virtualization Selektif:**
   * Bungkus baris item Tasklist dan sel tabel kompleks dengan `React.memo` untuk mencegah *re-render* massal saat modal dibuka/ditutup.
   * Terapkan *client-side pagination* atau *windowing* (`@tanstack/react-virtual`) jika endpoint mengembalikan daftar item besar tanpa paginasi server.

---

## 4. Rencana Implementasi Bertahap (Phase-by-Phase)

### Phase 1: Setup API Types, Centralized Services & Caching Layer
* **1.1:** Ekstrak skema penuh dari `https://server0.simutu.my.id/openapi` ke dalam `src/types/api.generated.ts`.
* **1.2:** Implementasikan `api-client.ts` lengkap dengan interceptor autentikasi, penanganan error terpusat, dan *adapter* format payload.
* **1.3:** Konfigurasi `QueryClient` (TanStack Query) dengan `staleTime` optimal (60 detik untuk master data, 15 detik untuk data transaksional/tasklist) dan bangun *generic hooks* `useResourceList` & `useResourceMutation`.
* **Deliverable:** Koneksi API terketik 100% tanpa endpoint hardcoded yang tersebar.

### Phase 2: Pembangunan Komponen Reusable (Modal Form & User Search)
* **2.1:** Bangun `ActionModal.tsx` dan `PageHeaderAction.tsx` menggunakan komponen UI bawaan codebase agar visual 100% identik.
* **2.2:** Bangun `UserSearchSelect.tsx` dengan pencarian Nama & NIP yang secara ketat memetakan output ke `uuid`.
* **2.3:** Buat skema validasi client-side (Zod) yang mencerminkan aturan *required*, *min/max length*, dan tipe data dari skema OpenAPI agar error validasi tertangkap sebelum menyentuh server.
* **Deliverable:** Pustaka komponen shared siap pakai di seluruh modul.

### Phase 3: Implementasi Widget Tasklist di Dashboard Utama
* **3.1:** Analisis endpoint terkait tugas/tasklist pada OpenAPI (struktur payload, filter berdasarkan user login / role, dan endpoint update status).
* **3.2:** Integrasikan widget **Tasklist** ke dalam grid Dashboard utama untuk semua role user dengan tetap menjaga hierarki visual dan jarak antar-kartu dari desain yang ada.
* **3.3:** Implementasikan fitur *quick-toggle status* (dengan *Optimistic UI*), filter ringkas (Semua / Belum Selesai / Selesai), serta tombol `+ Tambah Task` di pojok kanan atas kartu widget yang memicu Pop-up Modal (dilengkapi `UserSearchSelect` jika tugas dapat didelegasikan ke user lain).
* **Deliverable:** Dashboard utama interaktif dengan widget Tasklist untuk seluruh user tanpa menurunkan skor LCP.

### Phase 4: Integrasi CRUD Seluruh Endpoint Modul per Modul
* **4.1:** Eksekusi integrasi secara bertahap per domain menggunakan **Template Prompt Standar (Bagian 0.D)**: Master Data → Manajemen User → Modul Inti Mutu/Operasional → Laporan/Log.
* **4.2:** Untuk setiap halaman modul:
  1. Hubungkan tabel/list dengan `GET` endpoint menggunakan `useResourceList`.
  2. Pasang tombol aksi di pojok kanan atas section/tabel untuk membuka Modal `POST` (Create) yang dimuat secara *lazy*.
  3. Pasang aksi baris untuk membuka Modal `PUT/PATCH` (Edit) dengan *pre-filled data* dan konfirmasi `DELETE`.
  4. Ganti seluruh input pemilihan user lama menjadi `UserSearchSelect` (tampil Nama/NIP, kirim `uuid`).
* **Deliverable:** 100% endpoint OpenAPI terhubung dan berfungsi penuh di UI.

### Phase 5: Performance Tuning, Audit Redundansi & E2E Testing
* **5.1 (Audit Redundansi):** Jalankan pemeriksaan statis (ESLint rules / *unused exports check*) untuk menghapus komponen, hook, atau fungsi API lama yang sudah digantikan oleh arsitektur baru.
* **5.2 (Audit LCP & Bundle):** Jalankan **Lighthouse** dan **Bundle Analyzer** pada build produksi. Pastikan *initial JS bundle* ramping, tidak ada modal yang ter-bundle di *main chunk*, dan **LCP < 2.5 detik** pada simulasi jaringan *4G throttling*.
* **5.3 (Contract & E2E Verification):** Uji setiap alur CRUD menggunakan Playwright/Cypress dengan memverifikasi *network payload* keluar (memastikan field user mengirim `uuid`, bukan nama/NIP) dan memastikan seluruh respons `200/201/422` dari `https://server0.simutu.my.id` tertangani mulus di UI.