# Spesifikasi Backend SIMUTU — Multi-Prodi, Skoring AMI, Manual Scoring & Miniworld

Dokumen ini merangkum seluruh kebutuhan perubahan **database, API, RBAC, skoring, dan ETL miniworld** untuk tim backend berdasarkan *Implementation Plan SIMUTU — Multi-Prodi, Seed Excel, Skoring AMI & Miniworld* (Keputusan K1–K12).

> **Kontrak OpenAPI 3.1.0 draf:** [openapi-backend-v3-multiprodi.json](./openapi-backend-v3-multiprodi.json)

---

## 1. Skema Database `simutu_sys` (Fase 1)

### 1.1 Model Baru

```prisma
model Program {
  id           String               @id @default(uuid()) @db.UniqueIdentifier
  code         String               @unique @db.VarChar(32) // contoh: SD-S1, FAK-FTMM
  name         String               @db.VarChar(255)
  level        String               @db.VarChar(16)         // S1 | D3 | D4 | S2 | FAKULTAS
  kind         String               @default("PRODI") @db.VarChar(16) // PRODI | FAKULTAS
  isActive     Boolean              @default(true) @map("is_active") @db.Bit
  createdAt    DateTime             @default(now()) @map("created_at") @db.DateTime2
  updatedAt    DateTime             @updatedAt @map("updated_at") @db.DateTime2
  accounts     AccountProgram[]
  requirements ProgramRequirement[]
  submissions  DataSubmission[]
  pics         DepartmentPic[]
  scores       ScoringResult[]

  @@map("programs")
}

model AccountProgram {
  accountId String   @map("account_id") @db.UniqueIdentifier
  programId String   @map("program_id") @db.UniqueIdentifier
  createdAt DateTime @default(now()) @map("created_at") @db.DateTime2
  account   Account  @relation(fields: [accountId], references: [id], onDelete: NoAction, onUpdate: NoAction)
  program   Program  @relation(fields: [programId], references: [id], onDelete: NoAction, onUpdate: NoAction)

  @@id([accountId, programId])
  @@map("account_programs")
}

model ProgramRequirement {
  programId     String          @map("program_id") @db.UniqueIdentifier
  requirementId String          @map("requirement_id") @db.UniqueIdentifier
  isActive      Boolean         @default(true) @map("is_active") @db.Bit
  program       Program         @relation(fields: [programId], references: [id], onDelete: NoAction, onUpdate: NoAction)
  requirement   DataRequirement @relation(fields: [requirementId], references: [id], onDelete: NoAction, onUpdate: NoAction)

  @@id([programId, requirementId])
  @@map("program_requirements")
}
```

### 1.2 Perubahan pada Tabel Eksisting

| Tabel | Perubahan |
|---|---|
| `data_submissions` | Tambah `program_id` (NOT NULL setelah backfill), `version` (`Int @default(1)`), `is_late` (`Boolean @default(false)`). Index `(program_id, period_id)`. Unik `(data_requirement_id, period_id, program_id, version)`. |
| `data_requirements` | Tambah `scope` (`PRODI \| FAKULTAS`, default `PRODI`), `source_systems` (`VarChar(255)?`), `owner_types` (`VarChar(255)?`), `submission_type` (`CSV \| DOKUMEN`, default `CSV`). |
| `department_pics` | Tambah `program_id` nullable (`NULL` = berlaku semua prodi). |
| `frequencies` | Tambah preset `per_3_tahun` ("Per 3 Tahun"). |
| `scoring_methods` | Tambah `indicator_code` (`VarChar(32)?`), `is_provisional` (`Boolean @default(false)`). |
| `scoring_result` | Tambah `id` (`UniqueIdentifier @unique @default(uuid())`), `program_id`, `source` (`AUTO \| MANUAL \| OVERRIDE`), `auto_score` (`Decimal(5,4)?`), `manual_score` (`Decimal(5,4)?`), `final_score` (`Decimal(5,4)`), `manual_reason` (`VarChar(500)?`), `scored_by_id` (`UniqueIdentifier?`), `scored_at` (`DateTime2?`), `status` (`DRAFT \| FINAL`, default `FINAL`), `is_provisional` (`Boolean @default(false)`). |

### 1.3 Model Skoring Manual, Komentar, Riwayat, dan Parameter

```prisma
model ScoringComment {
  id        String        @id @default(uuid()) @db.UniqueIdentifier
  resultId  String        @map("result_id") @db.UniqueIdentifier
  parentId  String?       @map("parent_id") @db.UniqueIdentifier
  authorId  String        @map("author_id") @db.UniqueIdentifier
  kind      String        @db.VarChar(16) // CATATAN | PERTANYAAN | KEPUTUSAN
  body      String        @db.VarChar(2000)
  createdAt DateTime      @default(now()) @map("created_at") @db.DateTime2
  editedAt  DateTime?     @map("edited_at") @db.DateTime2
  deletedAt DateTime?     @map("deleted_at") @db.DateTime2
  result    ScoringResult @relation(fields: [resultId], references: [id], onDelete: NoAction, onUpdate: NoAction)

  @@index([resultId, createdAt])
  @@map("scoring_comments")
}

model SubmissionStatusHistory {
  id           String   @id @default(uuid()) @db.UniqueIdentifier
  submissionId String   @map("submission_id") @db.UniqueIdentifier
  fromStatus   String?  @map("from_status") @db.VarChar(16)
  toStatus     String   @map("to_status") @db.VarChar(16) // hold | accept | reject | revision
  actorId      String   @map("actor_id") @db.UniqueIdentifier
  note         String?  @db.VarChar(500)
  isBackfill   Boolean  @default(false) @map("is_backfill") @db.Bit
  createdAt    DateTime @default(now()) @map("created_at") @db.DateTime2

  @@index([submissionId, createdAt])
  @@map("submission_status_history")
}

model ScoringResultHistory {
  id        String   @id @default(uuid()) @db.UniqueIdentifier
  resultId  String   @map("result_id") @db.UniqueIdentifier
  event     String   @db.VarChar(24) // CALCULATED | RECALCULATED | MANUAL_SET | OVERRIDDEN | FINALIZED | CANCELLED
  oldScore  Decimal? @map("old_score") @db.Decimal(5, 4)
  newScore  Decimal? @map("new_score") @db.Decimal(5, 4)
  actorId   String   @map("actor_id") @db.UniqueIdentifier
  reason    String?  @db.VarChar(500)
  createdAt DateTime @default(now()) @map("created_at") @db.DateTime2

  @@index([resultId, createdAt])
  @@map("scoring_result_history")
}

model ScoringParameter {
  indicatorCode String  @map("indicator_code") @db.VarChar(32)
  level         String  @db.VarChar(16) // S1 | D3 | D4
  name          String  @db.VarChar(32) // a | b | c | ambang
  value         Decimal @db.Decimal(10, 4)
  isProvisional Boolean @default(false) @map("is_provisional") @db.Bit

  @@id([indicatorCode, level, name])
  @@map("scoring_parameters")
}
```

### 1.4 Aturan Integritas & View T-SQL

1. **CHECK Constraints:**
   - `final_score BETWEEN 0 AND 4` (juga `auto_score` & `manual_score` bila tidak NULL).
   - `source = 'AUTO' OR (manual_reason IS NOT NULL AND LEN(LTRIM(RTRIM(manual_reason))) > 0)`.
2. **Append-only Triggers:** Trigger `INSTEAD OF UPDATE, DELETE` pada `submission_status_history` dan `scoring_result_history` yang melempar `RAISERROR('Append-only table', 16, 1)`.
3. **Strategi Migrasi Aman:**
   - Migrasi 1: buat tabel baru + kolom `program_id` nullable.
   - Backfill: buat prodi `SD-S1` (S1 Sains Data) & `FAK-FTMM` (`kind = FAKULTAS`), isi `program_id` pada semua `data_submissions` dan `scoring_result` lama, isi `account_programs` dari akun dosen eksisting, buat 1 baris `submission_status_history` (`is_backfill = 1`) per submission lama, seed `program_requirements` (prodi aktif × requirement scope PRODI).
   - Migrasi 2: ubah `program_id` menjadi `NOT NULL`, tambah constraint unik `(data_requirement_id, period_id, program_id, version)`.
4. **View `vw_program_coverage`:**

```sql
CREATE VIEW vw_program_coverage AS
SELECT p.id AS program_id, p.code AS program_code, p.name AS program_name,
       dr.id AS requirement_id, dr.name AS requirement_name,
       per.id AS period_id, per.label AS period_label, per.end_date,
       s.id AS submission_id, s.version, s.is_late,
       CASE WHEN s.id IS NULL THEN 'belum'
            WHEN s.status = 'hold' THEN 'menunggu_review'
            ELSE s.status END AS coverage_status
FROM programs p
JOIN program_requirements pr ON pr.program_id = p.id AND pr.is_active = 1
JOIN data_requirements dr    ON dr.id = pr.requirement_id AND dr.deleted_at IS NULL
JOIN periods per             ON per.frequency_code = dr.frequency_code AND per.deleted_at IS NULL
OUTER APPLY (SELECT TOP 1 * FROM data_submissions x
             WHERE x.program_id = p.id AND x.data_requirement_id = dr.id
               AND x.period_id = per.id AND x.deleted_at IS NULL
             ORDER BY x.version DESC) s
WHERE p.is_active = 1;
```

---

## 2. Kontrak API & Aturan RBAC (Fase 2)

### 2.1 Matriks RBAC

| Peran | Cakupan |
|---|---|
| `lecturer` (Dosen PIC) | Baca/unggah submission & baca skor untuk prodi di `account_programs`; membalas komentar skor prodinya. |
| `kaprodi` | Baca penuh + peninjauan submission di prodinya (`account_programs`); membalas komentar skor; tidak menginput skor. |
| `verificator` / `verifier` | Baca lintas prodi; hak tulis terbatas hanya untuk **skor manual (`DRAFT`)** dan **komentar skor**; tidak mengubah submission atau master. |
| `admin` | Kelola master lintas prodi (termasuk Prodi, Keanggotaan, Kewajiban); finalisasi dan override skor (`FINAL`). |
| `dekan` / `director` | Seluruh fitur lintas prodi, termasuk finalisasi dan override skor (`FINAL`). |

### 2.2 Ringkasan Endpoint Baru / Diperluas

Seluruh endpoint mengikuti pola POST-RPC (`operationType`: `CREATE | READ | UPDATE | DELETE`) dan amplop respons standar `{ status, message, data }`.

- `POST /programs` — CRUD prodi (`CREATE`, `READ`, `UPDATE`, `DELETE`)
- `POST /programs/members` — Atur anggota `account_programs` (`CREATE`, `READ`, `DELETE`, serta `bulk_csv`)
- `POST /programs/requirements` — Atur kewajiban `program_requirements` (`READ`, `UPDATE`)
- `POST /coverage` (`READ`) — Filter `period_id`, `program_id`, `requirement_id`, `coverage_status`
- `POST /submissions` (`CREATE`, `READ`) — Wajib/filter `program_id`; tolak jika tidak ada di `program_requirements` prodi; versi bertambah per `(requirement_id, period_id, program_id)`; `is_secret` tetap membatasi akses lintas prodi.
- `POST /submissions/history` (`READ`) — Timeline versi & `submission_status_history` per `(requirement_id, period_id, program_id)`.
- `POST /scoring/results` (`READ`) — Filter `program_id`, `period_id`, mode agregat Lv2 (rata-rata antar-prodi).
- `POST /scoring/manual` (`CREATE`, `UPDATE`, `READ`) — Verifikator input `DRAFT`, Admin/Dekan/Director finalisasi atau override (`FINAL`); alasan wajib; otomatis tambah komentar & kirim notifikasi ke PIC prodi. Kalkulasi ulang otomatis **tidak** menimpa skor `MANUAL`/`OVERRIDE` berstatus `FINAL`.
- `POST /scoring/comments` (`CREATE`, `READ`, `UPDATE`, `DELETE`) — Utas komentar per `result_id` (`CATATAN | PERTANYAAN | KEPUTUSAN`); hapus lunak oleh penulis atau Admin.
- `POST /scoring/history` (`READ`) — Timeline `scoring_result_history`.

---

## 3. Miniworld (`simutu_miniworld`) & ETL (Fase 6)

- **Prisma schema terpisah:** `prisma/miniworld.prisma` + client terpisah.
- **Tabel:** `lecturers`, `cohorts`, `research`, `research_students`, `community_service`, `pkm_students`, `publications`, `citations`, `ip_outputs`, `achievements`, `tracer_responses`, `courses`, `partnerships`, `etl_mapping`, `etl_runs`.
- **Lineage wajib di setiap baris:** `program_code`, `period_code`, `source_submission_id`, `is_superseded`.
- **Pemicu ETL:** hanya saat status submission berubah menjadi `accept` (dan CSV valid template).
- **Idempotensi:** upsert berdasarkan `(program_code, period_code, natural_key)`; baris dari versi submission sebelumnya ditandai `is_superseded = 1`; jumlah baris dicatat ke `action_logs` & `etl_runs`.
- **View Rekap:** `vw_ndtps`, `vw_pkm_counts`, `vw_research_counts`, dll. untuk memasok input AMI per prodi per periode.
