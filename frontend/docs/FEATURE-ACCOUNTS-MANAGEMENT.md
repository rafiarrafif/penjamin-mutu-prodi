# Feature: Account Management & Reactivation

Fitur manajemen akun lengkap dengan kemampuan melihat semua akun (termasuk yang sudah dihapus) dan reaktivasi akun yang dihapus.

## Status: 🟡 Sebagian (Menunggu Backend)

- ✅ **UI & Frontend Logic:** Selesai
- ⏳ **Backend Endpoints:** Belum tersedia

---

## Fitur yang Diimplementasikan

### 1. Halaman `/accounts` — Manajemen Akun

**Route:** `/accounts`  
**Akses:** Admin & Director (via `canManageAccounts(role)`)

**Fitur:**
- Menampilkan daftar semua akun dalam tabel interaktif (`DataTable`)
- Filter status:
  - **Semua Status** — Semua akun (active, deleted, unverified)
  - **Aktif & Terverifikasi** — Hanya akun yang `is_verified = true` dan `deleted_at = null`
  - **Belum Diverifikasi** — Akun dengan `is_verified = false`
  - **Dihapus** — Akun dengan `deleted_at != null`
- Search box: cari berdasarkan nama, email, atau NIP
- Kolom tabel:
  - Nama Lengkap (+ NIP jika ada)
  - Email
  - Role
  - Status (badge warna: Aktif/Belum Diverifikasi/Dihapus)
  - Tanggal dibuat
  - Aksi (tombol "Aktifkan Kembali" untuk director pada akun yang dihapus)

### 2. Reactivate Deleted Account

**Tombol:** "Aktifkan Kembali" (hanya tampil untuk director pada akun dengan `deletedAt`)  
**Akses:** Hanya Director (`canReactivateAccounts(role)`)

**Flow:**
1. Director klik tombol "Aktifkan Kembali" pada baris akun yang dihapus
2. Muncul dialog konfirmasi dengan nama dan email akun
3. Setelah konfirmasi, kirim request ke `POST /accounts/reactivate` dengan body:
   ```json
   {
     "operationType": "UPDATE",
     "email": "user@example.com"
   }
   ```
4. Backend set `deleted_at = null` pada akun tersebut
5. Frontend invalidate query `['accounts']` agar daftar terupdate
6. Tampilkan toast sukses

---

## Hooks & API

### `useAccountsQuery(includeDeleted: boolean)`

Query untuk mendapatkan daftar semua akun.

**Parameter:**
- `includeDeleted`: `true` untuk include deleted accounts, `false` hanya active

**Backend Endpoint (Saat Ini):**
- Sementara pakai `POST /accounts/find` dengan `search: ''` dan `limit: 500`
- Hanya mengembalikan akun aktif (tidak ada deleted)

**Backend Endpoint (Target):**
- `POST /accounts/getalllist` dengan body:
  ```json
  {
    "operationType": "READ",
    "include_deleted": true
  }
  ```
- Atau tambahkan filter `include_deleted` pada `POST /accounts/find`

**Response Schema:**
```typescript
{
  success: true,
  status: 200,
  message: { title: "...", description: "..." },
  data: [
    {
      id: "uuid",
      fullname: "John Doe",
      email: "john@example.com",
      nip: "123456789012345678" | null,
      role: "lecturer" | "admin" | "director" | "verificator",
      sex: "male" | "female",
      is_verified: true,
      deleted_at: null | "2024-01-15T10:30:00Z",
      created_at: "2023-12-01T08:00:00Z",
      updated_at: "2024-01-10T14:20:00Z"
    }
  ]
}
```

### `useReactivateAccountMutation()`

Mutation untuk reactivate deleted account.

**Backend Endpoint (Target):**
```
POST /accounts/reactivate
```

**Request Body:**
```json
{
  "operationType": "UPDATE",
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "status": 200,
  "message": {
    "title": "Akun berhasil direaktivasi",
    "description": "Akun user@example.com telah diaktifkan kembali."
  },
  "data": [{ "email": "user@example.com" }]
}
```

**Permission:** Hanya `director`

**Implementasi Sementara:**
- Mock response dengan delay 500ms
- Invalidate `['accounts']` query setelah sukses

---

## RBAC Functions

### `canManageAccounts(role)`
- Admin & Director dapat akses halaman `/accounts`
- Returns: `hasMinimumRole(role, 'admin')`

### `canCrudAccounts(role)`
- Admin & Director dapat CRUD akun
- Returns: `hasMinimumRole(role, 'admin')`

### `canReactivateAccounts(role)`
- Hanya Director dapat reactivate deleted accounts
- Returns: `hasMinimumRole(role, 'director')`

---

## UI Components

### Banner Informatif

Halaman menampilkan 2 banner:

1. **Fitur dalam pengembangan** (`InfoBanner`)
   - Memberitahu user bahwa endpoint backend belum tersedia
   - Saat ini hanya menampilkan akun aktif dari `/accounts/find`

2. **Permintaan endpoint backend** (`InfoBanner`)
   - Dokumentasi endpoint yang dibutuhkan:
     - `POST /accounts/getalllist` atau filter `include_deleted` pada `/accounts/find`
     - `POST /accounts/reactivate`

### Status Badge

Akun ditampilkan dengan badge warna sesuai status:
- 🟢 **Aktif** — `is_verified = true` & `deleted_at = null`
- 🟡 **Belum Diverifikasi** — `is_verified = false` & `deleted_at = null`
- 🔴 **Dihapus [tanggal]** — `deleted_at != null`

---

## Integration Checklist

Ketika backend siap:

- [ ] Ganti `useAccountsQuery` untuk pakai endpoint `POST /accounts/getalllist` atau `POST /accounts/find` + `include_deleted`
- [ ] Ganti `useReactivateAccountMutation` untuk pakai endpoint `POST /accounts/reactivate`
- [ ] Hapus mock delay 500ms di `useReactivateAccountMutation`
- [ ] Hapus banner "Fitur dalam pengembangan"
- [ ] Update banner "Permintaan endpoint backend" menjadi changelog/release notes
- [ ] Test dengan akun deleted real dari backend
- [ ] Verify permission: hanya director yang bisa reactivate
- [ ] Verify audit log: reactivate action tercatat di `action_logs`

---

## Testing

### Manual Testing Scenarios

**Admin:**
1. Login sebagai admin
2. Buka `/accounts`
3. ✅ Halaman tampil dengan daftar akun aktif
4. ✅ Filter status berfungsi
5. ✅ Search box berfungsi
6. ❌ Tombol "Aktifkan Kembali" tidak tampil (admin tidak punya akses)

**Director:**
1. Login sebagai director
2. Buka `/accounts`
3. ✅ Halaman tampil dengan daftar akun (active + deleted jika endpoint ready)
4. ✅ Filter status "Dihapus" menampilkan akun deleted
5. ✅ Tombol "Aktifkan Kembali" tampil pada baris akun deleted
6. ✅ Klik tombol → dialog konfirmasi muncul
7. ✅ Konfirmasi → request terkirim → toast sukses → daftar terupdate
8. ✅ Akun yang direactivate kembali muncul di filter "Aktif"

**Lecturer/Verificator:**
1. ❌ Tidak bisa akses `/accounts` (menu tidak tampil)
2. ❌ Redirect ke `/dashboard` jika coba akses langsung

---

## Related Files

**Hooks:**
- `src/features/accounts/use-accounts.ts` — Query & mutation untuk accounts

**Pages:**
- `src/app/(app)/accounts/page.tsx` — Halaman manajemen akun

**RBAC:**
- `src/features/session/rbac.ts` — Permission functions

**Documentation:**
- `docs/permintaan-ke-backend.md` — Entry #17 & #18 untuk backend request

**Navigation:**
- `src/components/layout/AppShell.tsx` — Menu "Akun & Provisi" di section ADMINISTRASI
