# Laporan Proyek SIMUTU Prodi (SPM-Prodi)

---

## COVER

**LAPORAN PROYEK**

**SIMUTU PRODI (SPM-PRODI): SISTEM PENJAMINAN MUTU PROGRAM STUDI S1 SAINS DATA BERBASIS WEB**

Disusun oleh: Kelompok 2  
- Grecia Aulia Hermawan (`L0225003`)
- Ayu Anisa Istiqomah (`L0225018`)
- Muhammad Al Ghiffary Razan (`L0225026`)
- Helmi Arrafif Kanahaya (`L0225034`)

Dosen pengampu: Bambang Widoyono, S.T., M.T.I.

Program Studi S1 Sains Data Fakultas Teknologi Informasi dan Sains Data (FATISDA) Universitas Sebelas Maret Surakarta, 2026

---

## KATA PENGANTAR

Puji syukur penulis panjatkan ke hadirat Tuhan Yang Maha Esa atas terselesaikannya laporan proyek berjudul **"SIMUTU Prodi (SPM-Prodi): Sistem Penjaminan Mutu Program Studi S1 Sains Data Berbasis Web"**. Laporan ini memaparkan latar belakang, kerangka sistem, implementasi, dan hasil pengujian aplikasi yang dibangun untuk Program Studi S1 Sains Data, FATISDA, Universitas Sebelas Maret.

Penulis mengucapkan terima kasih kepada dosen pengampu, pengelola program studi, serta seluruh pihak yang membantu proses pengembangan dan penyusunan laporan ini. Penulis menyadari laporan ini masih memiliki kekurangan, sehingga kritik dan saran sangat diharapkan. Semoga laporan ini bermanfaat bagi pengembangan sistem penjaminan mutu program studi.

Surakarta, Desember 2026  
Penulis

---

## DAFTAR ISI

- Cover
- Kata Pengantar
- Daftar Isi, Daftar Tabel, Daftar Gambar
- **BAB 1 Pendahuluan**: 1.1 Latar Belakang dan Urgensi · 1.2 Tujuan · 1.3 Stakeholder Target · 1.4 Batasan Masalah
- **BAB 2 Kerangka Sistem**: 2.1 Analisis Kebutuhan · 2.2 Data Flow Diagram · 2.3 UML (Use Case, Sequence) · 2.4 Class Diagram (Basis Data) · 2.5 Environment Resources · 2.6 Software Pendukung
- **BAB 3 Implementasi**: 3.1 Arsitektur Sistem Informasi · 3.2 Antarmuka dan Flow (beserta Daftar Tangkapan Layar) · 3.3 Arsitektur API · 3.4 Mapping DB Impact · 3.5 Test Script · 3.6 Alur Implementasi · 3.7 User Guideline · 3.8 Analisa
- **BAB 4 Penutup**: 4.1 Kesimpulan · 4.2 Saran
- Referensi

---

## DAFTAR TABEL

| Tabel | Judul | Subbab |
| --- | --- | --- |
| 1 | Stakeholder target | 1.3 |
| 2 | Kebutuhan bisnis | 2.1.1 |
| 3 | Kebutuhan fungsional dan DoD | 2.1.2 |
| 4 | Kebutuhan non-fungsional dan DoD | 2.1.3 |
| 5 | Peran dan kewenangan | 2.1.4 |
| 6 | Environment resources | 2.5 |
| 7 | Software pendukung | 2.6 |
| 8 | Flow antarmuka fungsional | 3.2.1 |
| 9 | Perwujudan antarmuka non-fungsional | 3.2.2 |
| 10 | Arsitektur API per modul | 3.3 |
| 11 | Mapping DB impact | 3.4 |
| 12 | Hasil pemeriksaan sistem | 3.5 |
| 13 | Ringkasan test script positif (happy path) & negatif (sad path) | 3.5 |
| 14 | Analisa pencapaian tujuan | 3.8 |

---

## DAFTAR GAMBAR

| Gambar | Judul | Subbab |
| --- | --- | --- |
| 2.1 | DFD Level 0 SIMUTU Prodi | 2.2 |
| 2.2 | DFD Level 1 SIMUTU Prodi | 2.2 |
| 2.3 | Use case diagram SIMUTU Prodi | 2.3.1 |
| 2.4 | Sequence diagram unggah submission | 2.3.2 |
| 2.5 | Sequence diagram review submission | 2.3.2 |
| 2.6 | Class diagram basis data SIMUTU Prodi | 2.4 |
| 3.1 | Arsitektur sistem informasi SIMUTU Prodi | 3.1 |
| 3.2 | Halaman Landing & Login Google OAuth | 3.2.3 |
| 3.3 | Halaman Akses Ditolak / Contact Admin | 3.2.3 |
| 3.4 | Dashboard Utama & Widget Tugas (Tasklist) | 3.2.3 |
| 3.5 | Manajemen Akun, Pencarian Nama/NIP & Bulk Create CSV | 3.2.3 |
| 3.6 | Master Data (Kategori, Frekuensi & Periode Otomatis) | 3.2.3 |
| 3.7 | Detail Kebutuhan Data & Template Kolom CSV | 3.2.3 |
| 3.8 | Manajemen Departemen, Anggota & Penugasan Multi-PIC | 3.2.3 |
| 3.9 | Form Unggah Submission (Pratinjau CSV, `proof_link`, `is_public`/`is_secret`) | 3.2.3 |
| 3.10 | Daftar Submissions & Detail Submission (Riwayat Versi & Pratinjau Berkas) | 3.2.3 |
| 3.11 | Antrean Review & Modal Inspeksi Data CSV | 3.2.3 |
| 3.12 | Editor Calculated Field Metode Scoring (`mathjs`) | 3.2.3 |
| 3.13 | Modal Hitung Skor Submission & Tabel Hasil Kalkulasi | 3.2.3 |
| 3.14 | Halaman Notifikasi (Template Rutin & Target Departemen) | 3.2.3 |
| 3.15 | Halaman Audit Log Aktivitas Sistem | 3.2.3 |

---

## BAB 1 PENDAHULUAN

### 1.1 Latar Belakang dan Urgensi
Penjaminan mutu internal wajib dijalankan setiap perguruan tinggi di Indonesia. Kewajiban ini bersumber dari Undang-Undang No. 12 Tahun 2012 tentang Pendidikan Tinggi dan diperbarui melalui Permendikbudristek No. 53 Tahun 2023, yang menempatkan Sistem Penjaminan Mutu Internal (SPMI) sebagai siklus Penetapan, Pelaksanaan, Evaluasi, Pengendalian, dan Peningkatan (PPEPP) [1][2]. Program studi, termasuk S1 Sains Data FATISDA UNS, menanggung beban pengumpulan bukti mutu yang berulang setiap periode: bulanan, kuartalan, semester, hingga tahunan.

Beberapa penelitian terdahulu menunjukkan bahwa pengelolaan SPMI yang konvensional menimbulkan masalah yang sama. Pada Prodi D3 Manajemen Informatika Universitas Teknologi Digital PSDku Tegal, dokumen mutu tersebar di berkas fisik, Google Drive, dan Microsoft Office sehingga sulit dilacak, terduplikasi, dan memperlambat monitoring serta persiapan akreditasi [1]. Temuan serupa dilaporkan di Institut Bisnis dan Informatika Stikom Surabaya [3], serta penelitian di Universitas Tanjungpura yang menegaskan perlunya sistem informasi agar monitoring dan pengambilan keputusan mutu berjalan cepat [4].

Kondisi tersebut juga berlaku di Prodi S1 Sains Data. Pengiriman berkas melalui email atau grup chat dan rekapitulasi skor secara manual di Excel membuat riwayat versi tidak terlacak, keterlambatan sulit dibuktikan, hak akses dokumen rahasia tidak terkontrol, dan skor mutu rawan salah hitung. Karena itu dibutuhkan satu platform terpadu yang memvalidasi struktur bukti saat unggah, menjaga riwayat versi, membatasi akses per peran, dan menghitung skor mutu otomatis. **SIMUTU Prodi (SPM-Prodi)** dikembangkan untuk menjawab kebutuhan itu, sehingga kesiapan bukti akreditasi tersedia secara rutin sepanjang periode, bukan baru dikumpulkan menjelang visitasi.

### 1.2 Tujuan
Proyek ini memiliki lima tujuan spesifik:
1. Membangun aplikasi web SIMUTU Prodi yang mengelola master data mutu (kategori data, frekuensi, periode pelaporan, kebutuhan data) beserta template kolom CSV.
2. Menyediakan pengumpulan bukti mutu (submission) dengan batas berkas 10 MB, validasi otomatis struktur CSV terhadap template, tautan bukti eksternal (`proof_link`), kontrol visibilitas publik/rahasia (`is_public` / `is_secret`), dan versi otomatis pada unggah ulang.
3. Menerapkan kontrol akses berbasis peran (RBAC) untuk empat peran (`Lecturer`, `Verificator`, `Admin`, `Director`) beserta autentikasi Google OAuth 2.0 (PKCE) dan audit log aktivitas.
4. Menyediakan alur peninjauan submission (`hold`, `accept`, `reject`, `revision`) dan perhitungan skor mutu otomatis berbasis Calculated Field dengan fungsi `mathjs` standar.
5. Memverifikasi kualitas sistem melalui typecheck, unit/contract/smoke test, audit kontrak OpenAPI, dan production build.

### 1.3 Stakeholder Target

| Stakeholder | Kepentingan terhadap sistem |
| --- | --- |
| Dosen PIC (`Lecturer`) | Mengunggah bukti mutu departemen yang menjadi tanggung jawabnya dan memicu perhitungan skor. |
| Admin Program Studi (`Admin`) | Mengelola master data, akun, departemen, antrean review, metode scoring, dan notifikasi. |
| Direktur / Kaprodi (`Director`) | Memantau seluruh capaian mutu, mengelola sistem secara penuh, dan memutuskan hasil peninjauan. |
| Verifikator (`Verificator`) | Memeriksa data, submission, dan skor tanpa mengubahnya (*read-only*). |
| Tim akreditasi dan pihak eksternal | Mengakses bukti berstatus publik (`is_public`) untuk kebutuhan akreditasi dan transparansi. |

### 1.4 Batasan Masalah
- Sistem melayani satu program studi, yaitu S1 Sains Data FATISDA UNS.
- Lingkup laporan ini berfokus pada sisi frontend (React 19, TypeScript 5.8, Vite 7) yang mengonsumsi REST API backend yang sudah tersedia (ElysiaJS di atas Bun) pada kontrak OpenAPI 3.1.2 (`frontend/docs/openapi-backend.json`).
- Login hanya melalui Google OAuth 2.0 (PKCE) untuk akun yang sudah didaftarkan Admin; akun belum terdaftar diarahkan ke halaman `/contact-admin`.
- Setiap submission berisi satu berkas maksimal 10 MB (`10.485.760` byte). Pratinjau hanya untuk PDF dan gambar raster; HTML dan SVG diblokir untuk mencegah XSS.
- Rumus scoring hanya memakai fungsi `mathjs` standar: `mean`, `sum`, `count`, `min`, `max`, `median`, `mode`, `std`, `round`.
- Pengujian mencakup typecheck, unit/contract/smoke test, audit kontrak API, dan build produksi; pengujian beban skala besar berada di luar lingkup.

---

## BAB 2 KERANGKA SISTEM

### 2.1 Analisis Kebutuhan

#### 2.1.1 Kebutuhan Bisnis (Business Needs)

| Kode | Kebutuhan bisnis |
| --- | --- |
| BN-01 | Menggantikan pengiriman berkas lewat email/chat dan rekap skor manual di Excel dengan satu platform terpadu. |
| BN-02 | Menjamin bukti mutu terkumpul tepat waktu per periode dengan penanda keterlambatan otomatis. |
| BN-03 | Menjaga keutuhan bukti: setiap unggah ulang menjadi versi baru dan riwayatnya dapat ditelusuri. |
| BN-04 | Membatasi akses dokumen sesuai peran dan tingkat kerahasiaan (`is_secret` vs `is_public`). |
| BN-05 | Menghasilkan skor mutu yang konsisten dan dapat dihitung ulang dari rumus yang terdokumentasi. |
| BN-06 | Menyediakan jejak audit untuk akuntabilitas dan kesiapan akreditasi. |

#### 2.1.2 Kebutuhan Fungsional dan Definition of Done (DoD)

| Kode | Kebutuhan fungsional | Definition of Done |
| --- | --- | --- |
| FR-01 | Login Google OAuth (PKCE) dan penanganan akun belum terdaftar | Pengguna terdaftar masuk ke dashboard; respons 403 mengarahkan ke `/contact-admin` dengan pesan penolakan dan kontak resmi prodi. |
| FR-02 | Manajemen akun: tambah, ubah profil/NIP, nonaktifkan, cari nama/NIP, bulk create CSV | CRUD akun berjalan; NIP opsional 18 karakter; bulk CSV ditolak bila header atau isi baris tidak sesuai template. |
| FR-03 | Master data: kategori data, frekuensi, periode, kebutuhan data | Periode terbentuk otomatis sesuai rentang dan frekuensi; template kolom CSV tersimpan dengan nama simbol `mathjs` valid dan tipe `string`/`number`/`boolean`. |
| FR-04 | Departemen dan multi-PIC | Dosen dapat ditambah/diubah per departemen (tersaring yang belum terdaftar); multi-PIC dapat ditetapkan atau dicopot per kebutuhan data. |
| FR-05 | Submission bukti | Satu berkas maksimal 10.485.760 byte; CSV diparse, divalidasi terhadap template, dan dipratinjau; `proof_link` opsional; `is_public` dan `is_secret` saling eksklusif; lewat `end_date` ditandai Terlambat; unggah ulang membentuk versi baru. |
| FR-06 | Review submission | Admin/Director menetapkan `accept`, `reject`, atau `revision`; catatan wajib untuk `reject` dan `revision`; status awal `hold` tersedia. |
| FR-07 | Pratinjau aman dan inspeksi data | Hanya PDF dan gambar raster yang dipratinjau; `text/html` dan `image/svg+xml` diblokir; unduh base64 dan inspeksi tabel CSV tersedia. |
| FR-08 | Scoring Calculated Field | Editor rumus memvalidasi AST terhadap fungsi `mathjs` standar, menolak fungsi non-standar dengan saran, mendukung simulasi lokal, target `success_rate`, jalankan dan batalkan (`abort`) job. |
| FR-09 | Notifikasi | Notifikasi (termasuk template rutin) dapat dibuat per penerima atau departemen, diubah, dan dihapus. |
| FR-10 | Audit log | Aktivitas penting tercatat dan dapat ditelusuri pada halaman Audit Log. |

#### 2.1.3 Kebutuhan Non-Fungsional dan Definition of Done (DoD)

| Kode | Kebutuhan non-fungsional | Definition of Done |
| --- | --- | --- |
| NFR-01 | Keamanan sesi | Token JWT hanya di HTTP-only cookie; seluruh request melalui proxy `/api/proxy/*`; sesi disimpan di Redis. |
| NFR-02 | Keamanan konten | Pratinjau memblokir HTML dan SVG untuk mencegah XSS. |
| NFR-03 | Kontrak API | Seluruh pemanggilan `call()` dan `callMultipart()` sesuai OpenAPI 3.1.2 (59/59 sesuai). |
| NFR-04 | Kualitas kode | `tsc --noEmit` tanpa error; 40/40 tes Vitest lulus. |
| NFR-05 | Performa muat | Lazy loading per halaman; build produksi sukses (2877 modul). |
| NFR-06 | Kegunaan | Antarmuka responsif (Tailwind CSS), pesan galat jelas (banner & toast), form tervalidasi (React Hook Form + Zod). |
| NFR-07 | Konsistensi validasi | Validator rumus klien selaras dengan validator backend (`mathjs` standar). |

#### 2.1.4 User Management dan Peran

| Peran | Kewenangan utama |
| --- | --- |
| `Lecturer` (Dosen PIC) | Membaca data referensi; CRUD submission dan memicu/membatalkan kalkulasi skor untuk kebutuhan data yang menjadi PIC departemen aktifnya; mengelola profil sendiri. |
| `Verificator` | *Read-only* atas data pemantauan, submission, dokumen, dan hasil scoring. |
| `Admin` | Mengelola master data, departemen dan PIC, akun (termasuk bulk CSV), antrean review, metode dan kalkulasi scoring, serta notifikasi (kecuali approval provision dan perubahan role). |
| `Director` (Kaprodi) | Akses penuh ke seluruh fitur manajemen, peninjauan, scoring, dan pemantauan. |

#### 2.1.5 Audit Login dan Akses
Seluruh aktivitas penting (login, perubahan akun, unggah dan review submission, perubahan master data, eksekusi scoring) dicatat dan ditampilkan pada halaman Audit Log yang dapat ditelusuri oleh peran berwenang.

### 2.2 Data Flow Diagram (DFD)
> **[TEMPAT GAMBAR: Gambar 2.1 — DFD Level 0 SIMUTU Prodi]**  
> *Penjelasan gambar:* Diagram konteks yang memperlihatkan satu proses utama `0. SIMUTU Prodi` berinteraksi dengan 5 entitas luar: `Google OAuth` (permintaan PKCE & identitas akun), `Dosen PIC / Lecturer` (berkas bukti mutu -> status & skor), `Verificator` (permintaan data -> data & skor read-only), `Admin` (data master & akun -> antrean review), dan `Director` (keputusan review -> capaian mutu & skor).

> **[TEMPAT GAMBAR: Gambar 2.2 — DFD Level 1 SIMUTU Prodi]**  
> *Penjelasan gambar:* Diagram dekomposisi 6 proses (`1.0 Autentikasi`, `2.0 Kelola Data Master`, `3.0 Kelola Submission`, `4.0 Review Submission`, `5.0 Scoring`, `6.0 Notifikasi dan Audit`) beserta 3 penyimpanan data (`D1 Akun`, `D2 Data Master`, `D3 Submission`).

### 2.3 UML

#### 2.3.1 Use Case Diagram
> **[TEMPAT GAMBAR: Gambar 2.3 — Use Case Diagram SIMUTU Prodi]**  
> *Penjelasan gambar:* Memperlihatkan 4 aktor (`Verificator`, `Dosen PIC`, `Admin`, dan `Director` yang mewarisi hak `Admin`) serta 9 use case utama: Lihat pemantauan, Unggah submission, Kelola akun, Kelola data master, Departemen dan PIC, Review submission, Kelola notifikasi, Lihat audit log, dan Hitung skor mutu.

#### 2.3.2 Sequence Diagram
> **[TEMPAT GAMBAR: Gambar 2.4 — Sequence Diagram Unggah Submission]**  
> *Penjelasan gambar:* Alur interaksi `Dosen PIC -> Frontend -> Backend API -> SQL Server`: memilih kebutuhan data & periode, mengunggah berkas (maks 10 MB), parsing & validasi CSV di frontend, pengiriman `POST /submissions/` (`multipart/form-data` beserta `proof_link`, `is_public`, `is_secret`), penyimpanan versi baru di database, dan pembaruan status ke pengguna.

> **[TEMPAT GAMBAR: Gambar 2.5 — Sequence Diagram Review Submission]**  
> *Penjelasan gambar:* Alur interaksi `Admin/Director -> Frontend -> Backend API -> SQL Server`: membuka antrean review (`POST /submissions/getalllist`), memilih status (`accept`/`reject`/`revision`) dan catatan reviewer, mengirim `POST /submissions/review` (`UPDATE`), menyimpan status ke database, dan menampilkan hasil review terbaru.

### 2.4 Class Diagram (Basis Data)
> **[TEMPAT GAMBAR: Gambar 2.6 — Class Diagram Basis Data SIMUTU Prodi]**  
> *Penjelasan gambar:* Model logis entitas basis data mengikuti skema Prisma backend: `Account` (id UUID, fullname, email, nip, sex, role, is_active), `Department`, `DepartmentHistory`/`Member`, `DepartmentPic`, `DataCategory`, `Frequency`, `Period` (`start_date`, `end_date`), `DataRequirement`, `RequirementColumn` (`name`, `data_type`: string/number/boolean), `Submission` (`data_requirement_id`, `period_id`, `status`, `reviewer_message`, `reviewed_at`, `proof_link`, `is_public`, `created_at`), `DataEntry` (`file_name`, `file_type`, `file_size_bytes`, `is_secret`), `ScoringMethod` (`formula`, `success_rate`), `ScoringResult` (key komposit `submission_id` + `scoring_method_id`, `status`, `result`), `Notification`, dan `AuditLog`.

### 2.5 Environment Resources

| Komponen | Server (backend, SQL Server, Redis) | Klien (pengguna) | Mesin pengembang |
| --- | --- | --- | --- |
| Prosesor | 4 vCPU | Dual-core 2 GHz | Quad-core 2,5 GHz |
| Memori | 8 GB RAM | 4 GB RAM | 8 GB RAM |
| Penyimpanan | 100 GB SSD (berkas bukti dan basis data) | 1 GB ruang bebas | 20 GB SSD |
| Jaringan | 10 Mbps dengan IP publik dan HTTPS | 2 Mbps | 5 Mbps |
| Sistem operasi | Linux server atau Windows Server | Windows, macOS, Linux, Android, iOS | Windows, macOS, atau Linux |

### 2.6 Software Pendukung

| Kategori | Perangkat lunak | Fungsi |
| --- | --- | --- |
| Frontend | React 19, TypeScript 5.8, Vite 7 | Kerangka antarmuka, bahasa bertipe, dan bundler. |
| UI | Tailwind CSS 4, Lucide React | Gaya responsif dan ikon. |
| Routing dan data | React Router DOM, TanStack Query | Navigasi dengan lazy loading, caching dan sinkronisasi data server. |
| Form | React Hook Form, Zod | Pengelolaan form dan validasi skema. |
| Kalkulasi | mathjs | Parsing AST, validasi fungsi/variabel, dan simulasi formula. |
| Backend | ElysiaJS di atas Bun | REST API pola POST-RPC. |
| Basis data | SQL Server (Prisma ORM), Redis | Data utama dan penyimpanan sesi. |
| Autentikasi | Google OAuth 2.0 (PKCE), JWT | Login dan sesi. |
| Kontrak API | OpenAPI 3.1.2 | Spesifikasi endpoint (`frontend/docs/openapi-backend.json`). |
| Pengujian | vitest, tsc | Unit, contract, smoke test, dan typecheck. |
| Peramban | Chrome, Edge, Firefox, Safari versi terbaru | Akses pengguna. |

---

## BAB 3 IMPLEMENTASI

### 3.1 Arsitektur Sistem Informasi
SIMUTU memisahkan antarmuka, proxy, backend, dan penyimpanan. Frontend adalah aplikasi satu halaman (SPA) yang memanggil backend hanya melalui proxy `/api/proxy/*`; backend ElysiaJS di atas Bun menyimpan data di SQL Server lewat Prisma ORM dan sesi di Redis. Login dilakukan melalui Google OAuth 2.0 (PKCE).

> **[TEMPAT GAMBAR: Gambar 3.1 — Arsitektur Sistem Informasi SIMUTU Prodi]**  
> *Penjelasan gambar:* Diagram 4 lapis yang memperlihatkan alur: `Pengguna (Lecturer/Verificator/Admin/Director)` -> `Frontend SPA (React 19, TS 5.8, Vite 7, TanStack Query, Zod, mathjs)` -> `Proxy (/api/proxy/*, JWT HTTP-only cookie)` -> `Backend API (ElysiaJS Bun, REST POST-RPC, OpenAPI 3.1.2)` -> `SQL Server (Prisma ORM)` & `Redis (Sesi)`, serta integrasi `Google OAuth 2.0 (PKCE)`.

### 3.2 Antarmuka Pengguna dan Flow Setiap Fungsionalitas

#### 3.2.1 Fungsional

| Kode | Halaman | Flow penggunaan |
| --- | --- | --- |
| FR-01 | Login (`/login`), Contact Admin (`/contact-admin`) | Klik Masuk dengan Google, sistem meminta URL otorisasi PKCE, pengguna memilih akun Google, callback diproses. Akun terdaftar masuk dashboard; akun belum terdaftar (403) diarahkan ke `/contact-admin`. |
| FR-02 | Manajemen Akun (`/accounts`) | Pilih Tambah Akun atau Bulk CSV, isi form atau unggah CSV, sistem memvalidasi header dan baris, simpan. Pencarian memakai nama atau NIP; akun dapat dinonaktifkan. |
| FR-03 | Master Data (`/master/categories`, `/master/frequencies`, `/master/periods`, `/master/requirements/:id`) | Admin menambah kategori dan frekuensi, membuat periode (multi-periode otomatis), membuat kebutuhan data, lalu mendefinisikan template kolom CSV pada halaman detail kebutuhan data. |
| FR-04 | Departemen (`/departments`, `/departments/:id`) | Pilih departemen, tambah atau ubah anggota dosen (dosen yang sudah terdaftar tersaring otomatis), tetapkan atau copot multi-PIC per kebutuhan data. |
| FR-05 | Submission (`/submissions`, `/submissions/new`, `/submissions/:id`) | Pilih kebutuhan data dan periode, unggah berkas (maks. 10 MB), pratinjau tabel bila CSV, isi `proof_link`, pilih visibilitas publik (`is_public`) atau rahasia (`is_secret`), kirim. Unggah ulang membentuk versi baru. |
| FR-06 | Antrean Review (`/review`) | Admin/Director membuka submission, memeriksa pratinjau atau inspeksi CSV, memilih `accept`, `reject`, atau `revision` (catatan wajib untuk `reject` dan `revision`). |
| FR-07 | Pratinjau dan Inspeksi | Pratinjau PDF atau gambar raster di modal; unduh berkas base64; buka modal tabel CSV. |
| FR-08 | Scoring (`/scoring`) | Pilih kebutuhan data, susun rumus di editor Calculated Field, simulasikan, tetapkan `success_rate`, pilih submission (tampil nama file, kebutuhan data, periode, status), jalankan; job berjalan dapat dibatalkan (`abort`). |
| FR-09 | Notifikasi (`/notifications`) | Pilih penerima atau departemen, tulis atau pilih template rutin, kirim; notifikasi dapat diubah atau dihapus. |
| FR-10 | Audit Log (`/audit`) | Buka halaman Audit Log dan telusuri aktivitas tercatat. |

#### 3.2.2 Perwujudan Antarmuka Non-Fungsional

| Kode | Perwujudan di antarmuka |
| --- | --- |
| NFR-01, NFR-02 | Sesi tidak terlihat pengguna (cookie HTTP-only); pratinjau HTML/SVG ditolak dengan pesan jelas. |
| NFR-05 | Halaman dimuat bertahap (*lazy loading*) dengan indikator pemuatan. |
| NFR-06 | Tata letak responsif; pesan galat validasi muncul pada kolom form terkait serta banner & toast. |
| NFR-07 | Editor rumus menandai fungsi non-standar dan menyarankan padanan, misalnya `mean(...)` untuk `avg(...)`. |

#### 3.2.3 Tempat Tangkapan Layar Antarmuka Sistem (Screenshot)

> **[TEMPAT GAMBAR: Gambar 3.2 — Halaman Landing (`/`) & Login (`/login`)]**  
> *Penjelasan gambar:* Tangkapan layar halaman landing SIMUTU Prodi yang menampilkan identitas Program Studi S1 Sains Data FATISDA UNS, foto gedung UNS, dan tombol **"Masuk dengan Google"** pada halaman login.

> **[TEMPAT GAMBAR: Gambar 3.3 — Halaman Pemberitahuan Akun Belum Terdaftar (`/contact-admin`)]**  
> *Penjelasan gambar:* Tangkapan layar halaman penolakan akses (`403`) saat email Google belum terdaftar di database, menampilkan pesan ringkas beserta alamat lengkap, telepon, dan email resmi Program Studi Sains Data FATISDA UNS (`sd.fatisda@unit.uns.ac.id`).

> **[TEMPAT GAMBAR: Gambar 3.4 — Dashboard Utama & Widget Tasklist (`/dashboard`)]**  
> *Penjelasan gambar:* Tangkapan layar halaman dashboard sesuai peran yang menampilkan ringkasan statistik submission, penanda keterlambatan, dan widget daftar tugas (Tasklist) beserta tombol aksi cepat.

> **[TEMPAT GAMBAR: Gambar 3.5 — Manajemen Akun, Pencarian Nama/NIP & Modal Bulk Create CSV (`/accounts`)]**  
> *Penjelasan gambar:* Tangkapan layar tabel daftar akun aktif, kolom pencarian berdasarkan Nama/NIP, form tambah/edit akun (dengan field NIP 18 karakter opsional), serta modal unggah CSV massal (Bulk Create Accounts) beserta pratinjau validasinya.

> **[TEMPAT GAMBAR: Gambar 3.6 — Master Data Kategori, Frekuensi & Pembuatan Multi-Periode Otomatis (`/master/periods`)]**  
> *Penjelasan gambar:* Tangkapan layar halaman manajemen periode pelaporan yang memperlihatkan form pemilihan template frekuensi (bulanan/kuartalan/semester/tahunan) dan pembuatan otomatis beberapa periode sekaligus sesuai rentang tahun.

> **[TEMPAT GAMBAR: Gambar 3.7 — Detail Kebutuhan Data & Template Kolom CSV (`/master/requirements/:id`)]**  
> *Penjelasan gambar:* Tangkapan layar halaman detail kebutuhan data yang menampilkan definisi Template Kolom CSV (nama kolom valid `mathjs` dan tipe data `string`/`number`/`boolean`), deteksi multi-separator (`;`, `,`, `\t`), serta daftar metode scoring terkait.

> **[TEMPAT GAMBAR: Gambar 3.8 — Detail Departemen, Anggota & Penugasan Multi-PIC (`/departments/:id`)]**  
> *Penjelasan gambar:* Tangkapan layar halaman detail departemen yang memperlihatkan daftar anggota dosen aktif, modal dropdown pencarian dosen (Nama/NIP -> UUID) yang otomatis menyaring dosen yang belum terdaftar, serta daftar penugasan multi-PIC kebutuhan data dengan tombol copot PIC.

> **[TEMPAT GAMBAR: Gambar 3.9 — Form Unggah Submission (`/submissions/new`)]**  
> *Penjelasan gambar:* Tangkapan layar form pengajuan bukti yang menampilkan pemilihan Kebutuhan Data & Periode (otomatis terfilter sesuai frekuensi), area dropzone file (maks 10 MB), kartu pratinjau tabel CSV & validasi kolom, input URL **`proof_link`**, serta checkbox **`is_public`** (dapat dicek tanpa login) dan **`is_secret`** (dokumen rahasia).

> **[TEMPAT GAMBAR: Gambar 3.10 — Daftar & Detail Submission (`/submissions` & `/submissions/:id`)]**  
> *Penjelasan gambar:* Tangkapan layar tabel daftar submission dengan badge status (`Menunggu`, `Diterima`, `Ditolak`, `Revisi`), badge `Publik`, badge `Rahasia`, tautan `Bukti Asli`, penanda `Terlambat`, serta halaman detail submission yang menampilkan riwayat versi dan pratinjau/unduh lampiran.

> **[TEMPAT GAMBAR: Gambar 3.11 — Antrean Review & Modal Inspeksi Data CSV (`/review`)]**  
> *Penjelasan gambar:* Tangkapan layar antrean review untuk Admin/Director yang menampilkan tombol aksi keputusan (`accept`, `reject`, `revision`), input catatan wajib reviewer, serta modal inspeksi isi tabel CSV submission.

> **[TEMPAT GAMBAR: Gambar 3.12 — Editor Calculated Field Metode Scoring (`ScoringMethodModal`)]**  
> *Penjelasan gambar:* Tangkapan layar modal penyusunan rumus Calculated Field ala Tableau pada halaman `/scoring`, menampilkan syntax highlighting kolom template yang terpanggil, daftar kolom & fungsi `mathjs` standar (`mean`, `sum`, `count`, `min`, `max`, `median`, `mode`, `std`, `round`), kotak validasi rumus real-time, simulasi hasil, dan input `success_rate`.

> **[TEMPAT GAMBAR: Gambar 3.13 — Modal Hitung Skor Submission & Tabel Hasil Kalkulasi (`/scoring`)]**  
> *Penjelasan gambar:* Tangkapan layar modal **Hitung Skor Submission** (`CalculateScoringModal`) yang menampilkan dropdown submission informatif (`<nama_file> — <Kebutuhan Data> · <Periode> [<Status>]`) terfilter sesuai metode, beserta tabel hasil kalkulasi skor (`complete`, `loading`, `failed`) dan tombol `Abort`.

> **[TEMPAT GAMBAR: Gambar 3.14 — Halaman Notifikasi (`/notifications`)]**  
> *Penjelasan gambar:* Tangkapan layar halaman pengiriman & pengelolaan notifikasi yang memperlihatkan pilihan template notifikasi rutin, pemilihan penerima per akun atau per departemen, serta aksi edit dan hapus notifikasi.

> **[TEMPAT GAMBAR: Gambar 3.15 — Halaman Audit Log (`/audit`)]**  
> *Penjelasan gambar:* Tangkapan layar halaman Audit Log yang menampilkan jejak aktivitas pengguna (aktor, waktu, modul, dan aksi) untuk keperluan penelusuran dan akreditasi.

---

### 3.3 Arsitektur API
Backend memakai pola **POST-RPC**: setiap panggilan JSON menggunakan method `POST` dengan body berisi `operationType` (`CREATE`, `READ`, `UPDATE`, atau `DELETE`), sedangkan unggah berkas memakai `multipart/form-data`. Frontend memanggil melalui `call()` dan `callMultipart()` lewat proxy `/api/proxy/*`. Seluruh 59 pemanggilan di `src/` sesuai dengan `frontend/docs/openapi-backend.json`.

| Modul | Endpoint Aktual (OpenAPI 3.1.2) | Input Utama | Output | Tabel DB Terkait |
| --- | --- | --- | --- | --- |
| Autentikasi | `POST /accounts/auth/request/google`, `GET /accounts/auth/callback/google`, `POST /accounts/auth/logout` | `callbackUri`, `code`, `state` | `authorizationUrl`; sesi JWT HTTP-only cookie (`403` bila belum terdaftar) | `Account`; Redis Session |
| Akun | `POST /accounts/find`, `POST /accounts/`, `POST /accounts/editfromadmin`, `POST /accounts/selfedit` | `operationType`, `search`, `fullname`, `email`, `role`, `nip` | Daftar akun (UUID) & profil akun | `Account` |
| Master Data | `POST /documents/categories/*`, `/documents/frequencies/*`, `/documents/periods/*`, `/documents/requirements/*`, `/documents/requirements/columns/*` | `operationType`, `name`, `frequency_code`, `start_date`, `end_date`, CSV kolom 2 baris | Entitas master data & daftar kolom template | `DataCategory`, `Frequency`, `Period`, `DataRequirement`, `RequirementColumn` |
| Departemen | `POST /departments/getalllist`, `/departments/members/getlist`, `/departments/members/add`, `/departments/pic/assign`, `/departments/pic/unassign` | `operationType`, `department_id`, `account_id`, `data_requirement_id` | Daftar departemen, anggota, dan penugasan multi-PIC | `Department`, `DepartmentHistory`, `DepartmentPic` |
| Submission | `POST /submissions/` (multipart), `/submissions/getalllist`, `/submissions/getspecific`, `/submissions/history`, `/submissions/entries/download` | `data_requirement_id`, `period_id`, `file` (maks 10 MB), `proof_link`, `is_public`, `is_secret` | Objek `Submission` + `entry`, riwayat versi, atau file base64 | `Submission`, `DataEntry` |
| Review | `POST /submissions/review` | `operationType: UPDATE`, `submission_id`, `status`, `reviewer_message` | `Submission` dengan status terbaru | `Submission` |
| Scoring | `POST /scoring/methods/getalllist`, `/scoring/methods/`, `/scoring/methods/edit`, `/scoring/methods/delete`, `/scoring/results/calculate`, `/scoring/results/abort`, `/scoring/results/getalllist` | `formula` (`mathjs` standar), `success_rate`, `scoring_method_id`, `submission_id` | `ScoringMethod` & `ScoringResult` (key komposit) | `ScoringMethod`, `ScoringResult` |
| Notifikasi | `POST /notifications/*` | `operationType`, penerima/departemen, template, isi | Daftar & status notifikasi | `Notification` |
| Audit Log | Endpoint log aktivitas sistem | `operationType: READ`, filter | Daftar catatan audit | `AuditLog` |

---

### 3.4 Mapping Dampak Basis Data (DB Impact)

| Fungsionalitas | Tabel / Entitas Terdampak | Operasi DML | SP / Function / View / Trigger |
| --- | --- | --- | --- |
| Login Google | `Account`, sesi Redis | `SELECT`; sesi dibuat | Tidak ada (via Prisma) |
| Manajemen akun & bulk CSV | `Account` | `INSERT`, `UPDATE`, `SELECT` | Tidak ada |
| Master data & kolom CSV | `DataCategory`, `Frequency`, `Period`, `DataRequirement`, `RequirementColumn` | `INSERT`, `UPDATE`, `DELETE`, `SELECT` | Tidak ada |
| Departemen & multi-PIC | `Department`, `DepartmentHistory`, `DepartmentPic` | `INSERT`, `UPDATE`, `DELETE`, `SELECT` | Tidak ada |
| Submission bukti | `Submission`, `DataEntry` | `INSERT` (versi baru saat unggah ulang), `SELECT` | Tidak ada |
| Review submission | `Submission` | `UPDATE` status, `reviewer_message`, `reviewed_at` | Tidak ada |
| Scoring | `ScoringMethod`, `ScoringResult` | `INSERT`, `UPDATE`, `DELETE`, `SELECT` | Tidak ada |
| Notifikasi | `Notification` | `INSERT`, `UPDATE`, `DELETE`, `SELECT` | Tidak ada |
| Audit log | `AuditLog` | `INSERT` (otomatis), `SELECT` | Tidak ada |

---

### 3.5 Test Script & Hasil Pengujian Sistem

| Pemeriksaan | Cakupan | Hasil |
| --- | --- | --- |
| TypeScript typecheck (`tsc --noEmit`) | Seluruh source code & test frontend | **Lolos** (0 error) |
| Unit, contract & smoke test (`vitest`) | 8 file tes: API client, skema Zod, formula `mathjs`, submissions & dropzone, RBAC & form, shared UI, contact-admin, dan system smoke test | **Lolos**, **40 dari 40 tes** |
| Audit kontrak OpenAPI | Seluruh pemanggilan `call()` dan `callMultipart()` terhadap `openapi-backend.json` | **Lolos**, **59 dari 59 pemanggilan sesuai** |
| Production build (`vite build`) | Kompilasi seluruh modul ke `dist/` | **Lolos**, **2877 modul** |

#### Ringkasan Test Script Positif (Happy Path — `TestScript_Frontend_SIMUTU.xlsx`)

| ID | Nama Fungsional | Endpoint | Ekspektasi & Hasil Aktual | Status |
| --- | --- | --- | --- | --- |
| `TS-FE-POS-001` | Request Login OAuth Google | `/accounts/auth/request/google` | Status 200, URL otorisasi PKCE diterima | Pass |
| `TS-FE-POS-002` | Akses Halaman Landing Publik | `/` | Halaman landing tampil normal (HTTP 200) | Pass |
| `TS-FE-POS-003` | Pencarian Akun (Nama/NIP -> UUID) | `/accounts/find` | Dropdown menampilkan Nama & NIP, emit UUID | Pass |
| `TS-FE-POS-004` | Buat Akun Baru & Bulk Create CSV | `/accounts/` | Akun tersimpan; bulk CSV validasi template | Pass |
| `TS-FE-POS-005` | Kelola Departemen, Anggota & PIC | `/departments/pic/assign` | PIC ditetapkan & scope dosen otomatis ter-refresh | Pass |
| `TS-FE-POS-006` | Buat Frekuensi & Periode Otomatis | `/documents/periods/` | `end_date` terhitung otomatis sesuai frekuensi | Pass |
| `TS-FE-POS-007` | Deteksi Multi-Separator Kolom CSV | `/documents/requirements/columns/` | Header CSV `;`, `,`, `\t` terpecah akurat | Pass |
| `TS-FE-POS-008` | Upload Submission (`proof_link` & `is_public`) | `/submissions/` | Tampil badge Publik & tautan Bukti Asli | Pass |
| `TS-FE-POS-009` | Review Submission (`accept`) | `/submissions/review` | Status berubah menjadi Diterima (`accept`) | Pass |
| `TS-FE-POS-010` | Buat & Edit Metode Scoring (`mathjs`) | `/scoring/methods/` & `/edit` | Formula `mean(...)` lolos validasi & tersimpan | Pass |
| `TS-FE-POS-011` | Hitung Skor Submission | `/scoring/results/calculate` | Dropdown tampilkan Nama File, Kebutuhan Data, Periode & Status | Pass |
| `TS-FE-POS-012` | Pratinjau & Unduh Dokumen | `/submissions/entries/download` | PDF/gambar dipratinjau aman; file lain terunduh | Pass |

#### Ringkasan Test Script Negatif (Sad Path — `TestScript_Frontend_SIMUTU.xlsx`)

| ID | Nama Fungsional | Endpoint | Ekspektasi & Hasil Aktual | Status |
| --- | --- | --- | --- | --- |
| `TS-FE-NEG-001` | Login Akun Belum Terdaftar | `/auth/callback` | Redirect ke `/contact-admin` dengan kontak resmi | Pass |
| `TS-FE-NEG-002` | Akses Endpoint Tanpa JWT | `/submissions/getalllist` | Ditolak server dengan HTTP 401 | Pass |
| `TS-FE-NEG-003` | Akses CRUD oleh `Verificator` | `/master/requirements`, `/submissions/new` | Aksi tulis & upload disembunyikan (read-only) | Pass |
| `TS-FE-NEG-004` | Kode Frekuensi Tidak Valid | `/documents/frequencies/` | Form menolak pola kode tidak sesuai | Pass |
| `TS-FE-NEG-005` | Tanggal Akhir Periode < Mulai | `/documents/periods/` | Form menolak submit (`end_date >= start_date`) | Pass |
| `TS-FE-NEG-006` | Upload File > 10 MB | `/submissions/` | `FileDropzone` menolak sebelum request dikirim | Pass |
| `TS-FE-NEG-007` | Input `proof_link` Bukan URL Valid | `/submissions/` | Skema menolak format URL non-http/https | Pass |
| `TS-FE-NEG-008` | Pratinjau HTML / SVG | `/submissions/:id` | `isSafePreviewMimeType` memblokir (`false`) | Pass |
| `TS-FE-NEG-009` | Review Reject/Revision Tanpa Catatan | `/submissions/review` | Skema mewajibkan catatan reviewer diisi | Pass |
| `TS-FE-NEG-010` | Formula Pakai Fungsi Non-Standar (`avg`) | `/scoring/methods/` | Ditolak klien dengan saran ganti ke `mean(...)` | Pass |
| `TS-FE-NEG-011` | Formula Pakai Kolom Asing | `/scoring/methods/` | Validator menolak variabel tak ada di template | Pass |
| `TS-FE-NEG-012` | Error Server saat Simpan Metode | `/scoring/methods/` | `DangerBanner` & toast error tampil jelas di modal | Pass |

---

### 3.6 Alur Implementasi
1. Menetapkan kebutuhan dan kontrak API berdasarkan spesifikasi OpenAPI 3.1.2 backend (`openapi-backend.json`).
2. Menyiapkan proyek frontend: React 19, TypeScript 5.8, Vite 7, Tailwind CSS 4, dan proxy `/api/proxy/*` dengan cookie HTTP-only.
3. Membangun lapisan API client (`call()` dan `callMultipart()`) dan skema Zod, termasuk routing dengan lazy loading dan TanStack Query.
4. Mengimplementasikan autentikasi Google OAuth (PKCE), halaman `/contact-admin`, dan kontrol akses berbasis 4 peran (`rbac.ts`).
5. Mengimplementasikan modul akun (termasuk pencarian Nama/NIP & Bulk CSV), master data, template kolom CSV, departemen, dan multi-PIC.
6. Mengimplementasikan submission: dropzone batas 10 MB, parsing & validasi CSV, `proof_link`, `is_public`/`is_secret`, versi otomatis, dan penanda Terlambat.
7. Mengimplementasikan antrean review, pratinjau aman PDF/gambar, unduh base64, dan modal inspeksi CSV.
8. Mengimplementasikan editor Calculated Field berbasis `mathjs` standar, simulasi lokal, eksekusi kalkulasi, dan pembatalan (`abort`) job.
9. Mengimplementasikan notifikasi (template rutin & target departemen) serta halaman audit log.
10. Menjalankan typecheck, Vitest (40/40 lulus), audit kontrak OpenAPI (59/59 sesuai), production build, serta menyusun BRD, SRS, FSD-TSD, Test Script Excel, dan laporan QA.

---

### 3.7 User Guideline
- **Masuk ke Sistem**: Buka `/login`, klik **Masuk dengan Google**, lalu pilih akun Google yang sudah didaftarkan Admin. Jika muncul halaman `/contact-admin`, hubungi kontak resmi Prodi Sains Data FATISDA UNS yang tertera.
- **Dosen PIC (`Lecturer`)**: Buka menu **Submissions -> Unggah Dokumen**, pilih kebutuhan data dan periode, seret/pilih 1 berkas (maks 10 MB), periksa pratinjau kolom bila CSV, isi `proof_link` bila perlu, pilih visibilitas publik (`is_public`) atau rahasia (`is_secret`), lalu kirim. Unggah ulang pada pasangan kebutuhan data dan periode yang sama otomatis membentuk versi baru.
- **Admin dan Director**:
  - Kelola master data (Kategori, Frekuensi, Periode otomatis, Kebutuhan Data + Template Kolom CSV), Departemen & multi-PIC, Akun (satuan & Bulk CSV), serta Notifikasi.
  - Pada menu **Review**, periksa pratinjau/isi CSV lalu tetapkan `accept`, `reject`, atau `revision` (wajib isi catatan untuk `reject`/`revision`).
  - Pada menu **Scoring**, susun rumus Calculated Field memakai fungsi `mathjs` standar (`mean`, `sum`, `count`, `min`, `max`, `median`, `round`), isi `success_rate`, lalu pilih submission pada modal kalkulasi untuk menghitung skor.
- **Verificator**: Gunakan menu pemantauan untuk melihat seluruh data, submission, dokumen, dan hasil scoring secara *read-only*.

---

### 3.8 Analisa

| Tujuan | Hasil implementasi | Bukti |
| --- | --- | --- |
| 1. Master data dan template kolom CSV | Kategori, frekuensi, periode multi-otomatis, kebutuhan data, dan template kolom (`string`/`number`/`boolean`) tersedia. | Bagian 3.2 (FR-03); skema Zod lolos tes |
| 2. Pengumpulan bukti dengan validasi | Batas 10 MB, validasi CSV terhadap template, `proof_link`, visibilitas `is_public`/`is_secret`, versi otomatis, dan penanda Terlambat berjalan. | Tes submissions, dropzone & smoke test (40/40) |
| 3. RBAC, OAuth, dan audit | Empat peran dengan hak akses berbeda, login Google PKCE, halaman Contact Admin, dan Audit Log. | Tes RBAC dan contact-admin lolos |
| 4. Review dan scoring otomatis | Status `hold`/`accept`/`reject`/`revision` dan editor Calculated Field dengan validator `mathjs` standar selaras backend. | Tes formula `mathjs` lolos |
| 5. Verifikasi kualitas | Typecheck 0 error, 40/40 tes Vitest, 59/59 kontrak API sesuai OpenAPI, dan build 2877 modul. | Bagian 3.5 & `TestScript_Frontend_SIMUTU.xlsx` |

Secara keseluruhan kelima tujuan tercapai. Sistem menghapus pengiriman berkas manual dan rekap Excel, sementara riwayat versi dan audit log menjawab masalah pelacakan yang dilaporkan pada penelitian terdahulu [1][3].

---

## BAB 4 PENUTUP

### 4.1 Kesimpulan
Proyek ini menghasilkan **SIMUTU Prodi (SPM-Prodi)**, aplikasi web penjaminan mutu untuk Prodi S1 Sains Data FATISDA UNS. Sistem mencakup master data dan template kolom CSV, pengumpulan bukti dengan validasi otomatis dan versi, peninjauan submission, scoring Calculated Field berbasis `mathjs` standar, notifikasi, dan audit log, dengan empat peran serta autentikasi Google OAuth (PKCE). Seluruh tujuan pada Bab 1.2 tercapai dan didukung hasil uji: typecheck 0 error, 40/40 tes Vitest lulus, 59/59 pemanggilan sesuai OpenAPI, dan build produksi 2877 modul.

Insight utama dari pengembangan: memvalidasi di sisi klien (struktur CSV terhadap template serta AST rumus `mathjs` yang diselaraskan dengan backend) dan mengaudit kontrak API terhadap OpenAPI mencegah kesalahan lebih awal sebelum data masuk ke proses review maupun gagal di server.

### 4.2 Saran
1. Sistem dapat ditingkatkan dengan halaman publik khusus tanpa login untuk menelusuri daftar submission berstatus `is_public = true` apabila endpoint baca publik tanpa JWT telah disediakan oleh backend.
2. Penambahan pengingat otomatis terjadwal menjelang `end_date` periode dan ekspor laporan skor terformat borang akreditasi akan semakin mengurangi pekerjaan manual yang tersisa.
3. Pengujian dapat diperluas dengan uji beban (*load testing*) serta uji End-to-End (Playwright) menggunakan sesi login nyata untuk keempat peran.

---

## REFERENSI
1. Nadia, K. P., dan Subrata, J. (2026). *Sistem Informasi Penjaminan Mutu Internal pada Prodi D3 Manajemen Informatika Universitas Teknologi Digital PSDku Tegal*. JATI (Jurnal Mahasiswa Teknik Informatika), 10(4). `ejournal.itn.ac.id`
2. Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi. (2023). *Peraturan Menteri Pendidikan, Kebudayaan, Riset, dan Teknologi Nomor 53 Tahun 2023 tentang Penjaminan Mutu Pendidikan Tinggi*. (Dirujuk melalui [1].)
3. Ubaidillah, P., Tjandrarini, A. B., dan Amelia, T. (2016). *Rancang Bangun Aplikasi Pengelolaan Dokumen Sistem Penjaminan Mutu Internal Berbasis Web di Institut Bisnis dan Informatika Stikom Surabaya*. JSIKA, 5(2). `jurnal.dinamika.ac.id`
4. Ripanti, E. F., dan Oramahi, H. A. *Rancangan Sistem Informasi Pengelolaan Audit Mutu Internal (AMI) Perguruan Tinggi*. Jurusan Informatika, Universitas Tanjungpura. `core.ac.uk`
5. Republik Indonesia. (2012). *Undang-Undang Nomor 12 Tahun 2012 tentang Pendidikan Tinggi*. (Dirujuk melalui [4].)
