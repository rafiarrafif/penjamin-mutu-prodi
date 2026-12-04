import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-[#F5F9FC] to-[#EDF4F8] text-ink-primary">
      <header className="w-full px-4 pt-4 sm:px-8">
        <nav
          aria-label="Navigasi Halaman Tidak Ditemukan"
          className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 rounded-full bg-brand-deep px-6 py-3.5 text-white shadow-[0_6px_20px_rgba(6,78,115,0.16)] sm:px-9"
        >
          <Link to="/" className="no-underline">
            <div className="text-[18.5px] font-bold tracking-[-0.015em] text-white">
              SPM-Prodi
            </div>
            <div className="mt-0.5 text-[11px] font-normal text-white/80">
              Universitas Sebelas Maret
            </div>
          </Link>
          <Link
            to="/"
            className="text-[13px] font-semibold text-white/90 no-underline hover:text-white"
          >
            Beranda
          </Link>
        </nav>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-[480px] rounded-[10px] border border-border-default bg-surface p-8 text-center shadow-[0_12px_32px_rgba(16,42,67,0.06)]">
          <span className="inline-block rounded-full bg-[#E2EEF5] px-3.5 py-1 text-[11px] font-bold text-brand-teal">
            404 &middot; Halaman Tidak Ditemukan
          </span>
          <h1 className="mt-4 text-[22px] font-bold tracking-[-0.015em] text-ink-primary">
            Halaman tidak tersedia
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-subtle">
            Tautan yang Anda tuju tidak ditemukan atau telah dipindahkan.
            Kembali ke beranda atau dashboard ruang kerja SPM-Prodi.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/"
              className="inline-flex h-[38px] items-center justify-center rounded-[6px] border border-[#CFD9E0] bg-surface px-4 text-[12.5px] font-semibold text-ink-secondary no-underline hover:bg-[#F3F7FA]"
            >
              Ke Beranda
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex h-[38px] items-center justify-center rounded-[6px] bg-brand-deep px-5 text-[12.5px] font-semibold text-white no-underline hover:bg-brand-deep-hover"
            >
              Buka Dashboard
            </Link>
          </div>
        </div>
      </main>

      <footer className="border-t border-[#E5EDF2] bg-surface px-4 py-4 text-[11.5px] text-ink-subtle sm:px-10">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-2">
          <span>Universitas Sebelas Maret &middot; SPM-Prodi</span>
          <span>Akses terbatas untuk pengguna terdaftar</span>
        </div>
      </footer>
    </div>
  )
}
