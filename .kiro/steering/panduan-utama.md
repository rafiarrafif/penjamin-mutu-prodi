# Steering: Aturan Kerja Frontend SIMUTU

1. **Folder `backend/` tidak boleh diubah, dibuat, atau dihapus isinya dalam bentuk apapun.** Kebutuhan perbaikan backend dicatat di `frontend/docs/permintaan-ke-backend.md`.
2. **Kontrak API resmi adalah OpenAPI backend terdeploy:** `https://server0.simutu.my.id/openapi` (JSON di `/openapi/json`), snapshot di `frontend/docs/openapi-backend.json`. Endpoint harus diverifikasi ada di sana sebelum dipakai.
3. **Panduan utama penyusunan kode dan design ada di `frontend/docs/PANDUAN-UTAMA.md`** — struktur folder, pola akses API (BFF + envelope + zod), RBAC, design token, komponen wajib, dan checklist fitur baru. Baca dan patuhi dokumen tersebut setiap kali menyusun/mengubah kode frontend.
