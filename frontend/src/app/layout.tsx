import type { Metadata } from 'next'
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google'
import type { ReactNode } from 'react'
import './globals.css'
import { AppProviders } from './providers'

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
})

export const metadata: Metadata = {
  title:
    'SPM-Prodi — Sistem Penjaminan Mutu Program Studi | Universitas Sebelas Maret',
  description:
    'Portal Sistem Penjaminan Mutu Program Studi (SPM-Prodi) Universitas Sebelas Maret: kelola bukti mutu, verifikasi dokumen, kebutuhan data, periode pelaporan, departemen, dan akun.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  )
}
