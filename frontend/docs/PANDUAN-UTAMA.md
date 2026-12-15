# Panduan Utama Penyusunan Frontend SIMUTU (SPM-Prodi)

Dokumen ini adalah **panduan tunggal** untuk menyusun kode dan tampilan frontend agar hasilnya konsisten dan stabil. Disusun dari pola yang sudah berjalan di codebase. Semua kode baru wajib mengikuti dokumen ini; kalau dokumen ini dan kode lama bertentangan, ikuti dokumen ini dan perbaiki kode lamanya sekaligus.

---

## 1. Aturan mutlak

1. **Jangan pernah mengubah, membuat, atau menghapus apa pun di folder `backend/`.** Kebutuhan perbaikan backend dicatat di `frontend/docs/permintaan-ke-backend.md`, bukan dieksekusi.
2. **Kontrak API resmi adalah OpenAPI backend terdeploy:** `https://server0.simutu.my.id/openapi` (JSON: `https://server0.simutu.my.id/openapi/json`). Snapshot tersimpan di `frontend/docs/openapi-backend.json`. Backend di repo bisa tertinggal dari yang terdeploy — sebelum memakai endpoint, cek dulu di snapshot/OpenAPI.
3. Semua komunikasi ke backend **harus** lewat proxy BFF (`/api/proxy/...`), tidak pernah direct ke origin backend dari browser.

## 2. Stack & tooling

| Lapis | Teknologi |
|---|---|
| Runtime & package manager | Bun (script: `bun --bun run dev`) |
| Bundler | Vite 7 (`vite.config.ts`, alias `@` → `./src`) |
| UI | React 19, react-router-dom 7 (SPA `BrowserRouter`) |
| Data | TanStack Query v5 |
| Form & validasi | react-hook-form + zod (`@hookform/resolvers`) |
| Styling | Tailwind CSS v4 (`@import "tailwindcss"` di `src/app/globals.css`, tanpa file config JS) |
| BFF | Middleware Vite di `src/server/` (`bff.ts`, `vite-bff-plugin.ts`) |
| Test | Vitest + Testing Library + msw; e2e Playwright |

Perintah wajib sebelum dianggap selesai: `bun run typecheck`, `bun run lint`, `bun run test`.

## 3. Struktur folder & penamaan

```
src/
  app/                     # halaman (routing manual di App.tsx, folder ala Next)
    (public)/              # halaman tanpa auth: landing, login, auth/callback, contact-admin
    (app)/                 # halaman protected: dashboard, submissions, master/, accounts, dst.
      <fitur>/page.tsx     # file halaman selalu bernama page.tsx
      <fitur>/[id]/page.tsx
    layout.tsx             # guard auth + AppShell
  components/
    ui/                    # primitif generik (button, card, form-field, alert-banner, toast)
    layout/                # kerangka halaman (AppShell, PublicShell, BrandLockup)
    shared/                # komposit reusable (DataTable, PageHeader, FormDialog, RoleGate, ...)
    <domain>/              # komposit khusus domain (accounts/, dashboard/, ...)
  features/<domain>/       # logika fitur: use-<domain>.ts (hooks Query/Mutation), form schema, cache
  lib/
    api/                   # client.call(), envelope, errors, schemas/ (zod per domain)
    adapters/payload.ts    # normalisasi payload (emptyStringToNull, toIsoDateOnly, ...)
    auth/cookies.ts         # nama cookie sesi & opsi
    directory/             # cache identitas akun (idb-keyval)
  server/                  # BFF (Node-side, tanpa akses DOM browser)
  types/api.generated.ts   # tipe hasil generate dari OpenAPI
```

Aturan penamaan:
- File komponen: `PascalCase.tsx`; file modul non-komponen: `kebab-case.ts`.
- Hook query: `useXQuery`; hook mutation: `useXMutation` — keduanya di `features/<domain>/use-<domain>.ts`.
- Query key diekspor sebagai konstanta (`export const DEPARTMENTS_KEY = ['departments'] as const`) plus helper ber-parameter (`departmentKey(id)`).
- Semua file yang dipakai React mulai dengan `'use client'` (konsisten dengan kode ada, meski Vite tidak memerlukannya).
- Impor path pakai alias `@/...`, bukan relative menyeberang domain.

## 4. Pola akses API (WAJIB)

Kontrak respons backend selalu berbentuk envelope:

```ts
{ success: boolean, status: number, message: { title, description }, data: unknown[], errors?: [] }
```

Cara memanggil endpoint — selalu lewat `call()` dari `@/lib/api/client`:

```ts
const res = await call('/departments/getalllist', 'READ', undefined, {
  schema: DepartmentSchema,        // zod schema item data[0..n], WAJIB untuk data terstruktur
})
return res.data                     // array hasil ter-validasi
```

- Method default `POST`; semua endpoint backend berupa POST RPC dengan `operationType` (`READ` / `CREATE` / `UPDATE` / `DELETE`) yang otomatis disisipkan `call()`.
- **Field body pakai snake_case** persis seperti OpenAPI (`department_id`, `data_requirement_id`, `include_ended`); field respons di-normalize ke camelCase lewat `.transform()` di zod schema (`src/lib/api/schemas/`).
- Zod schema respons menoleransi dua gaya penamaan backend (`isVerified` / `is_verified`, `phoneNo` / `phone_no`) lalu menyatukannya — ikuti pola ini di schema baru.
- Error selalu berupa `ApiError` (`@/lib/api/errors`); untuk tampilkan ke user pakai `normalizeApiError()` dari `@/lib/adapters/payload`.
- 401 ditangani global (event `simutu:auth-unauthorized` → sesi dibersihkan → ke `/login`). Jangan handle 401 per-query.
- Upload file: `callMultipart()` / komponen `FileDropzone`, batas 10 MB (BFF menolak 413 di atas ~11 MB multipart).

Mutasi + invalidation standar:

```ts
export function useEditDepartmentMutation(departmentId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input) => call('/departments/edit', 'UPDATE', { ...input }, { schema: DepartmentSchema }),
    onSuccess: (_res, vars) => {
      void queryClient.invalidateQueries({ queryKey: DEPARTMENTS_KEY })
      void queryClient.invalidateQueries({ queryKey: departmentKey(vars.department_id) })
    },
  })
}
```

- `enabled: Boolean(id)` untuk query yang butuh parameter.
- Data akun (nama/email/role) yang lewat respons apapun di-upsert ke `@/lib/directory/account-directory` supaya UI lain tidak perlu fetch ulang.

## 5. Arsitektur halaman & sesi

- Routing manual di `App.tsx`: rute publik eksplisit, rute protected dibungkus `<Route element={<ProtectedAppLayout />}>`; halaman berat di-`lazy()` + `Suspense`.
- Sesi: `SessionProvider` + `useSession()` (`@/features/session/session-context`) — sumber tunggal `account`, `role`, `isLoading`, `logout`. Jangan simpan role di state lokal.
- RBAC: seluruh cek permission lewat helper di `@/features/session/rbac.ts` berbasis level role: `lecturer 0 < verifier/verificator 1 < admin 2 < director 3`. Gate di JSX pakai `<RoleGate>`, gate data pakai helper. Jangan hardcode string role di komponen.

### 5.1 Matriks akses resmi (sumber: pemilik produk)

| Kemampuan | Dosen (lecturer) | Verifikator | Admin | Direktur |
|---|---|---|---|---|
| Read & search departemen, periode, frekuensi, kategori, kebutuhan data, user (non-deleted) | ya | ya | ya | ya |
| CRUD master data (kategori, frekuensi, periode, kebutuhan, kolom, metode scoring) | tidak | tidak | ya | ya |
| Kelola departemen (anggota, PIC) | tidak | tidak | ya | ya |
| CRUD submission | ya, hanya kebutuhan data yang menjadi PIC departemen aktifnya | tidak | ya | ya |
| Trigger & abort scoring | ya, hanya kebutuhan data terhubung departemen aktifnya | tidak | ya | ya |
| Toggle secret entry | ya (submission terkait penugasan) | tidak | ya | ya |
| Review submission | tidak | tidak | ya | ya |
| CRUD akun user | tidak | tidak | ya | ya |
| Approval provision & ubah role | tidak | tidak | **tidak** | ya |
| Akses & edit akun sendiri | ya | ya | ya | ya |

Prinsip penyajian: aksi yang tidak dimiliki role disembunyikan; halaman/data yang masih relevan tetap ditampilkan dalam mode baca. Batasan penugasan dosen dihitung oleh hook `useMyDepartmentScopeQuery()` (`@/features/session/use-my-scope.ts`) — departensi aktif akun + kebutuhan data PIC-nya.
- Redirect akun bermasalah selalu ke `/contact-admin` dengan parameter URL `reason`, `status`, `title`, `description` — ikuti pola yang ada.
- Logout memanggil `/sessions/revokecurrent` (404 dianggap sukses), lalu membersihkan semua cache.

## 6. Design system

### 6.1 Token (satu-satunya sumber warna)

Didefinisikan sebagai `@theme inline` di `src/app/globals.css` — pakai nama token, **jangan warna hex baru** kecuali menambah token:

- Kanvas & permukaan: `canvas`, `surface`, `surface-tinted`, `surface-subtle`, `surface-readonly`, `table-head`, `nav-active`
- Garis: `border-default`, `border-strong`, `border-tinted`
- Teks: `ink-primary`, `ink-secondary`, `ink-muted`, `ink-subtle`
- Brand: `brand-deep` (#064E73), `brand-teal`, `brand-action` (#499FD1), `accent-yellow`
- Status: `danger-*`, `success-*`, `warning-*` (pasangan soft/border/text)

### 6.2 Tipografi & bentuk

- Font: **Plus Jakarta Sans** (mono: JetBrains Mono, untuk angka/kode saja).
- Ukuran teks utama: 12–14 px (`text-[12px]`, `text-[12.5px]`, `text-[13.5px]`, `text-[14px]`); judul halaman ~22–28 px, tracking negatif untuk judul besar.
- Radius: kecil 6–8 px (`rounded-[6px]`, `rounded-[8px]`), kartu 10 px. Tidak ada radius besar.
- Shadow halus dan rendah (contoh: `shadow-[0_1px_2px_rgba(16,42,67,0.04)]`), tidak pernah shadow tebal.
- Angka statistik: `tabular-nums`; desimal Indonesia pakai koma (`.toFixed(2).replace('.', ',')`).

### 6.3 Komponen wajib dipakai (jangan tulis ulang)

- `Button` — varian: `action`, `deep`, `outline`, `ghost`, `danger`, `danger-outline`, `google`; ukuran `sm/md/lg`. Loading state via `isLoading` + `loadingText`, spinner otomatis.
- `Card`, `CardTitle`, `CardDescription`; banner error `DangerBanner` / status via `alert-banner`.
- `PageHeader` (eyebrow = label role uppercase, title, description, actions) di tiap halaman (app).
- `DataTable`, `TableSkeleton`, `EmptyState`, `StatusBadge`, `SegmentedTabs`, `ConfirmDialog`, `FormDialog`, `ActionModal`, `FileDropzone`, `UserSearchSelect` (pencarian akun via `/accounts/find`).
- Kerangka: halaman publik dibungkus `PublicNavbar`/`PublicFooter` (PublicShell); halaman app dibungkus `AppShell` (sidebar grup + badge antrean review).

### 6.4 Bahasa & tone UI

- Seluruh copy UI **bahasa Indonesia** formal-santai, istilah resmi: Direktur, Admin, Verifikator, Dosen (`formatRoleLabel`).
- Pesan error memetakan status server ke narasi manusiawi lewat `getStatusLabel`; jangan tampilkan pesan mentah backend ke pengguna.

## 7. Fitur BFF lokal (notifikasi, audit, login log)

Tiga fitur berjalan sepenuhnya di BFF (`src/server/bff.ts`), tanpa endpoint backend, disimpan di `.data/` (best-effort, skip di lingkungan read-only):

| Fitur | Endpoint BFF | Siapa yang bisa |
|---|---|---|
| Baca notifikasi | `GET /api/notifications` | Semua user terautentikasi (difilter per role audience) |
| Kirim notifikasi | `POST /api/notifications` | Admin & Direktur |
| Audit log | `GET /api/audit-logs` | Admin & Direktur |
| Log login gagal | `GET /api/failed-login-logs` | Admin & Direktur |

Audit log ditulis otomatis oleh `handleProxy` untuk setiap operasi `CREATE`/`UPDATE`/`DELETE` via BFF. Log login gagal ditulis oleh `handleApiAuthCallback` dan `handleGoogleCallbackRedirect`.

Halaman di frontend: `/notifications` (semua user) dan `/audit` (admin/direktur).

## 8. Capability probing

Karena versi backend terdeploy dapat memblokir role lebih ketat dari kode lokal, frontend memakai `useCapabilities()` (`src/features/session/use-capabilities.ts`): probe satu kali per sesi ke setiap endpoint read, tangkap 401/403 → sembunyikan menu/halaman terkait tanpa error. Probe 5xx dianggap sementara — halaman tetap tampil dan error ditangani masing-masing halaman.

Pola "forbidden → sembunyikan" di halaman: `isForbiddenError(query.error)` mengembalikan `true` untuk 401/403, lalu render `<FeatureUnavailable />` sebagai ganti DangerBanner.

## 9. Checklist fitur baruSebelum menambah halaman/endpoint, urutan wajib:

1. Cek endpoint ada di `docs/openapi-backend.json` (atau refresh dari `/openapi/json`). Kalau tidak ada: catat kebutuhan di `permintaan-ke-backend.md`, jangan karaoke kontrak.
2. Definisikan zod schema respons di `lib/api/schemas/<domain>.ts`.
3. Buat/tambahkan hook di `features/<domain>/use-<domain>.ts` (query key konstanta + invalidation).
4. Buat halaman di `app/(app)/<fitur>/page.tsx`, daftarkan rute (lazy) di `App.tsx`, tentukan nav & visibility berdasar rbac.
5. Gunakan komponen §6.3 dan token §6.1 — tidak ada styling improvisasi.
6. Jalankan `typecheck`, `lint`, `test`; tambahkan test msw bila hook baru.

## 10. Hal yang dilarang

- Menyentuh folder `backend/` dalam bentuk apapun.
- `fetch()` langsung ke backend dari browser (harus lewat `/api/proxy/` atau handler BFF).
- Menyimpan role/permission hasil hardcode, atau menggandakan cek RBAC di luar `rbac.ts`.
- Menambah warna/font/ukuran di luar token `globals.css`.
- Menyimpan data sesi/token di localStorage — sesi hanya via cookie httpOnly `simutu_session_token` yang dikelola BFF.
