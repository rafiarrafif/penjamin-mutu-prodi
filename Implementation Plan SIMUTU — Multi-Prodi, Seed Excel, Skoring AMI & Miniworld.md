# Implementation Plan SIMUTU — Multi-Prodi, Seed Excel, Skoring AMI & Miniworld

Disusun untuk Kelompok 2 · Basis: LAPORAN\_AKHIR\_SIMUTU.md, Pendataan Rutin (17 sheet), Rekap Rumus AMI Lv1/Lv2 (18 sheet) · Desember 2026

## 1. Tujuan dan Ruang Lingkup

**Tujuan.** Memperluas SIMUTU (saat ini untuk Prodi S1 Sains Data) agar:

1. mengenal **Prodi** sebagai entitas: setiap submission diketahui berasal dari prodi mana, dan sistem bisa menampilkan prodi mana yang **belum** mengumpulkan;
2. terisi oleh **data nyata dari Excel**: kategori dan kebutuhan data dari *Pendataan Rutin*, metode skoring dari *Rekap Rumus AMI*;
3. memisahkan **database sistem** (`simutu_sys`) dari **database miniworld** (`simutu_miniworld`, data akademik prodi), dengan ETL di antaranya.

Selain itu, sistem mendukung **skoring manual** dengan komentar pada skor, serta **riwayat** lengkap untuk submission dan skor (Fase 1–3 dan 5).

**Di luar lingkup.** Pembacaan isi file bukti secara otomatis selain CSV ber-template; integrasi langsung ke SIAKAD/SIMPEG/SISTER (miniworld hanya *mensimulasikan* sumber-sumber itu); perubahan alur login Google OAuth.

**Prinsip.**

- Perubahan bersifat *additive* dan berurutan: tidak merusak 59 pemanggilan API dan 40 tes yang sudah lulus.
- Data lama (submission Sains Data) tetap valid lewat *backfill* `program_id`.
- Kontrak API ditulis lebih dulu (OpenAPI), baru implementasi.

## 2. Keputusan dan Asumsi

| # | Keputusan / asumsi | Status |
| --- | --- | --- |
| K1 | Departemen = unit pengisi/PIC; Prodi = unit yang dinilai (dua dimensi terpisah) | Ditetapkan |
| K2 | Kebutuhan data punya scope PRODI atau FAKULTAS; data fakultas memakai baris prodi pseudo kind=FAKULTAS | Ditetapkan |
| K3 | Kunci versi submission menjadi (kebutuhan data, periode, prodi) | Wajib |
| K4 | Peran Director dipecah: Kaprodi (1 prodi) dan Dekan/Direktur (semua prodi) | Ditetapkan |
| K5 | Miniworld = DB data akademik prodi (simulasi SIAKAD, SIMPEG, SISTER), terpisah dari simutu\_sys | Ditetapkan |
| K6 | Referensi lintas DB bersifat logis (SQL Server tidak mendukung FK antar-database) | Wajib |
| K7 | Fungsi skoring dibatasi mathjs standar; percabangan memakai pola min/max clamp; ternary dites dulu | Wajib dites (Fase 5) |
| K8 | Jika backend dikelola pihak lain/read-only: Fase 1–2 diserahkan ke tim backend, frontend jalan di atas kontrak OpenAPI draf + mock | Cek di Fase 0 |
| K9 | Kategori mengikuti 17 sheet detail Excel; butir yang hanya ada di ringkasan ditambahkan sebagai kategori bertipe dokumen | Ditetapkan |
| K10 | Jenjang: S1 dan D4 aktif; D3 memakai parameter S1 (provisional); S2/S3 di luar cakupan | Ditetapkan |
| K11 | Skor manual: Verifikator menginput (hak tulis terbatas, status DRAFT); Admin dan Dekan/Direktur memfinalkan atau meng-override; alasan wajib; matriks RBAC di laporan diperbarui (Verifikator tidak lagi murni read-only) | Ditetapkan |
| K12 | Rumus cabang yang tidak tertulis di Excel memakai rumus provisional (Fase 5); nilai #REF! diganti data contoh | Ditetapkan, menunggu pengesahan dosen |

## 3. Arsitektur Target

```
Excel/CSV ──► SIMUTU (simutu_sys) ──accept──► ETL ──► simutu_miniworld
              accounts, programs, kebutuhan data,         dosen, angkatan, penelitian,
              periode, submissions, review,               PkM, publikasi, prestasi,
              scoring, audit, notifikasi                  kerjasama, tracer
                     ▲                                          │
                     └────── hasil skor ◄── view rekap per prodi ◄┘
```

- **Dua datasource Prisma** → dua file schema dan dua client (`prisma/sys.prisma`, `prisma/miniworld.prisma`), masing-masing dengan `output` terpisah.
- Setiap baris miniworld membawa `program_code`, `period_code`, `source_submission_id` (lineage).
- ETL berjalan **hanya untuk submission berstatus `accept`**, idempoten, dan mencatat hasilnya ke audit log.

## 4. Rencana per Fase

Estimasi dalam minggu kerja untuk tim 4 orang; fase 3, 4, dan 5 bisa berjalan paralel setelah Fase 2 selesai.

### Fase 0 — Konfirmasi dan Persiapan (0,5 minggu)

**Pekerjaan**

- Sampaikan keputusan K1–K12 ke dosen untuk pengesahan, termasuk jenjang yang dilayani (S1 dan D4 aktif) dan konstanta a, b, c pada rumus AMI.
- Sampaikan keputusan atas ketidakkonsistenan Excel (lihat Bab 8).
- Tentukan siapa pemilik repo backend; putuskan jalur K8.
- Buat branch `feat/multi-prodi`; backup database `simutu_sys`.

**Keluaran:** catatan keputusan K1–K12 ber-tanda tangan dosen/PO.

**Selesai bila:** semua keputusan bertanda "Wajib" punya jawaban tertulis.

### Fase 1 — Skema Prodi di `simutu_sys` (1 minggu)

**Model baru / perubahan** (nama disesuaikan dengan schema Prisma yang ada):

```prisma
model Program {
  id        String   @id @default(uuid())
  code      String   @unique          // contoh: SD-S1
  name      String
  level     String                    // S1 | D3 | D4 | S2
  kind      String   @default("PRODI") // PRODI | FAKULTAS
  isActive  Boolean  @default(true)
}

model AccountProgram {          // M:N dosen/kaprodi <-> prodi
  accountId String
  programId String
  @@id([accountId, programId])
}

model ProgramRequirement {      // matriks "prodi wajib mengisi apa"
  programId     String
  requirementId String
  isActive      Boolean @default(true)
  @@id([programId, requirementId])
}
```

Perubahan pada tabel yang ada:

| Tabel | Perubahan |
| --- | --- |
| `submissions` | tambah `program_id` (NOT NULL setelah backfill), index `(program_id, period_id)` |
| `submissions` | unik `(requirement_id, period_id, program_id, version)` |
| `data_requirements` | tambah `scope` (PRODI/FAKULTAS), `source_systems` (teks, mis. SIAKAD;SIMPEG), `owner_types` |
| PIC (`department_pics`) | tambah `program_id` nullable (NULL = berlaku semua prodi) |
| `scoring_result` | tambah `program_id` |
| `frequencies` | tambah preset **per 3 tahun** (muncul di Excel, belum ada di preset) |

**Model tambahan: skoring manual, komentar skor, dan riwayat** (nama disesuaikan dengan schema yang ada):

```prisma
// kolom tambahan pada tabel skor yang sudah ada
model ScoringResult {
  programId     String
  source        String    // AUTO | MANUAL | OVERRIDE
  autoScore     Decimal?  // hasil mathjs; tetap tersimpan saat override
  manualScore   Decimal?  // 0-4
  finalScore    Decimal   // nilai yang masuk agregat Lv1/Lv2
  manualReason  String?   // wajib bila source <> AUTO
  scoredById    String?
  scoredAt      DateTime?
  status        String    // DRAFT | FINAL
  isProvisional Boolean   @default(false) // rumus provisional (Fase 5)
}

model ScoringComment {
  id        String   @id @default(uuid())
  resultId  String
  parentId  String?          // balasan
  authorId  String
  kind      String           // CATATAN | PERTANYAAN | KEPUTUSAN
  body      String
  createdAt DateTime @default(now())
  editedAt  DateTime?
  deletedAt DateTime?        // hapus lunak
}

model SubmissionStatusHistory {   // append-only
  id           String   @id @default(uuid())
  submissionId String
  fromStatus   String?
  toStatus     String             // hold | accept | reject | revision
  actorId      String
  note         String?
  createdAt    DateTime @default(now())
}

model ScoringResultHistory {      // append-only
  id        String   @id @default(uuid())
  resultId  String
  event     String             // CALCULATED | RECALCULATED | MANUAL_SET | OVERRIDDEN | FINALIZED | CANCELLED
  oldScore  Decimal?
  newScore  Decimal?
  actorId   String
  reason    String?
  createdAt DateTime @default(now())
}

model ScoringParameter {
  indicatorCode String
  level         String             // S1 | D3 | D4
  name          String             // a | b | c | ambang
  value         Decimal
  isProvisional Boolean @default(false)
  @@id([indicatorCode, level, name])
}
```

Aturan data:

- `final_score` = `auto_score` bila AUTO, `manual_score` bila MANUAL atau OVERRIDE; skor 0–4 dijaga constraint CHECK; CHECK lain mewajibkan `manual_reason` bila `source` bukan AUTO.
- Dua tabel riwayat bersifat **append-only** (trigger menolak UPDATE dan DELETE); komentar memakai hapus lunak.
- Kalkulasi ulang otomatis tidak menimpa skor MANUAL atau OVERRIDE berstatus FINAL; keduanya tampil berdampingan.
- Backfill riwayat: setiap submission lama mendapat satu baris `submission_status_history` dari status terakhirnya, ditandai asal backfill.
- Index `(submission_id, created_at)` dan `(result_id, created_at)` pada tabel riwayat dan komentar.

**Strategi migrasi (aman untuk data lama)**

1. Migrasi 1: buat tabel baru + kolom nullable.
2. Skrip *backfill*: buat prodi `SD-S1` (Sains Data), isi `program_id` semua submission/skor lama, isi `account_programs` dari akun dosen yang ada.
3. Migrasi 2: ubah `program_id` menjadi NOT NULL, tambah constraint unik baru.
4. Seed `program_requirements`: semua prodi aktif × kebutuhan data ber-scope PRODI.

**View coverage** (T-SQL, nama kolom disesuaikan):

```sql
CREATE VIEW vw_program_coverage AS
SELECT p.id AS program_id, p.name AS program_name,
       dr.id AS requirement_id, dr.name AS requirement_name,
       per.id AS period_id, per.end_date,
       s.id AS submission_id, s.version, s.is_late,
       CASE WHEN s.id IS NULL THEN 'belum'
            WHEN s.status = 'hold' THEN 'menunggu_review'
            ELSE s.status END AS coverage_status
FROM programs p
JOIN program_requirements pr ON pr.program_id = p.id AND pr.is_active = 1
JOIN data_requirements dr    ON dr.id = pr.requirement_id
JOIN periods per             ON per.frequency_id = dr.frequency_id
OUTER APPLY (SELECT TOP 1 * FROM submissions x
             WHERE x.program_id = p.id AND x.requirement_id = dr.id
               AND x.period_id = per.id
             ORDER BY x.version DESC) s;
```

**Selesai bila:** migrasi berjalan di salinan DB produksi tanpa kehilangan baris; view mengembalikan baris `belum` untuk prodi uji yang sengaja tidak mengunggah.

### Fase 2 — Kontrak API dan Backend (1,5 minggu)

Mengikuti pola POST-RPC yang ada (`operationType` CREATE/READ/UPDATE/DELETE). Endpoint usulan:

| Endpoint | Fungsi | Peran |
| --- | --- | --- |
| `/programs` | CRUD prodi | Admin, Dekan (tulis); semua peran (baca) |
| `/programs/members` | atur akun ↔ prodi (satuan dan bulk CSV) | Admin |
| `/programs/requirements` | atur kewajiban prodi per kebutuhan data | Admin, Dekan |
| `/coverage` (READ) | filter `period_id`, `program_id`, `requirement_id`, `coverage_status` | semua peran sesuai cakupan |
| `/submissions` (CREATE/READ) | menerima/mengembalikan `program_id`; filter per prodi | sesuai RBAC |
| `/submissions/history` (READ) | timeline versi dan perubahan status per (kebutuhan data, periode, prodi) | sesuai RBAC |
| `/scoring/results` (READ) | filter `program_id`; mode agregat Lv2 (rata-rata antar-prodi) | Admin, Dekan, Verifikator |
| `/scoring/manual` (CREATE/UPDATE/READ) | input skor manual (DRAFT), finalisasi, override dengan alasan | Verifikator (DRAFT); Admin, Dekan (FINAL/override) |
| `/scoring/comments` (CRUD) | utas komentar per hasil skor | peran dengan akses ke prodi itu; hapus lunak oleh penulis atau Admin |
| `/scoring/history` (READ) | timeline kalkulasi, skor manual, override, finalisasi | sesuai RBAC |

**Aturan RBAC (diterapkan di backend, bukan hanya UI)**

| Peran | Cakupan |
| --- | --- |
| Dosen PIC | submission dan skor prodi di `account_programs`; membalas komentar skor prodinya |
| Kaprodi | baca penuh + peninjauan di prodinya; membalas komentar skor; tidak menginput skor |
| Verifikator | baca lintas prodi; hak tulis terbatas hanya untuk skor manual (DRAFT) dan komentar skor; tidak dapat mengubah submission atau master |
| Admin | kelola master lintas prodi; finalisasi dan override skor |
| Dekan/Direktur | seluruh fitur lintas prodi, termasuk finalisasi dan override skor |

**Aturan bisnis baru:** unggah ulang hanya membentuk versi baru dalam kunci yang sama termasuk prodi; `is_secret` tetap membatasi akses meski lintas prodi; submission ke kebutuhan yang tidak ada di `program_requirements` prodi itu ditolak dengan kode error jelas.

**Aturan skoring manual, komentar, dan riwayat:**

- Verifikator menginput skor manual berstatus DRAFT; Admin atau Dekan/Direktur memfinalkan atau meng-override (FINAL). Alasan wajib pada setiap skor manual dan override; skor otomatis tetap tampil di sampingnya.
- Pembuatan skor manual atau override otomatis menambah komentar berisi alasan dan mengirim notifikasi ke PIC prodi terkait.
- Komentar skor dapat dibaca peran yang berhak atas prodi itu. Dosen PIC dan Kaprodi membalas; penulis dapat mengedit komentarnya sendiri (perubahan tercatat di audit log), dan penghapusan bersifat lunak.
- Perubahan status submission menulis `submission_status_history`; setiap kalkulasi, hitung ulang, skor manual, override, dan finalisasi menulis `scoring_result_history`.
- Kalkulasi ulang otomatis tidak menimpa skor MANUAL atau OVERRIDE berstatus FINAL.

**Pekerjaan**

1. Tulis kontrak di `openapi-backend.json` terlebih dulu (versi 3.1.x) dan bagikan sebagai draf.
2. Implementasi handler, validasi Zod/Elysia, dan guard RBAC per endpoint.
3. Audit log untuk aksi baru (CRUD prodi, perubahan keanggotaan, perubahan kewajiban).

**Selesai bila:** audit kontrak OpenAPI melaporkan semua pemanggilan sesuai (target: 59 pemanggilan lama + pemanggilan baru), dan tes RBAC lintas prodi lulus (dosen prodi A tidak dapat membaca/menulis submission prodi B); skor manual tanpa alasan ditolak; setiap perubahan status submission dan skor menambah baris riwayat.

### Fase 3 — Frontend Multi-Prodi (1,5 minggu, paralel setelah kontrak Fase 2)

- **Skema Zod dan API client** untuk Programs, Coverage, dan `program_id` pada Submissions.
- **Halaman Master Prodi** (CRUD, aktif/nonaktif) dan **Keanggotaan** (tambah dosen ke prodi, bulk CSV).
- **Form unggah:** pemilih prodi (otomatis dan terkunci bila akun hanya terdaftar di satu prodi); tampilkan prodi pada daftar, detail, dan antrean review.
- **Filter global prodi** di daftar submission, review, dan skor (disimpan di query string).
- **Halaman Coverage:**
  - matriks prodi × kebutuhan data per periode (warna: belum / menunggu / diterima / revisi / ditolak / terlambat);
  - kartu progres per prodi (terkumpul/wajib, persen tepat waktu);
  - tabel "belum mengumpulkan" yang dapat diekspor CSV dan tombol **Kirim pengingat** (memakai fitur notifikasi per penerima/departemen yang sudah ada, ditujukan ke PIC prodi terkait).
- **Skor:** pilih prodi saat memicu kalkulasi; tampilan perbandingan antar-prodi dan agregat Lv2.
- Lazy loading per halaman tetap dipertahankan.

**Tambahan frontend: skor manual, komentar, dan riwayat.**

- Panel Skor: tombol input skor manual (Verifikator) dengan alasan wajib; lencana sumber (AUTO/MANUAL/OVERRIDE) dan label provisional; skor otomatis dan skor final tampil berdampingan.
- Utas komentar per hasil skor (balasan, jenis komentar, penanda belum dibaca) dengan notifikasi ke PIC prodi.
- Timeline submission per (kebutuhan data, periode, prodi): versi unggahan, perubahan status, catatan reviewer, dan penanda terlambat.
- Timeline skor: kalkulasi, hitung ulang, skor manual, override, finalisasi.
- Tombol tulis disembunyikan untuk peran yang tidak berhak; pembatasan sebenarnya tetap di backend.

**Selesai bila:** skenario uji "Prodi B belum mengumpulkan" terlihat di matriks, tabel, dan pengingat terkirim ke PIC Prodi B saja.

### Fase 4 — Seed Master Data dari Excel Pendataan Rutin (1 minggu)

Skrip `scripts/seed-excel/` (Python + openpyxl menghasilkan JSON; loader Bun memanggil Prisma/API). Harus **idempoten** (kunci alami: kode kategori + nomor butir).

**Pemetaan**

| Sumber di Excel | Tujuan |
| --- | --- |
| Sheet "Kebutuhan Data" (ringkasan) | `data_categories`, frekuensi, departemen penanggung jawab |
| Tiap sheet kategori, tiap baris bernomor | `data_requirements` |
| Kolom "Poin yang Ditanyakan / Isian Data" (dipisah `;`) | template kolom CSV |
| "Yang Mengisi" / PJ | penugasan PIC (berbasis jabatan) |
| "Pemilik Data: Prodi/fak" vs lainnya | `scope` |
| "Sumber Data" (SIAKAD, SIMPEG, SISTER, dst.) | `source_systems` |
| "Periode" (per 3 bulan, semester, tahun, 3 tahun) | frekuensi (kuartalan, semester, tahunan, per 3 tahun) |

**Aturan transformasi**

1. Sub-butir tanpa nomor ("- Visi Misi PT", "- Kurikulum prodi sejenis") digabung ke butir induk sebagai kolom tambahan.
2. Butir yang "mewakili" beberapa baris (SDG 1/3/4/8/17) menjadi **satu** kebutuhan dengan kolom `kode_sdg`.
3. Butir yang bukan tabel (mis. SK Rektor, CPL "Complex") ditandai `submission_type=DOKUMEN` (unggah PDF + `proof_link`, tanpa template CSV).
4. **Slug kolom:** huruf kecil, buang diakritik, non-alfanumerik → `_`, awalan `c_` bila diawali angka (contoh: "NIDN/NIP" → `nidn_nip`); tambahkan akhiran `_val` bila bentrok dengan simbol mathjs (`e`, `i`, `pi`, `mean`, `count`, `sum`, dll.); pastikan unik dalam satu kebutuhan.
5. **Tipe kolom (heuristik, wajib ditinjau):** `jumlah|persentase|tahun|nilai|total|dana|biaya|peringkat` → `number`; `Ya/Tidak` → `boolean`; selainnya `string`. Tanggal disimpan `string` (ISO) karena tipe yang tersedia hanya string/number/boolean.
6. Baris kosong, baris `SOP Pendataan`, dan teks catatan dilewati.

**Sumber kategori.** Kategori mengikuti 17 sheet detail sebagai acuan. Butir yang hanya ada di sheet ringkasan (mis. Bukti Keberdampakan) ditambahkan sebagai kategori ke-18 bertipe DOKUMEN (unggah PDF + `proof_link`); informasi ringkasan lain (frekuensi, departemen) dipakai hanya bila sheet detail kosong. Bila ringkasan dan detail berbeda, detail yang dipakai dan perbedaannya dicatat di laporan validasi.

**Laporan validasi** (keluaran wajib skrip): jumlah kategori, kebutuhan, dan kolom per sheet; daftar bentrok slug; kolom bertipe tebakan; baris yang dilewati beserta alasannya. Tim meninjau laporan sebelum memuat ke DB.

**Selesai bila:** seed bisa dijalankan dua kali tanpa duplikat; seluruh sheet terpetakan atau tercatat di daftar "dilewati"; sampel 10 kebutuhan data diperiksa manual terhadap Excel.

### Fase 5 — Metode Skoring dari Excel Rekap Rumus AMI (1,5 minggu)

**Pendekatan tahap 1 (tanpa miniworld):** tiap indikator menjadi satu kebutuhan data "Input AMI — \<indikator>" dengan kolom variabel mentah (mis. `ni, nn, nl, ndtps`), satu metode skoring, dan satu calculated field.

**Pola rumus.** Gunakan `min/max` sebagai pengganti percabangan; contoh yang sudah diverifikasi terhadap angka di Excel:

```
HKI (na,nb,nc,nd,ndtps):
  min(4, 2 + 2 * ((2*(sum(na)+sum(nb)+sum(nc)) + sum(nd)) / mean(ndtps)))
  uji: na=0, nb=4, nc=0, nd=1, ndtps=12  →  3,5

Dana PkM (dpkmd, juta rupiah):    min(4, 4 * sum(dpkmd) / 5)
Dana Penelitian (dpd):           min(4, 2 * mean(dpd) / 5)
```

**Rumus bercabang (Jumlah PkM, Jumlah Penelitian).** Dengan x = min(RI/a, 1) dan y = min(RN/b, 1), tiga cabang yang tertulis di Excel (RI ≥ a; RI < a dengan RN ≥ b; 0 < RI < a dengan 0 < RN < b) menyatu dalam satu rumus:

```latex
Skor = 2 + 2x + y - xy,\quad x = \min(RI/a, 1),\; y = \min(RN/b, 1)
```

```
Jumlah PkM / Penelitian (ni, nn, nl, ndtps; a=0,05; b=0,3; c=1):
  (sum(ni) + sum(nn) > 0)
    ? 2 + 2*min(x,1) + min(y,1) - min(x,1)*min(y,1)
    : min(2, 4*rl/c)
  x = sum(ni)/mean(ndtps)/a,  y = sum(nn)/mean(ndtps)/b,  rl = sum(nl)/mean(ndtps)
  uji PkM (0, 1, 7, 12) → 2,2778;  uji Penelitian (0, 0, 10, 12) → 2
```

**Matriks 18 indikator**

| # | Sheet Excel | Jenis | Variabel utama | Catatan |
| --- | --- | --- | --- | --- |
| 1 | Tracer Studi | skor | TKi=(4a+3b+2c+d) per 7 aspek; RI/RN/RL; waktu tunggu <6 bln; kesesuaian >60% | 4 sub-indikator; koreksi PJ/Prmin; simbol NL dipecah jadi nl\_lulusan dan nl\_wilayah; uji ekspresi per-baris, bila ditolak pecah jadi 7 kolom |
| 2 | Persentase Keberhasilan Studi | biner | ci, ai | PPSi ≥ 85% |
| 3 | Lulusan Tepat Waktu | biner | fi, di | PTWi ≥ 50% |
| 4 | Prestasi Non Akademik | skor | NI, NN, NL, NM | a=0,05%, b=1%, c=5% (rasio 0,0005; 0,01; 0,05); label dibaca non akademik; pola PkM |
| 5 | Prestasi Akademik | skor | NI, NN, NL, NM | idem |
| 6 | Masa Studi Unggul | biner | MS | 3,5 < MS ≤ 4,5 (S1) |
| 7 | Bukti Sahih 7 Unsur | **dinilai verifikator** | A, B, C | skor = (A + 2B + 2C)/5 |
| 8 | Matkul Praktikum | biner | JP, JB | PJP ≥ 20% (S1) |
| 9 | Integrasi Matkul dengan P2M | biner | NMKI, NMK | NMKI > 3 (S1) |
| 10 | Jumlah PkM | skor | NI, NN, NL, NDTPS | cabang lain memakai rumus provisional |
| 11 | Dana PkM | skor | DPkMD | data contoh: DPkMD 3,75 juta → skor 3,0 (asli #REF!) |
| 12 | Jumlah Penelitian | skor | NI, NN, NL, NDTPS | skor 2 di Excel; rumus provisional |
| 13 | Dana Penelitian | skor | DPD | data contoh: DPD 8 juta → skor 3,2 (asli #REF!) |
| 14 | Skor Sitasi | skor | NAS, NDTPS | RS ≥ 0,5 → 4; RS < 0,5 → min(4, 8·RS) (provisional) |
| 15 | Mahasiswa Terlibat Penelitian | skor | NPM, NPD | PPDM ≥ 25% → 4 |
| 16 | Keterlibatan Mahasiswa PkM | skor | NPkMM, NPkMD | PPkMDM ≥ 25% → 4 |
| 17 | Publikasi | skor | NA1–4, NB1–3, NC1–3, NDTPS | S1/D4: a=0,1; b=1; c=2 |
| 18 | Luaran HKI | skor | NA, NB, NC, ND, NDTPS | RLP<1 → 2+2·RLP |

**Pekerjaan**

1. Simpan konstanta a, b, c di tabel `scoring_parameters` per jenjang (S1 dan D4 aktif; D3 memakai nilai S1 sebagai provisional); rumus membaca konstanta sebagai kolom parameter, bukan angka mati.
2. Uji ternary `a ? b : c` dan `and/or` terhadap validator backend; bila ditolak, tetap pakai pola clamp dan pecah kasus RI = RN = 0 menjadi metode kedua.
3. Indikator biner: calculated field mengembalikan 1/0 dan `success_rate` diatur sebagai ambang.
4. Indikator #7 dan penilaian manual lain memakai alur skor manual (Fase 1–3): Verifikator mengisi A, B, C atau skor langsung, Admin/Dekan memfinalkan.
5. Cabang rumus yang tidak tertulis di Excel memakai rumus provisional (tabel di bawah); tandai `is_provisional` dan ganti bila instrumen resmi tersedia.

**Rumus provisional.** Cabang yang tidak tertulis di Excel dilengkapi dengan rumus berikut. Semuanya berlabel *provisional* di sistem sampai dosen atau instrumen resmi mengesahkannya; skor yang sudah ada di Excel (2,2778; 2; 4) tetap cocok.

| Indikator | Cabang yang tidak tertulis | Rumus provisional | Dasar |
| --- | --- | --- | --- |
| Jumlah PkM, Jumlah Penelitian (a=0,05; b=0,3; c=1) | RI ≥ a; RI < a dengan RN ≥ b; RI = 0 | Skor = 2 + 2x + y − xy; x = min(RI/a, 1), y = min(RN/b, 1) | Cabang tertulis di Excel menjadi kasus umum; hasil cocok (2,2778) |
| Jumlah PkM, Jumlah Penelitian | RI = 0 dan RN = 0 | Skor = min(2, 4 × RL/c) | Menerus di batas; cocok dengan skor 2 di Excel (RL = 0,8333) |
| Skor Sitasi | RS < 0,5 | min(4, 8 × RS) | Linier menuju ambang |
| Mahasiswa Terlibat Penelitian | PPDM < 25% | min(4, 4 × PPDM / 25) | Linier menuju ambang |
| Keterlibatan Mahasiswa PkM | PPkMDM < 25% | min(4, 4 × PPkMDM / 25) | Linier menuju ambang |
| Prestasi Akademik dan Non Akademik | selain RI ≥ a | pola PkM dengan penyebut NM; faktor sesuai sheet (non akademik: 0,0005; 0,01; 0,05) | Sheet hanya menulis RI ≥ a |
| Tracer Studi, tingkat kerja (a=5%, b=20%, c=90%) | selain RI ≥ a | pola PkM; skor akhir × (PJ/Prmin) bila PJ < Prmin | Koreksi tertulis di sheet |

**Pengujian (oracle dari Excel):** HKI 3,5; PkM 2,2778 (RI=0, RN=0,0833); Sitasi RS 0,9167 → 4; Mahasiswa-penelitian 30% → 4; Mahasiswa-PkM 75% → 4; Publikasi RI 1,1667 → 4. Dana PkM (DPkMD 3,75 → 3,0) dan Dana Penelitian (DPD 8 → 3,2) memakai data contoh karena nilai asli di Excel #REF!; Jumlah Penelitian (0, 0, 10, 12) → 2.

**Selesai bila:** 18 indikator terdaftar; semua rumus lolos uji oracle (yang provisional berlabel jelas); skor manual dapat diinput, dikomentari, dan di-override sesuai RBAC dengan riwayat lengkap.

### Fase 6 — Miniworld dan ETL (2 minggu)

**Skema miniworld** (diturunkan dari kolom "Poin yang Ditanyakan"; semua tabel memuat `program_code`, `period_code`, `source_submission_id`):

| Tabel | Sumber Excel | Menyuplai indikator |
| --- | --- | --- |
| `lecturers` | 12\_Profile Dosen | NDTPS (dosen tetap sesuai bidang) |
| `cohorts` (angkatan: diterima, lulus, tepat waktu, keluar) | 17\_Lain-lain, 3\_Kompetensi | #2, #3, #6 |
| `research` dan `research_students` | 4\_Penelitian | #12, #13, #15 |
| `community_service` dan `pkm_students` | 5\_Pengabdian | #10, #11, #16 |
| `publications` dan `citations` | 4\_Penelitian | #14, #17 |
| `ip_outputs` (HKI, buku, TTG) | 4/5 | #18 |
| `achievements` (mahasiswa) | 7\_Prestasi Mahasiswa | #4, #5 |
| `tracer_responses` | 9\_Survey | #1 |
| `courses` (praktikum, integrasi P2M) | 1\_Kurikulum, 2\_Pengajaran | #8, #9 |
| `partnerships` | 14\_Kerjasama | pendukung |

**ETL**

1. Pemicu: status submission → `accept` (dan CSV lolos validasi template).
2. Pemetaan: template kebutuhan data → tabel miniworld lewat tabel konfigurasi `etl_mapping` (kolom CSV → kolom tabel).
3. Muat dengan *upsert* berkunci (`program_code`, `period_code`, kunci alami), catat jumlah baris ke audit log.
4. Bila versi baru diterima, baris dari versi sebelumnya ditandai `superseded` (tidak dihapus).
5. **View rekap** per indikator per prodi (mis. `vw_ndtps`, `vw_pkm_counts`) menghasilkan angka input AMI.

**Integrasi dengan skoring (tahap 2):** angka dari view rekap menggantikan input manual — dihasilkan sebagai CSV rekap per prodi per periode dan diunggah sebagai submission sistem (jalur ini tidak memerlukan perubahan mesin skoring); bila backend boleh diubah, ganti dengan sumber data langsung.

Riwayat status submission (`submission_status_history`) menjadi sumber tanggal diterima dan jumlah revisi pada lineage miniworld; skor manual dan komentar skor tidak dimuat ke miniworld.

**Selesai bila:** NDTPS Prodi uji dihitung otomatis dari `lecturers` dan sama dengan nilai manual; ETL dijalankan dua kali tanpa duplikasi; baris miniworld bisa ditelusuri ke submission asal.

### Fase 7 — Pengujian, Dokumentasi, dan Deploy (1 minggu)

- **Otomatis:** `tsc --noEmit`, `vitest` (tambah tes skema Programs, RBAC lintas prodi, coverage, formula 18 indikator, versi submission per prodi, skor manual dan override, komentar skor, riwayat append-only), audit kontrak OpenAPI, `vite build`.
- **Skenario UAT:** (1) dua prodi mengunggah kebutuhan yang sama → dua rangkaian versi terpisah; (2) prodi B belum mengunggah → muncul di coverage dan menerima pengingat; (3) dosen prodi A tidak bisa melihat submission rahasia prodi B; (4) skor Lv1 per prodi dan Lv2 rata-rata; (5) ETL setelah accept; (6) Verifikator menginput skor manual, Admin meng-override dengan alasan, dan komentar serta riwayat tercatat; (7) timeline submission menampilkan semua versi dan perubahan status.
- **Dokumen:** perbarui BRD, SRS, FSD-TSD (entitas Prodi, aturan bisnis baru, matriks RBAC (Verifikator dengan hak tulis terbatas pada skor manual), ERD dua database), Test Script (tambah kasus positif/negatif multi-prodi), dan `system-qa-report.md`.
- **Deploy:** migrasi berurutan di staging → produksi; rencana *rollback* (backup + skrip migrasi balik); jalankan seed Fase 4 dan 5 setelah migrasi.

## 5. Garis Waktu Ringkas

| Minggu | Fokus |
| --- | --- |
| 1 | Fase 0 + Fase 1 (skema dan migrasi, termasuk tabel skor manual, komentar, riwayat) |
| 2–3 | Fase 2 (kontrak dan backend); frontend mulai di atas kontrak draf (Fase 3) |
| 3–5 | Fase 3 selesai; Fase 4 (seed Excel) |
| 4–7 | Fase 5 (skoring 18 indikator, alur skor manual) |
| 6–9 | Fase 6 (miniworld dan ETL), paralel dengan Fase 5 |
| 10 | Fase 7 (UAT, dokumentasi, deploy) |

Total sekitar 10 minggu dengan paralelisasi (sekitar 12 minggu bila berurutan); skoring manual, komentar, dan riwayat menambah sekitar 1 minggu.

## 6. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Backend tidak boleh diubah / dikelola pihak lain | Fase 1–2 terblokir | Putuskan di Fase 0; kontrak OpenAPI + mock agar frontend tidak menunggu |
| Kunci versi submission lupa memasukkan prodi | Data antar-prodi saling menimpa | Constraint unik di DB + tes khusus |
| Rumus provisional atau data contoh dianggap resmi | Skor tidak sah | Label provisional/data contoh di UI, seed, dan laporan; ganti saat instrumen resmi ada; tidak dipakai untuk keputusan akreditasi sebelum disahkan |
| Validator mathjs menolak sintaks percabangan | Indikator bercabang tidak bisa dibuat | Pola clamp (min/max); pecah per cabang |
| Tipe kolom hasil heuristik salah | Validasi CSV menolak data benar | Tinjauan manual atas laporan validasi seed |
| Referensi lintas DB tidak konsisten | Lineage rusak | ETL tunggal sebagai satu-satunya penulis miniworld; cek konsistensi terjadwal |
| Cakupan miniworld melebar | Jadwal mundur | Mulai dari 4 tabel (`lecturers`, `cohorts`, `research`, `community_service`), tambah bertahap |
| Override skor tanpa dasar | Skor tidak objektif | Alasan wajib, riwayat append-only, komentar, audit log; override hanya Admin/Dekan |
| Tabel riwayat dan komentar membesar | Query lambat | Index `(submission_id, created_at)` dan `(result_id, created_at)`; arsip bertahap |

## 7. Definisi Selesai (Definition of Done)

1. Setiap submission memiliki `program_id`; dua prodi dapat mengunggah kebutuhan yang sama tanpa saling menimpa.
2. Halaman Coverage menampilkan prodi yang belum mengumpulkan dan dapat mengirim pengingat ke PIC yang tepat.
3. RBAC lintas prodi terbukti lewat tes otomatis.
4. Kategori dan kebutuhan data dari Excel 1 termuat lewat seed idempoten; 18 indikator Excel 2 terdaftar dan lolos uji oracle (rumus provisional berlabel).
5. Skor manual dapat diinput (Verifikator), difinalkan atau di-override (Admin, Dekan) dengan alasan wajib, dan setiap skor memiliki utas komentar.
6. Riwayat submission (versi dan perubahan status) dan riwayat skor tampil sebagai timeline dan bersifat append-only.
7. Miniworld terisi lewat ETL dari submission `accept` dan menyuplai minimal indikator NDTPS.
8. Seluruh pemeriksaan otomatis lulus; dokumen BRD/SRS/FSD-TSD dan laporan QA diperbarui.

## 8. Keputusan atas Temuan pada Excel

| # | Temuan | Keputusan | Berlaku di |
| --- | --- | --- | --- |
| 1 | Ringkasan Kebutuhan Data memuat 15 butir, tetapi ada 17 sheet; butir 15 ringkasan (Bukti Keberdampakan) berbeda dengan sheet 15 (Mhs Internasional); sheet 16–17 tidak ada di ringkasan | Sheet detail menjadi acuan (17 kategori). Butir yang hanya ada di ringkasan ditambahkan sebagai kategori ke-18 bertipe DOKUMEN; informasi ringkasan lain dipakai bila sheet detail kosong | Fase 4 |
| 2 | Dana Pengabdian dan Dana Penelitian berisi #REF! | Diisi data contoh: Jumlah Dana PkM 45 juta dengan NDTPS 12 → DPkMD 3,75 juta → skor 3,0; DPD 8 juta → skor 3,2. Ditandai data contoh pada seed | Fase 5 |
| 3 | Rumus tidak lengkap: Jumlah PkM, Jumlah Penelitian, Skor Sitasi, dua indikator keterlibatan mahasiswa, Prestasi, Tracer | Rumus provisional pada Fase 5 (satu rumus x, y untuk PkM/Penelitian; linier menuju ambang untuk lainnya); cocok dengan skor Excel (2,2778 dan 2) | Fase 5 |
| 4 | Simbol NL ganda pada Tracer Studi; label akademik pada Prestasi Non Akademik | NL dipecah menjadi `nl_lulusan` (total lulusan 3 tahun) dan `nl_wilayah` (bekerja tingkat wilayah); Prestasi Non Akademik dibaca non akademik mengikuti judul sheet | Fase 4–5 |
| 5 | Konstanta a, b, c menurut jenjang; jenjang yang dilayani | Disimpan di `scoring_parameters`. S1 dan D4 aktif; D3 memakai nilai S1 (provisional); S2/S3 di luar cakupan. PkM dan Penelitian S1/D3/D4: a=0,05; b=0,3; c=1. Publikasi S1/D4: a=0,1; b=1; c=2 | Fase 1, 5 |
| 6 | Makna miniworld; pemecahan peran Director | Miniworld = DB data akademik prodi (simulasi SIAKAD, SIMPEG, SISTER) terpisah dari `simutu_sys`. Director dipecah menjadi Kaprodi (1 prodi) dan Dekan/Direktur (semua prodi) | Fase 1–2, 6 |
| 7 | Siapa yang boleh menginput skor manual | Verifikator menginput (DRAFT, hak tulis terbatas); Admin dan Dekan/Direktur memfinalkan atau meng-override; alasan wajib | Fase 1–3 |
