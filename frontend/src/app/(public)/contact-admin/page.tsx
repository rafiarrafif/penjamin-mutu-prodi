'use client'

import { Suspense } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Building2,
  Copy,
  FileText,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Printer,
} from 'lucide-react'
import { PublicFooter, PublicNavbar } from '@/components/layout/PublicShell'
import { DangerBanner, InfoBanner } from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { useToast } from '@/components/ui/toast'
import { useSession } from '@/features/session/session-context'

const CONTACT_DETAILS = {
  program: 'Program Studi Sains Data',
  faculty: 'Fakultas Teknologi Informasi dan Sains Data',
  building: 'Gedung FMIPA B Lt 4',
  university: 'Universitas Sebelas Maret',
  address: 'Jl. Ir. Sutami 36A Surakarta, 57126',
  phone: '(0271) 669376',
  fax: '(0271) 663375',
  email: 'sd.fatisda@unit.uns.ac.id',
} as const

function ContactAdminInner() {
  const [searchParams] = useSearchParams()
  const { account, isAuthenticated, logout, isLoggingOut } = useSession()
  const { showToast } = useToast()

  const reason = searchParams.get('reason') ?? ''
  const paramName = searchParams.get('name') ?? account?.fullname ?? ''
  const paramEmail = searchParams.get('email') ?? account?.email ?? ''

  const errorTitle =
    reason === 'unverified'
      ? 'Maaf, akun Anda belum disetujui'
      : 'Maaf, akun Anda belum terdaftar'

  const errorDescription =
    reason === 'unverified'
      ? 'Akun Anda sudah terdaftar namun belum mendapatkan persetujuan verifikasi dari Admin atau Direktur.'
      : 'Akun Google Anda belum terdaftar atau belum memiliki akses untuk masuk ke sistem SIMUTU.'

  const emailSubject = encodeURIComponent(
    `[SIMUTU] Permohonan Informasi / Pendaftaran Akun${paramEmail ? ` — ${paramEmail}` : ''}`,
  )
  const emailBodyText = [
    `Yth. Pengelola ${CONTACT_DETAILS.program}`,
    `${CONTACT_DETAILS.faculty}, ${CONTACT_DETAILS.university}`,
    '',
    'Dengan hormat,',
    'Saya mengalami kendala akses saat masuk ke aplikasi SIMUTU dan bermaksud menyampaikan informasi / permohonan pendaftaran akun dengan rincian berikut:',
    '',
    `Nama Lengkap : ${paramName || '-'}`,
    `Email Google : ${paramEmail || '-'}`,
    `Keterangan   : ${errorTitle}`,
    '',
    'Mohon bantuan tindak lanjut atau informasi prosedur surat permohonan resmi. Terima kasih.',
  ].join('\n')

  const mailtoHref = `mailto:${CONTACT_DETAILS.email}?subject=${emailSubject}&body=${encodeURIComponent(emailBodyText)}`

  async function handleCopyContact() {
    const text = [
      CONTACT_DETAILS.program,
      CONTACT_DETAILS.faculty,
      CONTACT_DETAILS.building,
      CONTACT_DETAILS.university,
      CONTACT_DETAILS.address,
      `Telp. ${CONTACT_DETAILS.phone} / Fax. ${CONTACT_DETAILS.fax}`,
      `E-mail: ${CONTACT_DETAILS.email}`,
      ...(paramEmail ? ['', `Email Akun: ${paramEmail}`] : []),
    ].join('\n')

    try {
      await navigator.clipboard.writeText(text)
      showToast({
        variant: 'success',
        title: 'Informasi kontak disalin',
        description: `Alamat dan email ${CONTACT_DETAILS.email} berhasil disalin.`,
      })
    } catch {
      showToast({
        variant: 'error',
        title: 'Gagal menyalin',
        description: `Silakan catat email ${CONTACT_DETAILS.email} secara manual.`,
      })
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[900px] flex-col gap-6 px-5 py-10">
      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-brand-teal">
          Akses Ditolak · Akun Belum Terdaftar
        </span>
        <h1 className="m-0 text-[26px] font-extrabold tracking-[-0.02em] text-ink-primary">
          {errorTitle}
        </h1>
        <p className="m-0 max-w-[68ch] text-[14px] leading-[1.6] text-ink-muted">
          {errorDescription}
        </p>
      </div>

      <DangerBanner title="Akses belum tersedia">
        <div className="flex flex-col gap-1.5">
          <p className="m-0">
            Maaf, akun Anda belum terdaftar atau belum aktif. Silakan hubungi{' '}
            <strong>Admin</strong> atau <strong>Direktur</strong> Program Studi
            melalui kontak di bawah ini.
          </p>
          {(paramName || paramEmail) && (
            <p className="m-0 text-[12px]">
              Identitas login terdeteksi:{' '}
              <strong>{paramName || 'Pengguna'}</strong>{' '}
              {paramEmail ? `(${paramEmail})` : ''}
            </p>
          )}
        </div>
      </DangerBanner>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card padding="lg" className="flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            <div>
              <CardTitle>Kontak Resmi Program Studi</CardTitle>
              <CardDescription className="mt-1">
                Hubungi pengelola untuk mengirim informasi kendala maupun surat
                permohonan resmi pendaftaran/aktivasi akun.
              </CardDescription>
            </div>

            <div className="rounded-[8px] border border-border-default bg-surface-subtle px-4 py-3.5 text-[13px] leading-[1.65] text-ink-primary">
              <div className="font-bold text-ink-primary">
                {CONTACT_DETAILS.program}
              </div>
              <div className="font-medium text-ink-secondary">
                {CONTACT_DETAILS.faculty}
              </div>
              <div className="mt-2 flex items-start gap-2 text-[12.5px] text-ink-secondary">
                <Building2
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal"
                  aria-hidden="true"
                />
                <span>
                  {CONTACT_DETAILS.building}
                  <br />
                  {CONTACT_DETAILS.university}
                </span>
              </div>
              <div className="mt-1.5 flex items-start gap-2 text-[12.5px] text-ink-secondary">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal"
                  aria-hidden="true"
                />
                <span>{CONTACT_DETAILS.address}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-[12.5px] text-ink-secondary">
                <Phone
                  className="h-4 w-4 shrink-0 text-brand-teal"
                  aria-hidden="true"
                />
                <span>Telp. {CONTACT_DETAILS.phone}</span>
              </div>
              <div className="mt-1 flex items-center gap-2 text-[12.5px] text-ink-secondary">
                <Printer
                  className="h-4 w-4 shrink-0 text-brand-teal"
                  aria-hidden="true"
                />
                <span>Fax. {CONTACT_DETAILS.fax}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-[12.5px] font-semibold text-brand-deep">
                <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                <a
                  href={mailtoHref}
                  className="text-brand-deep underline hover:text-brand-teal"
                >
                  {CONTACT_DETAILS.email}
                </a>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <a href={mailtoHref}>
              <Button variant="action">
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>Kirim E-mail</span>
              </Button>
            </a>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleCopyContact()}
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              <span>Salin Kontak</span>
            </Button>
          </div>
        </Card>

        <Card padding="lg" className="flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            <div>
              <CardTitle>Panduan Pengajuan Akses</CardTitle>
              <CardDescription className="mt-1">
                Pilih jalur komunikasi sesuai kebutuhan Anda.
              </CardDescription>
            </div>

            <InfoBanner title="1. Mengirim Informasi / Konfirmasi Cepat">
              Kirimkan e-mail ke{' '}
              <strong className="font-mono text-[12px]">
                {CONTACT_DETAILS.email}
              </strong>{' '}
              atau hubungi Telp. {CONTACT_DETAILS.phone} dengan menyertakan{' '}
              <strong>Nama Lengkap</strong>, <strong>NIP</strong>, dan{' '}
              <strong>alamat e-mail Google UNS</strong> yang digunakan saat
              mencoba masuk.
            </InfoBanner>

            <div className="rounded-[8px] border border-border-default bg-surface p-3.5 text-[12.5px] leading-[1.6] text-ink-secondary">
              <div className="mb-1 flex items-center gap-1.5 font-bold text-ink-primary">
                <FileText className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                <span>2. Mengirim Surat Permohonan Resmi</span>
              </div>
              <p className="m-0">
                Untuk pengajuan resmi lintas unit atau penetapan PIC/Dosen baru,
                tujukan surat permohonan ke{' '}
                <strong>{CONTACT_DETAILS.program}</strong>,{' '}
                {CONTACT_DETAILS.faculty}, {CONTACT_DETAILS.building},{' '}
                {CONTACT_DETAILS.university}, {CONTACT_DETAILS.address} (atau
                kirimkan salinan digital berstempel ke{' '}
                <strong>{CONTACT_DETAILS.email}</strong>).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 border-t border-border-subtle pt-3">
            <Link to="/login">
              <Button variant="deep">Kembali ke Halaman Login</Button>
            </Link>
            {isAuthenticated && (
              <Button
                variant="outline"
                isLoading={isLoggingOut}
                onClick={() => void logout()}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Keluar Sesi</span>
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}

export default function ContactAdminPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <PublicNavbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-[900px] px-5 py-12 text-[13px] text-ink-muted">
              Memuat informasi kontak...
            </div>
          }
        >
          <ContactAdminInner />
        </Suspense>
      </main>
      <PublicFooter />
    </div>
  )
}
