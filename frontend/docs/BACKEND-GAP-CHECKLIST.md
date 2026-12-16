# Checklist Kekurangan Backend SIMUTU (Skema, Endpoint, RBAC, ETL & Lainnya)

Dokumen ini merangkum **status terbaru perubahan ERD backend** serta **seluruh hal yang masih kurang atau perlu dilengkapi di backend**.

---

## 0. Sinkronisasi ERD Terbaru (Perubahan yang Sudah Ada vs 4 Item Prioritas yang Kurang)

### Perubahan Skema yang Sudah Diterapkan pada ERD Terbaru
1. **Tabel `program_studies` & `data_submissions.program_study_id`:** Setiap submission kini terhubung ke suatu program studi (`id`, `name`, `slug`, `sortname`, `level`).
2. **Skoring Manual pada `scoring_result`:** Menambahkan `period_id`, `account_id_assigned`, `result`, `description`, `status` sehingga user (`director` / `admin` / `pic`) dapat memberikan skoring secara langsung (manual).
3. **Deskripsi Skoring Manual:** Kolom `scoring_result.description` (`varchar(500)`) tersedia untuk mencatat alasan/deskripsi saat skoring manual.
4. **Log Submission di `action_logs`:** Riwayat/changelog submission digabungkan ke tabel `action_logs` (`account_id_related`, `session_id_related`, `table_id_related`, `table_name`, `action`, `description`, `created_at`).

### 4 Item Prioritas yang Masih Kurang di Backend Saat Ini
1. **Endpoint CRUD Jurusan / Program Studi (`program_studies`):** Belum ada endpoint `CREATE / READ / UPDATE / DELETE` untuk `program_studies` (`id`, `name`, `slug`, `sortname`, `level`).
2. **Endpoint Input Hasil Scoring Manual:** Belum ada endpoint/handler untuk menyimpan `scoring_result` secara manual oleh `director` / `admin` / `pic` (beserta `account_id_assigned` & `period_id`).
3. **Validasi & Payload Field `description` di Scoring Manual:** Endpoint scoring belum menerima/mengembalikan field `description` pada `scoring_result` saat input manual.
4. **Endpoint Changelog Submission (`action_logs`):** Belum ada endpoint untuk mengambil riwayat/changelog submission dari `action_logs` (`table_name = 'data_submissions'`, `table_id_related = submission_id`).

---

## 1. Kekurangan Lainnya pada Skema Database `simutu_sys` (Prisma & T-SQL)

### 1.1 Tabel Baru yang Belum Ada
- `programs` (`id`, `code` unique, `name`, `level` S1/D3/D4/S2/FAKULTAS, `kind` PRODI/FAKULTAS, `is_active`, timestamps)
- `account_programs` (`account_id`, `program_id` — relasi M:N dosen/kaprodi ke prodi)
- `program_requirements` (`program_id`, `requirement_id`, `is_active` — matriks kewajiban prodi)
- `scoring_comments` (`id`, `result_id`, `parent_id`, `author_id`, `kind` CATATAN/PERTANYAAN/KEPUTUSAN, `body`, `created_at`, `edited_at`, `deleted_at` soft delete)
- `submission_status_history` (`id`, `submission_id`, `from_status`, `to_status`, `actor_id`, `note`, `is_backfill`, `created_at` — **append-only**)
- `scoring_result_history` (`id`, `result_id`, `event`, `old_score`, `new_score`, `actor_id`, `reason`, `created_at` — **append-only**)
- `scoring_parameters` (`indicator_code`, `level` S1/D3/D4, `name` a/b/c/ambang, `value`, `is_provisional`)

### 1.2 Kolom & Constraint yang Belum Ada pada Tabel Eksisting
- `data_submissions`:
  - Belum ada `program_id` (NOT NULL setelah backfill), `version` (`Int`), `is_late` (`Boolean`).
  - Belum ada index `(program_id, period_id)` dan unique constraint `(data_requirement_id, period_id, program_id, version)`.
- `data_requirements`:
  - Belum ada `scope` (`PRODI | FAKULTAS`), `source_systems` (`SIAKAD;SIMPEG;SISTER`), `owner_types`, dan `submission_type` (`CSV | DOKUMEN`).
- `department_pics`:
  - Belum ada `program_id` nullable (`NULL` = berlaku semua prodi).
- `frequencies`:
  - Belum ada preset `per_3_tahun` ("Per 3 Tahun").
- `scoring_methods`:
  - Belum ada `indicator_code` dan `is_provisional`.
- `scoring_result`:
  - Belum ada surrogate `id` (`UniqueIdentifier`), `program_id`, `source` (`AUTO | MANUAL | OVERRIDE`), `auto_score`, `manual_score`, `final_score`, `manual_reason`, `scored_by_id`, `scored_at`, `status` (`DRAFT | FINAL`), `is_provisional`.

### 1.3 View, Trigger, CHECK Constraint & Migrasi yang Belum Ada
- **View T-SQL `vw_program_coverage`** untuk menghitung status kepatuhan (`belum`, `menunggu_review`, `accept`, `revision`, `reject`, `is_late`).
- **Trigger `INSTEAD OF UPDATE, DELETE`** pada `submission_status_history` dan `scoring_result_history` agar bersifat append-only.
- **CHECK Constraints:** skor `0–4` (`final_score`, `auto_score`, `manual_score`) dan kewajiban `manual_reason` bila `source <> 'AUTO'`.
- **Skrip Backfill Data Lama:** membuat prodi `SD-S1` dan `FAK-FTMM`, mengisi `program_id` pada submission/skor lama, mengisi `account_programs` dan `program_requirements`, serta backfill 1 baris `submission_status_history` (`is_backfill = 1`) per submission lama.

---

## 2. Kekurangan pada Database Kedua (`simutu_miniworld`) & ETL

- **Schema Prisma terpisah (`miniworld.prisma`) & Prisma Client kedua** belum ada.
- **13+ Tabel Miniworld** (`lecturers`, `cohorts`, `research`, `research_students`, `community_service`, `pkm_students`, `publications`, `citations`, `ip_outputs`, `achievements`, `tracer_responses`, `courses`, `partnerships`) beserta kolom lineage (`program_code`, `period_code`, `source_submission_id`, `is_superseded`) belum ada.
- **Tabel Konfigurasi & Log ETL** (`etl_mapping`, `etl_runs`) belum ada.
- **Pemicu ETL otomatis saat `accept`** (idempoten, menandai versi lama `is_superseded = 1`, mencatat ke `action_logs`) belum ada.
- **View Rekap Indikator** (`vw_ndtps`, `vw_pkm_counts`, dll.) untuk memasok data input AMI secara otomatis belum ada.

---

## 3. Kekurangan Endpoint API (Baru, Perluasan & Gap Operasional)

### 3.1 Endpoint Baru yang Belum Ada (9 Endpoint)
1. `POST /programs` — CRUD Master Program Studi & Fakultas.
2. `POST /programs/members` — Kelola keanggotaan `account_programs` (satuan & bulk CSV).
3. `POST /programs/requirements` — Kelola matriks kewajiban `program_requirements`.
4. `POST /coverage` — Laporan matriks kepatuhan pengumpulan per prodi × kebutuhan × periode.
5. `POST /submissions/history` *(versi baru)* — Timeline `submission_status_history` append-only per `(requirement, period, program)`.
6. `POST /scoring/results` — Baca hasil skor Lv1 (per prodi) & agregat Lv2 (rata-rata antar-prodi).
7. `POST /scoring/manual` — Input skor manual `DRAFT` (Verifikator) dan finalisasi/override `FINAL` (Admin/Dekan/Direktur) dengan alasan wajib.
8. `POST /scoring/comments` — CRUD utas komentar per hasil skor (soft delete).
9. `POST /scoring/history` — Timeline `scoring_result_history` append-only.

### 3.2 Endpoint Eksisting yang Perlu Diperluas
- `POST /submissions/` — Wajib menerima `program_id`, menolak jika tidak terdaftar di `program_requirements` prodi tersebut, menambah `version` per `(requirement_id, period_id, program_id)`, menghitung `is_late`, dan menulis `submission_status_history`.
- `POST /submissions/getalllist` — Mendukung filter `program_id` / `program_study_id` **serta mengembalikan field `program_study_id` pada setiap item respons** (saat ini `getAllSubmissions.repository.ts` belum melakukan `select` `programStudyId` sehingga kolom Prodi tampil kosong `—`), serta isolasi RBAC lintas prodi (termasuk `is_secret`).
- `POST /submissions/review` — Mendukung peran `kaprodi` (khusus prodinya), menulis `submission_status_history`, dan memicu ETL miniworld saat `accept`.

### 3.3 Endpoint Operasional yang Masih Kurang (dari `permintaan-ke-backend.md`)
- `POST /accounts/getalllist` — Pencarian & daftar akun (Nama, NIP, `uuid`, filter `is_verified`, termasuk `deleted_at`) untuk tampilan **Semua User** & **Akun Terhapus (Soft Delete)**.
- `POST /accounts/deletefromadmin` *(Perluasan)* — Mendukung `delete_mode: 'soft' | 'permanent'` (`permanent: boolean`) agar Admin/Direktur bisa melakukan soft delete maupun hapus permanen.
- `POST /accounts/restore` — Mengaktifkan kembali akun yang telah di-soft delete (`deleted_at = NULL`).
- Endpoint **Permohonan Akses / Aktivasi Akun** (pengganti `.data/admin-requests.json` di BFF saat pengguna baru terkena `401 Invalid account`).
- `POST /departments/pics/getlist` — Daftar PIC terdedikasi.
- `POST /notifications/send` — Kirim pengingat ke PIC prodi dari halaman Coverage (serta notifikasi otomatis saat skor manual/override dibuat).
- Endpoint **CRUD `/tasks`** — Sinkronisasi widget Tasklist Dashboard lintas perangkat.
- **Unduh File Biner / Streaming** pada `/entries/download` (`application/octet-stream`) agar tidak mengirim base64 `~13,4 MB` dalam JSON.
- **Paginasi, Search & Sort server-side** (`limit`, `offset`, `search`, `sort`) pada endpoint list.

---

## 4. Kekurangan RBAC, Autentikasi & Validasi Bisnis

- **Peran baru belum ada di `requireRole.middleware.ts`:** `kaprodi` (hak baca & review khusus prodinya) dan `dekan` (setara `director`, lintas semua prodi).
- **Hak tulis terbatas Verifikator:** `verificator`/`verifier` saat ini hanya read-only; perlu diizinkan menulis pada `/scoring/manual` (`DRAFT` saja) dan `/scoring/comments`, namun tetap ditolak untuk mengubah submission/master/finalisasi.
- **Proteksi skor FINAL:** Mesin kalkulasi ulang otomatis harus mengecek dan **tidak menimpa** skor `MANUAL` atau `OVERRIDE` berstatus `FINAL`.
- **OAuth Google `callbackUri`:** Perlu memastikan origin lokal (`http://localhost:5173/accounts/auth/callback/google`) dan produksi terdaftar di whitelist `callbackUri` & Google Cloud Console.

---

## 5. Kekurangan Kontrak OpenAPI, Seed Master & Mesin Skoring

- **OpenAPI `/openapi/json`:** `components.schemas` dan `responses` schema pada banyak endpoint masih kosong; deskripsi `GET /accounts/auth/callback/google` tidak konsisten dengan respons aktual yang mengembalikan JWT `data[0].token`; skema baru (`scoring_result`, `department_pics`, dll.) belum tersinkron.
- **Dokumentasi ekstensi file upload:** Daftar ekstensi yang diizinkan saat unggah file belum terdokumentasi di OpenAPI.
- **Seed Master Data (Fase 4):** 17 kategori + 1 kategori ke-18 (`Bukti Keberdampakan` tipe `DOKUMEN`) dan kebutuhan data dari *Pendataan Rutin* belum di-seed ke DB.
- **Seed 18 Indikator AMI (Fase 5):** `scoring_parameters` (`S1`, `D4`, `D3` provisional) dan 18 metode skoring AMI (termasuk penanda `is_provisional` dan data contoh untuk `#REF!`) belum di-seed ke DB.
- **Uji validator formula:** Validator formula backend perlu dipastikan menerima pola `min/max` clamp dan percabangan (`iif` / ternary) yang dipakai pada 18 indikator AMI.

---

## 6. Bug Kritis Eksisting di Kode Backend

- **`500 Internal Server Error` pada `POST /submissions/getalllist`:** `backend/src/modules/submissions/repositories/getAllSubmissions.repository.ts` masih melakukan `select` kolom `accountIdSubmitter` yang tidak cocok dengan `schema.prisma` aktif (`Unknown field accountIdSubmitter`), serta potensi ketidaksinkronan serupa pada repository terkait (`getSpecific`, `history`, `create`, `review`, `departments`, `scoring`).
- **Prisma Client & Typecheck:** `bunx prisma generate` perlu dijalankan ulang setelah sinkronisasi `schema.prisma` & repository agar `bunx tsc --noEmit` di `backend/` bersih tanpa error.
