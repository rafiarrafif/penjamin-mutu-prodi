# Laporan QA, Smoke Test, Kontrak API, dan Matriks A/B — SIMUTU Prodi Frontend

Tanggal verifikasi: `2026-12-11`  
Target frontend: `d:\Razan\kul\smt3\rsi\prak\web\penjamin-mutu-prodi\frontend`  
Target backend: `https://server0.simutu.my.id` (referensi kontrak: `docs/openapi-backend.json`)

---

## 1. Ringkasan Hasil Verifikasi Otomatis

| Jenis Pemeriksaan | Perintah | Hasil |
| --- | --- | --- |
| TypeScript Typecheck | `.\node_modules\.bin\tsc.cmd --noEmit` | **LOLOS** (`TYPECHECK OK`) |
| Unit, Contract & Smoke Tests | `.\node_modules\.bin\vitest.cmd run --testTimeout=15000` | **LOLOS** — 8 file tes, **40/40 tes lulus** (24.93s) |
| Production Bundle Build | `.\node_modules\.bin\vite.cmd build` | **LOLOS** — 2877 modul terkompilasi (`dist/` selesai dalam 17.04s) |
| Audit Kontrak OpenAPI | Pemindaian `call(...)` / `callMultipart(...)` terhadap `docs/openapi-backend.json` | **LOLOS** — 59 pemanggilan API dipindai, **0 endpoint hilang** |

---

## 2. Daftar Suite Tes (`frontend/tests/`)

1. **`tests/api-client.test.ts`** (5 tes): Validasi envelope API, error mapping, dan perilaku client.
2. **`tests/schemas.test.ts`** (12 tes): Validasi skema Zod untuk akun, dokumen, departemen, dan scoring.
3. **`tests/scoring-formula.test.ts`** (5 tes): Validasi formula `mathjs` standar (`mean`, `sum`, `count`, `min`, `max`, `median`, `round`), penolakan fungsi kustom yang tidak didukung server (`avg`, `countd`, `distinct`, `iif`, `zn`), parsing CSV multi-delimiter, serta kalkulasi tanggal akhir periode.
4. **`tests/submissions-v2.test.tsx`** (6 tes): Dekode base64 ke Blob, keamanan pratinjau MIME (PDF/PNG/JPEG), filter periode per frekuensi, `StatusBadge`, dan batas ukuran file `FileDropzone` (10 MB).
5. **`tests/rbac-forms.test.tsx`** (3 tes): `RoleGate` dan validasi form frekuensi/periode.
6. **`tests/shared-architecture.test.tsx`** (3 tes): `UserSearchSelect` (tampil Nama & NIP, emit UUID) dan `TasklistWidget`.
7. **`tests/contact-admin.test.tsx`** (2 tes): Tombol login Google dan halaman pemberitahuan kontak prodi saat akun belum terdaftar.
8. **`tests/system-smoke.test.ts`** (4 tes):
   - Audit otomatis seluruh 59 pemanggilan `call()` / `callMultipart()` di `src/` terhadap `docs/openapi-backend.json`.
   - Kontrak `proof_link` dan `is_public` pada `SubmissionSchema` dan `CreateSubmissionFormSchema`.
   - Matriks izin RBAC lintas 4 peran (`lecturer`, `verificator`, `admin`, `director`).
   - Validasi fungsi `mathjs` standar vs penolakan alias tidak didukung (`avg` -> saran `mean`).

---

## 3. Smoke Test Endpoint Backend Langsung

Pengujian non-destruktif terhadap `https://server0.simutu.my.id` tanpa token sesi untuk memastikan rute aktif dan tidak mengembalikan `404`:

| Method & Path | Status HTTP | Keterangan |
| --- | --- | --- |
| `GET /` | `200` | Server backend aktif |
| `POST /accounts/auth/request/google` | `200` | Endpoint OAuth Google tersedia |
| `POST /accounts/find` | `401` | Rute aktif, membutuhkan JWT |
| `POST /departments/getalllist` | `401` | Rute aktif, membutuhkan JWT |
| `POST /documents/requirements/getalllist` | `401` | Rute aktif, membutuhkan JWT |
| `POST /documents/periods/getalllist` | `401` | Rute aktif, membutuhkan JWT |
| `POST /submissions/getalllist` | `401` | Rute aktif, membutuhkan JWT |
| `POST /scoring/methods/getalllist` | `401` | Rute aktif, membutuhkan JWT |
| `POST /scoring/methods/` | `401` | Rute aktif, membutuhkan JWT |
| `POST /scoring/methods/edit` | `401` | Rute aktif, membutuhkan JWT |
| `POST /scoring/results/getalllist` | `401` | Rute aktif, membutuhkan JWT |

---

## 4. Matriks A/B Testing & Skenario Fungsional

### A. A/B Testing Peran Pengguna (RBAC)
| Fitur / Akses | Varian A: `lecturer` | Varian B: `verificator` | Varian C: `admin` | Varian D: `director` |
| --- | --- | --- | --- | --- |
| Baca data referensi (departemen, periode, frekuensi, kategori, kebutuhan data, user) | Ya | Ya (Read-only) | Ya | Ya |
| Upload & revisi submission | Ya (khusus PIC departemen aktif) | Tidak | Ya | Ya |
| Review submission (`accept` / `reject` / `revision`) | Tidak | Tidak | Ya | Ya |
| CRUD master data & metode scoring | Tidak | Tidak | Ya | Ya |
| Kelola departemen & penugasan PIC | Tidak | Tidak | Ya | Ya |

### B. A/B Testing Visibilitas Submission (`is_public` vs `is_secret`) & `proof_link`
| Skenario | Input | Perilaku yang Diharapkan & Teruji |
| --- | --- | --- |
| **Varian A — Submission Publik** | `is_public = true`, `proof_link = "https://..."` | `is_secret` otomatis menjadi `false`; badge **Publik** dan tautan **Bukti Asli** tampil di daftar & detail submission; payload multipart mengirim `is_public=true` dan `proof_link`. |
| **Varian B — Submission Rahasia** | `is_secret = true` | `is_public` otomatis menjadi `false`; badge **Rahasia** tampil; akses dibatasi oleh backend hanya untuk PIC terkait, Verifikator, Admin, dan Direktur. |
| **Validasi URL `proof_link`** | String bukan URL (`not-a-valid-url`) | Ditolak oleh `CreateSubmissionFormSchema` sebelum upload dikirim. |

### C. A/B Testing Formula Scoring (`mathjs` Standar vs Alias Kustom)
| Skenario | Formula | Hasil Validasi Klien |
| --- | --- | --- |
| **Varian A — Fungsi Standar `mathjs`** | `round(mean(nilai_eap), 2)` | Valid di klien dan kompatibel dengan validator `mathjs` backend. |
| **Varian B — Alias Non-Standar** | `avg(nilai_eap)` | Ditolak di klien dengan pesan saran eksplisit untuk menggunakan `mean(...)`, mencegah error `400 Unknown function "avg"` dari server. |

---

## 5. Catatan Perbaikan yang Diselesaikan pada Sesi Ini

1. **`ScoringMethodModal.tsx` & `scoring.ts`**: Memperbaiki error submit yang sebelumnya tertelan tanpa feedback (`DangerBanner` + `showToast`), menstabilkan reset form, dan memperbaiki koersi `success_rate` kosong ke `null`.
2. **`formula-engine.ts`**: Menyelaraskan daftar helper dan validasi AST dengan fungsi `mathjs` standar yang didukung server (`mean`, `sum`, `count`, `min`, `max`, `median`, `mode`, `std`, `round`).
3. **`CalculateScoringModal.tsx`**: Mengganti label dropdown submission dari potongan UUID menjadi `<nama_file> — <Kebutuhan Data> · <Periode> [<Status>]`, menambahkan filter submission sesuai kebutuhan data metode terpilih, serta menampilkan feedback toast/banner.
4. **Submission `proof_link` & `is_public`**: Menambahkan kedua field pada `SubmissionSchema`, `CreateSubmissionFormSchema`, `useUploadSubmissionMutation`, form upload, daftar submissions, dan halaman detail submission.
