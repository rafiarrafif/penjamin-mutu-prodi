# Task List — Perbaikan & Penyesuaian Frontend SIMUTU

Disusun dari: (1) hasil analisis OpenAPI terdeploy vs kode frontend, (2) keluhan pengguna yang sudah dilaporkan.

Status: `[ ]` belum · `[x]` selesai · `[~]` sebagian

---

## 🔴 Kritis — Bug yang langsung terasa

- [x] **T01** — Scoring result schema tidak cocok: OpenAPI memakai `submission_id` + `scoring_method_id` sebagai key komposit (tidak ada `id`), status enum `loading/failed/complete`, dan result bertipe `string`. Skema frontend saat ini memakai banyak alias (`data_submission_id`, `dataSubmissionId`, dll.) yang tidak ada di OpenAPI terdeploy. Harus diselaraskan agar halaman Scoring bisa menampilkan hasil dengan benar dan tombol Batalkan bekerja.
- [x] **T02** — Scoring method schema tidak cocok: OpenAPI menambahkan field baru `objective_requirement_name` (nama requirement langsung di respons). Frontend saat ini masih lookup manual via map. Perlu tambahkan ke schema dan pakai langsung di tabel.
- [x] **T03** — Abort scoring request shape salah: OpenAPI `/scoring/scoring/results/abort` mensyaratkan `scoring_method_id` + `submission_id`, tapi kode frontend menggunakan field yang sama dengan status check dari respons lama yang kini tidak ada `id`. Harus dipastikan field yang dikirim ke endpoint abort adalah `scoring_method_id` + `submission_id` dari baris hasil.
- [x] **T04** — `useMyDepartmentScopeQuery` terlalu lambat dan N+1: Memanggil `getspecific` untuk setiap departemen, lalu kembali dari `members/getlist` untuk setiap departemen. Untuk dosen, ini bisa >10 request saat login. Perbaiki agar hanya 1 `getalllist` + 1 `members/getlist` per departemen yang dosen kemungkinan terdaftar, dan cache hasilnya dengan benar.
- [x] **T05** — Dosen tidak bisa melihat apapun meski sudah di-assign: `active_members` di response `getspecific` hanya berisi `account_id` tanpa email. Matching UUID rentan gagal kalau terjadi perbedaan case atau format. Fix: gunakan `members/getlist` (yang punya email) sebagai sumber primer matching, bukan `active_members`.

---

## 🟠 Penting — Fitur belum lengkap atau salah tampil

- [x] **T06** — Halaman Submissions kosong untuk dosen: Backend mengembalikan 500 untuk `/submissions/getalllist` (bug `accountIdSubmitter` di repository). Frontend sudah menangani dengan `return []` untuk 500, tapi dosen tidak tahu kenapa kosong. Tambahkan banner informatif khusus untuk 500 (berbeda dari "tidak ada data").
- [x] **T07** — `ScoringResultSchema` perlu diperbarui sesuai OpenAPI: response punya `method` (object embed) dan `submission` (object embed) — frontend tidak mempergunakannya, sehingga tampilan scoring tidak lengkap (nama metode, requirement, periode tidak tampil dengan benar).
- [x] **T08** — `departments/pics/unassign` belum diimplementasikan di frontend: OpenAPI ada endpoint ini dengan body `department_id` + `data_requirement_id` + opsional `end_date`. Komponen `AssignPicModal` hanya assign, belum ada tombol unassign PIC di halaman detail departemen tab PIC.
- [x] **T09** — `invalidateQueries` untuk PIC assign/unassign tidak menyertakan invalidasi `MY_SCOPE_KEY`: sama seperti member, setelah PIC di-assign ke departemen, scope dosen tidak diperbarui. Tambahkan invalidasi `MY_SCOPE_KEY` di `useAssignPicMutation`.
- [x] **T10** — Filter submissions di halaman Submissions tidak menyertakan filter `role`-aware untuk dosen: dosen melihat semua submission dari semua departemen, bukan hanya yang terkait PIC-nya. Sebaiknya ada filter otomatis / info untuk dosen.
- [x] **T11** — `departments/getalllist` response punya `active_member_count` dan `active_pic_assignment_count` tapi tidak tampil di tabel departemen list. Tambahkan kolom ini.

---

## 🟡 Penyesuaian schema & validasi

- [x] **T12** — `SubmissionSchema` masih punya `account_id_submitter` dan `account_id_reviewer` yang tidak ada di OpenAPI terdeploy (sudah dipindahkan ke `action_logs`). Bersihkan field ini dari schema agar tidak memunculkan warning zod.
- [x] **T13** — Scoring result `result` bertipe `string | null` di OpenAPI (bukan `string | number`). Schema frontend memakai `z.union([z.string(), z.number()])`. Sesuaikan.
- [x] **T14** — `ScoringResultStatusSchema` di frontend masih memakai `['loading', 'finish', 'finished', 'error', 'failed', 'aborted']`. OpenAPI terdeploy hanya punya `['loading', 'failed', 'complete']`. Sesuaikan.
- [x] **T15** — `accounts/find` response items `additionalProperties: true` — tidak ada definisi field di OpenAPI. Pastikan schema frontend (`AccountSchema`) sudah cukup toleran (passthrough) dan `UserSearchSelect` menangani field yang mungkin tidak selalu ada.

---

## 🟢 UX / Tampilan

- [x] **T16** — Default `start_date` di `AssignMemberModal` sudah diisi hari ini — selesai di sesi ini. ✓
- [x] **T17** — `invalidateQueries` member sudah pakai `exact: false` — selesai. ✓  
- [x] **T18** — Setelah assign member, daftar member tidak langsung tampil karena `staleTime` cache. Tambahkan `refetchOnMount: 'always'` di `useDepartmentMembersQuery` agar selalu fetch ulang saat halaman dibuka.
- [x] **T19** — Halaman scoring: tombol "Hitung Skor" (CalculateScoringModal) memakai daftar submission dari `useSubmissionsQuery` yang 500 → list kosong → tidak bisa pilih submission. Tambahkan fallback: input manual submission ID jika list kosong.
- [x] **T20** — Halaman scoring tidak menampilkan `objective_requirement_name` dari method response. Pakai field ini di kolom "Kebutuhan Data" agar tidak perlu lookup manual.

---

## 📋 Backend (dicatat ke permintaan-ke-backend.md, tidak diimplementasikan di frontend)

- [x] **B01** — `POST /submissions/getalllist` sudah `200 OK` (terverifikasi di Bruno).
- [ ] **B02** — `active_members` di `getspecific` tidak menyertakan email. Sangat dibutuhkan untuk matching dosen.
- [ ] **B03** — Tidak ada endpoint bulk read member untuk semua departemen sekaligus (N+1 problem di scope query).
- [x] **B04** — `POST /departments/pics/assign` sudah diperbaiki di backend.
