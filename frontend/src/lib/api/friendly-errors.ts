/**
 * Menerjemahkan pesan error teknis backend ke bahasa Indonesia yang mudah
 * dipahami oleh pengguna non-teknis beserta saran langkah perbaikan.
 */
export function formatFriendlyError(raw?: string | null): string {
  if (!raw) return 'Terjadi kendala saat memproses data. Silakan coba lagi.'
  const text = raw.trim()
  const lower = text.toLowerCase()

  if (
    lower.includes('header mismatch') ||
    lower.includes('cells, found 1') ||
    lower.includes('names or count differ')
  ) {
    return 'Format kolom file CSV tidak sesuai dengan template (mis. pemisah masih titik koma atau nama kolom berbeda). Silakan unduh template terbaru lalu unggah ulang file CSV.'
  }
  if (lower.includes('reserved or built-in word')) {
    return 'Terdapat nama kolom yang menggunakan kata tercadang sistem (mis. "Unit" atau "mod"). Ubah nama kolom tersebut (mis. menjadi "col_Unit") lalu simpan kembali.'
  }
  if (lower.includes('requirement has no template columns')) {
    return 'Kebutuhan data ini belum memiliki template kolom CSV. Minta Admin melengkapi template kolom terlebih dahulu, atau gunakan Penilaian Manual.'
  }
  if (lower.includes('stored file not found') || lower.includes('entry not found')) {
    return 'Berkas pada pengajuan ini tidak ditemukan di server. Silakan unggah ulang berkas.'
  }
  if (lower.includes('timed out') || lower.includes('timeout')) {
    return 'Proses perhitungan terlalu lama dan dihentikan otomatis. Coba ulangi beberapa saat lagi.'
  }
  if (lower.includes('aborted')) {
    return 'Perhitungan dibatalkan oleh pengguna.'
  }
  if (lower.includes('scoring method no longer exists')) {
    return 'Metode penilaian terkait sudah dihapus.'
  }
  return text
}

export function formatFriendlyScoringStatus(status?: string | null): string {
  const s = (status || '').toLowerCase()
  if (s === 'finished' || s === 'complete' || s === 'final') return 'Selesai'
  if (s === 'draft') return 'Draf'
  if (s === 'loading') return 'Sedang Dihitung'
  if (s === 'failed') return 'Gagal Dihitung'
  return status || '—'
}
