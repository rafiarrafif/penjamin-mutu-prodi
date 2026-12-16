# Changelog — SIMUTU Frontend

## [Unreleased] - 2024-01-XX

### ✨ Added

- **Halaman Manajemen Akun** (`/accounts`):
  - Melihat semua akun (active, deleted, unverified) dalam satu halaman
  - Filter status: Semua/Aktif/Belum Diverifikasi/Dihapus
  - Search: nama, email, atau NIP
  - Badge status akun dengan warna (Aktif 🟢 / Belum Diverifikasi 🟡 / Dihapus 🔴)
  - **Tombol "Aktifkan Kembali"** untuk director pada akun yang dihapus (dengan dialog konfirmasi)
  - Akses: Admin & Director via menu "Akun & Provisi" di section ADMINISTRASI

- **Hook `useAccountsQuery(includeDeleted)`**:
  - Query untuk mendapatkan daftar semua akun
  - Saat ini pakai `/accounts/find` sebagai fallback (hanya active)
  - Siap untuk endpoint baru `POST /accounts/getalllist` atau filter `include_deleted` pada `/accounts/find`

- **Hook `useReactivateAccountMutation()`**:
  - Mutation untuk reactivate deleted account (set `deleted_at = null`)
  - Saat ini mock response (500ms delay)
  - Siap untuk endpoint baru `POST /accounts/reactivate`
  - Permission: hanya director

- **RBAC Functions**:
  - `canCrudAccounts(role)` — Admin & Director
  - `canReactivateAccounts(role)` — Director only

- **Dokumentasi**:
  - `docs/FEATURE-ACCOUNTS-MANAGEMENT.md` — Spesifikasi lengkap fitur accounts management & reactivation
  - `docs/permintaan-ke-backend.md` — Entry #17 & #18 untuk backend request

### 🔧 Fixed

- **T21 — Fallback `active_members` di halaman detail departemen tab Anggota**:
  - Hapus fallback ke `active_members` yang tidak punya email
  - Langsung tampilkan error atau empty state jika `membersQuery` gagal/kosong
  - Data members sekarang selalu dari `/departments/members/getlist` yang lengkap (ada email)

### 🎨 Improved

- **T01–T20 — Penyesuaian schema & halaman scoring**:
  - Selaraskan `ScoringResultSchema` & `ScoringMethodSchema` dengan OpenAPI terdeploy
  - Halaman scoring sekarang pakai embed `method` dan `submission` dari respons
  - Abort scoring pakai `submission_id + scoring_method_id` yang benar
  - Tombol Copot PIC di tab PIC departemen
  - Banner 500 di halaman submissions untuk dosen
  - Filter submissions dosen otomatis (hanya PIC terkait)
  - Kolom anggota & PIC count di tabel departemen
  - `refetchOnMount: 'always'` di members query

---

## Backend Requirements (Pending)

Fitur-fitur di atas sudah diimplementasikan di frontend dan **siap digunakan** begitu backend menyediakan endpoint berikut:

1. **`POST /accounts/getalllist`** atau tambahkan filter `include_deleted: boolean` pada `POST /accounts/find`
   - Response harus include `deleted_at`, `is_verified`, `created_at`, `updated_at`
   - Pagination & search tetap didukung

2. **`POST /accounts/reactivate`**
   - Request body: `{operationType: "UPDATE", email: "..."}`
   - Set `deleted_at = null` pada akun
   - Permission: hanya director
   - Response: `200 OK` dengan data akun yang direactivate
   - Audit log: catat action reactivate di `action_logs`

Referensi lengkap: `docs/permintaan-ke-backend.md` entry #17 & #18.
