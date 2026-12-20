# Checklist UAT, Bug Testing & Usability SIMUTU

Dokumen ini digunakan untuk pengujian manual (UAT) lintas peran terhadap backend live **`https://server1.simutu.my.id`** sebelum rilis atau demo ke stakeholder.

---

## 1. Pengujian Alur Kritis (End-to-End)

| No | Modul / Fitur | Langkah Uji | Hasil yang Diharapkan | Status |
| :--- | :--- | :--- | :--- | :---: |
| 1 | **Template Kolom Tercadang** | Buka *Kebutuhan Data → Detail → Unggah Template Kolom* dengan CSV yang memiliki kolom `Unit` atau `mod`. | Nama kolom otomatis diubah menjadi `col_Unit` / `col_mod` dengan catatan penjelas, dan tersimpan tanpa error validasi. | [ ] |
| 2 | **Unggah CSV Excel (`;`) & Auto-Convert** | Buka *Unggah Dokumen*, pilih Prodi & Kebutuhan Data, unduh template langsung di form, lalu unggah file CSV berpemisah titik koma (`;`). | Muncul banner **Auto-Convert Aktif**, file terkonversi ke `,`, tersimpan dengan Prodi terisi, dan muncul di *Pengumpulan Data*. | [ ] |
| 3 | **Skoring Otomatis & Miniworld** | Setelah unggah CSV selesai, buka *Penilaian Mutu (AMI) → Hasil Kalkulasi* dan tab *Miniworld & View Skoring*. | Hasil kalkulasi terpicu otomatis, menampilkan nama dokumen (bukan UUID), dan baris CSV tampil dalam bentuk tabel spreadsheet yang bisa difilter per Prodi/Tahun Angkatan. | [ ] |
| 4 | **Skor Manual & Target Fleksibel** | Buat metode skoring dengan target angka biasa (mis. `150` publikasi atau `3.5` skor), lalu input **Skor Manual** berupa teks bebas (mis. `Baik Sekali (85%)`). | Target tampil sesuai satuan (tidak dipaksa `%`), skor manual tersimpan dan tampil di tabel serta di Detail Submission. | [ ] |
| 5 | **Impor Bulk & Preset 18 Indikator AMI** | Buka *Penilaian Mutu → Impor Bulk Metode*, klik **Muat Preset 18 Indikator AMI** atau impor CSV di *Kategori / Kebutuhan / Periode / Prodi / Departemen*. | Pratinjau baris tampil akurat dan laporan hasil per baris menampilkan jumlah sukses/gagal dengan jelas. | [ ] |
| 6 | **Ekspor Rekap AMI (Lv1 & Lv2)** | Klik **Ekspor Rekap AMI** di halaman *Penilaian Mutu (AMI)*. | File CSV terunduh berisi skor Lv1 per Prodi dan agregat rata-rata Fakultas (Lv2). | [ ] |
| 7 | **Kepatuhan Prodi (Coverage)** | Klik salah satu kartu Prodi di *Kepatuhan Prodi*. | Kartu lain tetap menampilkan rasio aslinya (tidak berubah `0/0`), kode prodi tampil tanpa `undefined`, dan tabel matriks fokus hanya pada prodi terpilih. | [ ] |
| 8 | **Kelola Pengguna (Edit, Soft Delete, Recovery)** | Klik **Edit** pada user lalu tekan **Simpan Perubahan** tanpa mengubah apa pun; kemudian coba ubah 1 field; uji Soft Delete lalu Recovery. | Simpan tanpa perubahan menutup modal tanpa error; ubah field tersimpan; Recovery memanggil `/accounts/restore?id=<uuid>` dengan sukses. | [ ] |

---

## 2. Pengujian Hak Akses (RBAC Negative Testing)

| Peran | Akses yang Diizinkan | Akses yang Harus Ditolak / Disembunyikan | Status |
| :--- | :--- | :--- | :---: |
| **Direktur** | Semua menu, Verifikasi User, Edit/Restore akun, Finalisasi/Override skor. | Tidak bisa menghapus akun dirinya sendiri. | [ ] |
| **Admin** | Kelola Master Data, Departemen, Prodi, Review, Skoring, Buat/Edit akun non-Direktur. | Tidak bisa mengedit/menghapus akun Direktur; tidak bisa menyetujui provisi jika khusus Direktur. | [ ] |
| **Verifikator** | Baca data, input Skor Manual (`DRAFT`), tambah Komentar skor. | Tidak bisa ubah Master Data, tidak bisa finalisasi skor `FINAL`, tidak bisa akses menu *Kelola Pengguna*. | [ ] |
| **Dosen / PIC** | Unggah dokumen sesuai penugasan PIC, lihat detail submission & hasil skornya. | Tidak bisa melihat dokumen rahasia (`is_secret`) milik PIC/Prodi lain, tidak bisa akses *Antrian Review* maupun *Kelola Pengguna*. | [ ] |

---

## 3. Pengujian Usability & Mobile (`375px`)

- [ ] **Dropdown Searchable:** Ketik nama prodi/periode/kebutuhan di dropdown filter pada layar HP (`375px`) → panel tidak terpotong di sisi kanan layar.
- [ ] **Navigasi Drawer & Panduan Cepat:** Menu hamburger terbuka mulus, tombol **Panduan Cepat (?)** menampilkan alur kerja yang mudah dipahami staf non-IT.
- [ ] **Refresh per Bagian:** Klik **Muat Ulang** di tab *Hasil Kalkulasi* / *Coverage* / *Daftar Submissions* / *Departemen* → data diperbarui tanpa menghilangkan tab/filter aktif.
- [ ] **Penambahan Dosen ke Prodi:** Di *Program Studi*, banner target *"Menambahkan dosen/akun ke: [KODE] Nama Prodi"* dan tombol *"Tambahkan ke [KODE]"* jelas terlihat sebelum menekan simpan.
