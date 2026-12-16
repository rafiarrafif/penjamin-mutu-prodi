# Inventaris API SIMUTU — Sudah Ada vs Belum Ada di Backend

Dokumen ini memisahkan seluruh endpoint API yang **sudah tersedia** di backend (`api.generated.ts` / OpenAPI `https://server0.simutu.my.id/openapi/json`) dan yang **belum ada** (endpoint baru Multi-Prodi, Skoring Manual, Komentar, Riwayat pada `openapi-backend-v3-multiprodi.json`, serta gap operasional dari `permintaan-ke-backend.md`).

---

## A. API yang Sudah Ada di Backend (58 Endpoint OpenAPI)

Seluruh endpoint memakai pola POST-RPC (`operationType`: `CREATE | READ | UPDATE | DELETE`), kecuali callback OAuth Google (`GET`).

### 1. Autentikasi & Akun (`/accounts/*`, `/session/*`)
- `POST /accounts/auth/request/google` — Meminta URL OAuth Google (mendukung `callbackUri`).
- `GET /accounts/auth/callback/google` — Callback OAuth Google, menghasilkan sesi & JWT `bearerAuth`.
- `POST /session/current` — Mengambil data sesi & profil akun aktif.
- `POST /sessions/revokecurrent` — Logout / mencabut sesi aktif saat ini.
- `POST /accounts/` — Membuat akun baru.
- `POST /accounts/approvalprovision` — Menyetujui/aktivasi akun (`is_verified`).
- `POST /accounts/editfromadmin` — Mengubah data/peran akun oleh Admin/Direktur.
- `POST /accounts/deletefromadmin` — Menghapus akun oleh Admin/Direktur.
- `POST /accounts/selfedit` — Pengguna mengubah profilnya sendiri.

### 2. Departemen & PIC (`/departments/*`)
- `POST /departments/` — Membuat departemen baru.
- `POST /departments/getalllist` — Daftar seluruh departemen.
- `POST /departments/getspecific` — Detail departemen beserta anggota & PIC.
- `POST /departments/edit` — Mengubah departemen.
- `POST /departments/delete` — Menghapus departemen.
- `POST /departments/members/assign` — Menugaskan akun ke departemen.
- `POST /departments/members/getlist` — Daftar anggota departemen.
- `POST /departments/members/unassign` — Mengeluarkan akun dari departemen.
- `POST /departments/pics/assign` — Menugaskan departemen sebagai PIC kebutuhan data.
- `POST /departments/pics/unassign` — Mencabut penugasan PIC departemen.

### 3. Master Dokumen (`/documents/*`)
- **Kategori:** `/documents/categories/`, `/edit`, `/delete`, `/getalllist`, `/getspecific`
- **Frekuensi:** `/documents/frequencies/`, `/edit`, `/delete`, `/getalllist`
- **Periode:** `/documents/periods/`, `/edit`, `/delete`, `/getalllist`
- **Kebutuhan Data:** `/documents/requirements/`, `/edit`, `/delete`, `/getalllist`, `/getspecific`
- **Kolom Template CSV:** `/documents/requirements/columns/`, `/edit`, `/delete`, `/getlist`, `/download`

### 4. Submissions & Entries (`/submissions/*`, `/entries/*`)
- `POST /submissions/` — Mengunggah submission baru (multipart file). *(Catatan: belum mendukung `program_id` & `program_requirements`)*
- `POST /submissions/getalllist` — Daftar submission. *(Catatan: belum memfilter `program_id`)*
- `POST /submissions/getspecific` — Detail satu submission.
- `POST /submissions/history` — Daftar versi submission berdasarkan `(data_requirement_id, period_id)`. *(Catatan: belum menyertakan `program_id` dan `submission_status_history` append-only)*
- `POST /submissions/review` — Review submission (`accept | reject | revision`). *(Catatan: belum memicu ETL miniworld saat `accept` maupun mendukung peran `kaprodi`)*
- `POST /entries/download` — Mengunduh file entry dalam format base64 JSON.
- `POST /entries/setsecret` — Mengubah status rahasia (`is_secret`) entry.

### 5. Scoring Otomatis (`/scoring/scoring/*`)
- **Metode Scoring:** `/scoring/scoring/methods/`, `/edit`, `/delete`, `/getalllist`, `/getspecific`
- **Hasil Scoring:** `/scoring/scoring/results/calculate`, `/abort`, `/getalllist`, `/getspecific`

---

## B. API yang Belum Ada di Backend (Perlu Dibuat / Diperluas)

Saat ini endpoint di bawah ditangani oleh **BFF Fallback lokal** (`frontend/src/server/multiprodi-bff.ts` -> `.data/multiprodi-store.json`) atau penangan sementara di frontend sesuai kontrak [openapi-backend-v3-multiprodi.json](./openapi-backend-v3-multiprodi.json).

### B.1 Endpoint Baru untuk Multi-Prodi, Coverage, Skoring Manual, Komentar & Riwayat

| Endpoint | Fungsi & Kegunaan | Hak Akses (RBAC) | Catatan Teknis |
|---|---|---|---|
| `POST /programs` | **CRUD Master Program Studi & Fakultas.** Mengelola entitas `programs` (`code` seperti `SD-S1`, `name`, `level` S1/D3/D4/S2/FAKULTAS, `kind` PRODI/FAKULTAS, `is_active`). Diperlukan agar sistem mengenal prodi sebagai unit yang dinilai (Keputusan K1–K2). | **Tulis:** Admin, Dekan/Direktur<br>**Baca:** Semua peran login | Kode `code` unik; mendukung `FAKULTAS` sebagai baris prodi pseudo untuk data level fakultas. |
| `POST /programs/members` | **Keanggotaan Akun ↔ Prodi (`account_programs`).** Mengatur dosen PIC atau Kaprodi mana saja yang terikat ke suatu prodi, mendukung tambah satuan dan **bulk CSV** (`email,program_code,fullname`). | **Tulis:** Admin<br>**Baca:** Semua peran (sesuai cakupan) | Menjadi dasar isolasi RBAC lintas prodi dan penguncian otomatis pemilih prodi pada form unggah. |
| `POST /programs/requirements` | **Matriks Kewajiban Prodi (`program_requirements`).** Menentukan kebutuhan data mana yang wajib (`is_active`) diisi oleh masing-masing prodi (sehingga prodi tidak ditagih kebutuhan data yang bukan cakupannya). | **Tulis:** Admin, Dekan/Direktur<br>**Baca:** Semua peran login | Jika submission dikirim ke kebutuhan yang tidak aktif di `program_requirements` prodi tersebut, backend wajib menolak. |
| `POST /coverage` | **Monitoring Kepatuhan Pengumpulan (`vw_program_coverage`).** Mengembalikan matriks status (`belum`, `menunggu_review`, `accept`, `revision`, `reject`, `is_late`) untuk setiap kombinasi Prodi × Kebutuhan Data × Periode. | Semua peran sesuai cakupan prodi | Dipakai halaman `/coverage` untuk kartu progres, matriks warna, ekspor CSV "belum mengumpulkan", dan kirim pengingat ke PIC prodi. |
| `POST /submissions/history` *(Perluasan)* | **Timeline Versi & Riwayat Status Append-Only.** Mengembalikan riwayat perubahan status (`submission_status_history`: `from_status -> to_status`, `actor_id`, `note`, `is_backfill`, `created_at`) per `(requirement_id, period_id, program_id)`. | Sesuai RBAC & isolasi `is_secret` | Endpoint `/submissions/history` lama baru mengembalikan daftar versi submission tanpa tabel `submission_status_history` dan tanpa `program_id`. |
| `POST /scoring/results` | **Hasil Skor Multi-Prodi & Agregat Lv2.** Membaca hasil skor per `program_id` & `period_id` (Lv1) sekaligus mode agregat rata-rata antar-prodi (Lv2), lengkap dengan kolom `source` (`AUTO`/`MANUAL`/`OVERRIDE`), `auto_score`, `final_score`, `status` (`DRAFT`/`FINAL`), dan `is_provisional`. | Admin, Dekan/Direktur, Verifikator (serta Dosen/Kaprodi untuk prodinya) | Membedakan skor otomatis dan skor final yang disahkan. |
| `POST /scoring/manual` | **Input Skor Manual & Override.** Memungkinkan Verifikator menginput skor manual (`0–4`, status `DRAFT`) dan Admin/Dekan/Direktur memfinalkan atau meng-override (`FINAL`). | **DRAFT:** Verifikator<br>**FINAL/OVERRIDE:** Admin, Dekan/Direktur | **Alasan (`manual_reason`) wajib.** Otomatis membuat komentar `KEPUTUSAN`, mencatat `scoring_result_history`, dan mengirim notifikasi ke PIC prodi. Kalkulasi ulang otomatis tidak menimpa skor `FINAL`. |
| `POST /scoring/comments` | **Utas Komentar per Hasil Skor (`scoring_comments`).** Diskusi antara Verifikator, Admin/Dekan, Kaprodi, dan Dosen PIC pada suatu hasil skor (`CATATAN`, `PERTANYAAN`, `KEPUTUSAN`), mendukung balasan (`parent_id`) dan hapus lunak (`deleted_at`). | Peran dengan akses ke prodi terkait; hapus lunak oleh penulis atau Admin | Edit komentar dicatat ke `action_logs`. |
| `POST /scoring/history` | **Timeline Riwayat Skor Append-Only (`scoring_result_history`).** Mencatat setiap event `CALCULATED`, `RECALCULATED`, `MANUAL_SET`, `OVERRIDDEN`, `FINALIZED`, `CANCELLED` beserta `old_score`, `new_score`, aktor, dan alasan. | Sesuai RBAC prodi terkait | Dilindungi trigger database agar tidak bisa diubah/dihapus. |

### B.2 Perluasan Endpoint Eksisting yang Belum Diimplementasikan Backend
1. `POST /submissions/` & `POST /submissions/getalllist`: Menambahkan `program_id` (wajib setelah backfill), auto-increment `version` per `(data_requirement_id, period_id, program_id)`, penanda `is_late`, validasi `program_requirements`, dan isolasi `is_secret` lintas prodi.
2. `POST /submissions/review`: Menambahkan dukungan peran `kaprodi` (untuk prodinya), pencatatan ke `submission_status_history`, serta pemicu **ETL ke `simutu_miniworld`** saat status menjadi `accept`.

### B.3 Gap Operasional Lainnya (dari `permintaan-ke-backend.md`)
- **Daftar & Pencarian Akun (`POST /accounts/getalllist`):** Belum ada endpoint untuk mencari akun (Nama/NIP/`uuid`) atau filter `is_verified`; frontend sementara memakai cache IndexedDB lokal.
- **Antrean Permohonan Akses (`/admin-requests`):** Belum ada endpoint untuk menyimpan permintaan role dari pengguna baru yang terkena `401 Invalid account`; sementara disimpan BFF di `.data/admin-requests.json`.
- **Daftar PIC Terdedikasi (`POST /departments/pics/getlist`):** Belum ada endpoint khusus daftar PIC.
- **Tasklist Pribadi (`CRUD /tasks`):** Belum ada endpoint sinkronisasi tugas lintas perangkat; sementara disimpan di IndexedDB klien.
- **Unduh File Biner (`GET /entries/download` streaming):** Saat ini masih mengembalikan base64 dalam JSON.
- **Pengingat / Notifikasi Coverage (`POST /notifications/send`):** Belum ada endpoint kirim pengingat langsung ke PIC prodi dari halaman Coverage.
