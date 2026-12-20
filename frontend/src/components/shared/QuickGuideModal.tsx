'use client'

import { ActionModal } from '@/components/shared/ActionModal'
import { Button } from '@/components/ui/button'

export interface QuickGuideModalProps {
  isOpen: boolean
  onClose: () => void
}

export function QuickGuideModal({ isOpen, onClose }: QuickGuideModalProps) {
  return (
    <ActionModal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title="Panduan Cepat SIMUTU"
      description="Alur kerja ringkas sistem penjaminan mutu program studi untuk setiap peran."
    >
      <div className="space-y-4 text-[12.5px] leading-relaxed text-ink-secondary">
        <div className="rounded-[8px] border border-[#DCE7EF] bg-[#F8FBFD] p-3.5">
          <div className="font-bold text-brand-deep">
            1. Dosen / PIC Departemen (Pengumpulan Data)
          </div>
          <ol className="mt-1.5 list-decimal space-y-1 pl-5">
            <li>
              Buka menu <strong>Unggah Dokumen</strong>.
            </li>
            <li>
              Pilih <strong>Program Studi</strong>, <strong>Kebutuhan Data</strong>, dan{' '}
              <strong>Periode Pelaporan</strong>.
            </li>
            <li>
              Klik <strong>Unduh Template CSV</strong> bila tersedia, isi data, lalu unggah file (pemisah titik koma Excel otomatis dirapikan sistem).
            </li>
            <li>
              Pantau status verifikasi di menu <strong>Pengumpulan Data</strong>.
            </li>
          </ol>
        </div>

        <div className="rounded-[8px] border border-[#DCE7EF] bg-[#F8FBFD] p-3.5">
          <div className="font-bold text-brand-deep">
            2. Admin / Direktur (Verifikasi &amp; Penilaian AMI)
          </div>
          <ol className="mt-1.5 list-decimal space-y-1 pl-5">
            <li>
              Periksa dokumen masuk di menu <strong>Antrian Review</strong> dan berikan keputusan (<em>Diterima / Perlu Revisi / Ditolak</em>).
            </li>
            <li>
              Pantau prodi yang belum mengumpulkan di menu <strong>Kepatuhan Prodi</strong>.
            </li>
            <li>
              Lihat hasil perhitungan otomatis, input skor manual, atau unduh laporan rekap AMI di menu <strong>Penilaian Mutu (AMI)</strong>.
            </li>
            <li>
              Gunakan tombol <strong>Impor Bulk</strong> pada Master Data dan Metode Skoring untuk memasukkan banyak data sekaligus dari CSV.
            </li>
          </ol>
        </div>

        <div className="rounded-[8px] border border-[#E8EEF3] bg-surface p-3 text-[11.5px] text-ink-muted">
          <strong>Tips:</strong> Seluruh dropdown di aplikasi ini mendukung pencarian (ketik langsung nama prodi/periode/kebutuhan), dan tombol <strong>Muat Ulang</strong> hanya menyegarkan bagian data terkait tanpa memuat ulang seluruh halaman.
        </div>

        <div className="flex justify-end border-t border-border-default pt-3">
          <Button type="button" variant="action" onClick={onClose}>
            Mengerti
          </Button>
        </div>
      </div>
    </ActionModal>
  )
}
