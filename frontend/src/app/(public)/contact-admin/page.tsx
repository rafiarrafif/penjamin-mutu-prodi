'use client'

import { Suspense, useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Copy, ExternalLink, LogOut, Mail, Send } from 'lucide-react'
import { PublicFooter, PublicNavbar } from '@/components/layout/PublicShell'
import {
  DangerBanner,
  InfoBanner,
  SuccessBanner,
} from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { FormField, SelectField, TextareaField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import { useSession } from '@/features/session/session-context'

const ADMIN_EMAIL =
  process.env.NEXT_PUBLIC_ADMIN_EMAIL?.trim() || 'spm-prodi@staff.uns.ac.id'

interface SubmittedTicket {
  ticketId: string
  submittedAt: string
  adminEmail: string
}

function ContactAdminInner() {
  const searchParams = useSearchParams()
  const { account, isAuthenticated, logout, isLoggingOut } = useSession()
  const { showToast } = useToast()

  const reason = searchParams.get('reason') ?? ''
  const status = searchParams.get('status') ?? ''
  const paramName = searchParams.get('name') ?? ''
  const paramEmail = searchParams.get('email') ?? ''

  const defaultTitle =
    reason === 'unverified'
      ? 'Akun Belum Disetujui Admin / Direktur'
      : reason === 'request_access'
        ? 'Permohonan Pendaftaran & Persetujuan Akun'
        : 'Login Gagal — Akun Belum Terdaftar atau Belum Disetujui'

  const defaultDescription =
    reason === 'unverified'
      ? 'Akun Google Anda sudah terdaftar namun belum mendapatkan persetujuan verifikasi. Kirim permohonan persetujuan kepada Admin melalui formulir di bawah ini.'
      : reason === 'request_access'
        ? 'Silakan isi formulir di bawah ini agar Admin dan Direktur dapat mendaftarkan serta menyetujui akun Google Anda.'
        : 'Akun Google Anda belum terdaftar di SPM-Prodi, belum disetujui Direktur, atau sesi otorisasi ditolak.'

  const errorTitle = searchParams.get('title') || defaultTitle
  const errorDescription = searchParams.get('description') || defaultDescription

  const [senderName, setSenderName] = useState(
    paramName || account?.fullname || '',
  )
  const [senderEmail, setSenderEmail] = useState(
    paramEmail || account?.email || '',
  )
  const [requestedRole, setRequestedRole] = useState<
    'lecturer' | 'verificator' | 'admin'
  >('lecturer')
  const [notes, setNotes] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [submittedTicket, setSubmittedTicket] = useState<SubmittedTicket | null>(
    null,
  )

  useEffect(() => {
    if (!senderName && (paramName || account?.fullname)) {
      setSenderName(paramName || account?.fullname || '')
    }
    if (!senderEmail && (paramEmail || account?.email)) {
      setSenderEmail(paramEmail || account?.email || '')
    }
  }, [account, paramEmail, paramName, senderEmail, senderName])

  function buildMessageBody(ticketId?: string): string {
    return [
      'Halo Admin SPM-Prodi (Universitas Sebelas Maret),',
      '',
      'Saya mengajukan permohonan pendaftaran / persetujuan verifikasi akun agar dapat masuk ke ruang kerja SPM-Prodi.',
      '',
      ...(ticketId ? [`Nomor Referensi Tiket: ${ticketId}`] : []),
      `Nama Lengkap: ${senderName.trim() || '-'}`,
      `Email Google: ${senderEmail.trim() || '-'}`,
      `Peran yang Diajukan: ${requestedRole}`,
      `Status / Alasan: ${status ? `HTTP ${status}` : reason || 'Permohonan akses'}`,
      `Keterangan Kendala: ${errorTitle} — ${errorDescription}`,
      `Catatan Tambahan: ${notes.trim() || '-'}`,
    ].join('\n')
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(
        buildMessageBody(submittedTicket?.ticketId),
      )
      showToast({
        variant: 'success',
        title: 'Format pesan disalin',
        description:
          'Silakan tempelkan pesan ke kanal komunikasi Admin Program Studi.',
      })
    } catch {
      showToast({
        variant: 'error',
        title: 'Gagal menyalin',
        description: 'Salin detail permohonan Anda secara manual.',
      })
    }
  }

  async function handleWebSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    setIsSending(true)

    try {
      const res = await fetch('/api/contact-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName,
          senderEmail,
          requestedRole,
          reason: reason || 'manual',
          status,
          errorTitle,
          errorDescription,
          notes,
        }),
      })
      const json = (await res.json()) as {
        success?: boolean
        ticketId?: string
        submittedAt?: string
        adminEmail?: string
        message?: { title?: string; description?: string }
      }

      if (!res.ok || !json.success || !json.ticketId) {
        const msg =
          json.message?.description || 'Gagal mengirim permohonan ke Admin.'
        setFormError(msg)
        showToast({
          variant: 'error',
          title: json.message?.title || 'Pengiriman gagal',
          description: msg,
        })
        return
      }

      setSubmittedTicket({
        ticketId: json.ticketId,
        submittedAt: json.submittedAt || new Date().toISOString(),
        adminEmail: json.adminEmail || ADMIN_EMAIL,
      })
      showToast({
        variant: 'success',
        title: json.message?.title || 'Permohonan terkirim',
        description:
          json.message?.description ||
          `Tiket ${json.ticketId} berhasil dicatat.`,
      })
    } catch {
      const msg = 'Tidak dapat terhubung ke server web saat mengirim pesan.'
      setFormError(msg)
      showToast({
        variant: 'error',
        title: 'Kesalahan jaringan',
        description: msg,
      })
    } finally {
      setIsSending(false)
    }
  }

  const mailSubject = encodeURIComponent(
    submittedTicket
      ? `[SPM-Prodi] Permohonan Persetujuan Akun (${submittedTicket.ticketId})`
      : '[SPM-Prodi] Permohonan Pendaftaran / Persetujuan Akun',
  )
  const mailBody = encodeURIComponent(
    buildMessageBody(submittedTicket?.ticketId),
  )
  const mailtoHref = `mailto:${ADMIN_EMAIL}?subject=${mailSubject}&body=${mailBody}`
  const gmailWebHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    ADMIN_EMAIL,
  )}&su=${mailSubject}&body=${mailBody}`

  const badgeLabel =
    reason === 'unverified'
      ? 'Menunggu Persetujuan Akun'
      : reason === 'request_access'
        ? 'Permohonan Akses Baru'
        : reason === 'denied'
          ? 'Akses Google Dibatalkan'
          : status
            ? `Gagal Masuk · HTTP ${status}`
            : 'Akses Masuk Ditolak'

  return (
    <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col gap-5 px-6 py-8 lg:px-10">
      <Link
        href="/login"
        className="w-fit text-[12px] font-semibold text-brand-teal no-underline hover:underline"
      >
        &larr; Kembali ke Halaman Masuk
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center rounded-[4px] border border-danger-border bg-danger-soft px-2.5 py-0.5 text-[11px] font-bold text-danger-text">
            {badgeLabel}
          </span>
          <h1 className="mt-2 m-0 text-[24px] font-bold tracking-[-0.02em] text-ink-primary">
            Kirim Permohonan Akses ke Admin
          </h1>
          <p className="mt-1 text-[13px] text-ink-subtle">
            Sampaikan permohonan pendaftaran atau persetujuan akun Anda langsung
            melalui portal SPM-Prodi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAuthenticated && account?.isVerified === false && (
            <Button
              variant="danger-outline"
              isLoading={isLoggingOut}
              loadingText="Keluar..."
              onClick={() => {
                void logout()
              }}
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Ganti Akun Google
            </Button>
          )}
          <Link href="/login">
            <Button variant="outline">Coba Masuk Ulang</Button>
          </Link>
        </div>
      </div>

      {reason !== 'request_access' && (
        <DangerBanner title={errorTitle}>{errorDescription}</DangerBanner>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card padding="lg">
          <CardTitle>Formulir Permohonan Persetujuan / Pesan ke Admin</CardTitle>
          <CardDescription className="mt-0.5">
            Isi data identitas Google Anda. Permohonan akan dikirim langsung ke
            sistem penerima Admin untuk ditindaklanjuti.
          </CardDescription>

          {submittedTicket ? (
            <div className="mt-4 flex flex-col gap-4">
              <SuccessBanner title="Permohonan Berhasil Dikirim ke Admin">
                <p className="m-0">
                  Permintaan Anda atas nama{' '}
                  <strong>{senderName}</strong> ({senderEmail}) telah tercatat
                  dan menunggu peninjauan Admin / Direktur.
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11.5px]">
                  <span>
                    Nomor Tiket:{' '}
                    <code className="rounded bg-white px-2 py-0.5 font-mono font-bold text-ink-primary">
                      {submittedTicket.ticketId}
                    </code>
                  </span>
                  <span>
                    Waktu: {submittedTicket.submittedAt.slice(0, 19).replace('T', ' ')}
                  </span>
                </div>
              </SuccessBanner>

              <div className="rounded-[6px] border border-[#E2E9EE] bg-surface-readonly p-3.5 text-[12px] leading-relaxed text-[#5A6872]">
                Ingin sekaligus mengirim email langsung ke inbox Admin? Gunakan
                tautan cepat di bawah ini:
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={gmailWebHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="deep">
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    Buka di Gmail Web
                  </Button>
                </a>
                <a href={mailtoHref}>
                  <Button variant="outline">
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    Aplikasi Email Default
                  </Button>
                </a>
                <Button
                  variant="outline"
                  onClick={() => {
                    void handleCopy()
                  }}
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Salin Format Pesan
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setSubmittedTicket(null)}
                >
                  Kirim Permohonan Baru
                </Button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleWebSubmit}
              className="mt-4 flex flex-col gap-4"
            >
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <FormField
                  label="Nama Lengkap"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  maxLength={255}
                  placeholder="Contoh: Rina Wulandari"
                />
                <FormField
                  label="Email Google yang Digunakan"
                  type="email"
                  required
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  maxLength={255}
                  placeholder="nama@staff.uns.ac.id"
                />
              </div>

              <SelectField
                label="Peran yang Diajukan"
                required
                value={requestedRole}
                onChange={(e) =>
                  setRequestedRole(
                    e.target.value as 'lecturer' | 'verificator' | 'admin',
                  )
                }
                options={[
                  { value: 'lecturer', label: 'Dosen PIC (lecturer)' },
                  { value: 'verificator', label: 'Verifikator (verificator)' },
                  { value: 'admin', label: 'Admin Prodi (admin)' },
                ]}
              />

              <TextareaField
                label="Pesan / Keterangan untuk Admin"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={1000}
                placeholder="Jelaskan unit/program studi Anda atau sampaikan permohonan persetujuan akun..."
              />

              {formError && (
                <DangerBanner title="Gagal Mengirim">{formError}</DangerBanner>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Button
                  type="submit"
                  variant="deep"
                  isLoading={isSending}
                  loadingText="Mengirim..."
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Kirim Permohonan ke Admin
                </Button>
                <a
                  href={gmailWebHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="outline">
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    Kirim via Gmail Web
                  </Button>
                </a>
                <Button
                  variant="outline"
                  onClick={() => {
                    void handleCopy()
                  }}
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Salin Pesan
                </Button>
              </div>
            </form>
          )}
        </Card>

        <aside className="flex flex-col gap-5">
          <Card padding="lg">
            <CardTitle>Kontak Pengelola Sistem</CardTitle>
            <CardDescription className="mt-0.5">
              Hubungi administrator berikut apabila membutuhkan tindak lanjut
              cepat:
            </CardDescription>

            <dl className="mt-4 flex flex-col gap-2.5 text-[12px]">
              <div className="border-b border-[#E9EFF4] pb-2">
                <dt className="text-ink-subtle">Email Admin Prodi</dt>
                <dd className="mt-0.5 font-mono font-bold text-brand-deep">
                  {ADMIN_EMAIL}
                </dd>
              </div>
              <div className="border-b border-[#E9EFF4] pb-2">
                <dt className="text-ink-subtle">Unit Pengelola</dt>
                <dd className="mt-0.5 font-semibold text-ink-primary">
                  Tim Penjaminan Mutu Program Studi
                </dd>
              </div>
              <div>
                <dt className="text-ink-subtle">Jam Layanan</dt>
                <dd className="mt-0.5 text-ink-secondary">
                  Senin – Jumat, 08.00 – 16.00 WIB
                </dd>
              </div>
            </dl>
          </Card>

          <InfoBanner title="Penyebab Umum Akun Belum Bisa Masuk">
            <ul className="m-0 list-disc space-y-1 pl-4">
              <li>Email Google belum didaftarkan oleh Admin di menu Akun.</li>
              <li>Akun sudah dibuat namun belum disetujui Direktur.</li>
              <li>Sesi login Google dibatalkan atau kedaluwarsa.</li>
            </ul>
          </InfoBanner>
        </aside>
      </div>
    </main>
  )
}

export default function ContactAdminPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-[#F5F9FC] to-[#EDF4F8] text-ink-primary">
      <PublicNavbar activeNav="contact" />

      <Suspense
        fallback={
          <main className="mx-auto w-full max-w-[1040px] flex-1 p-8 text-[13px] text-ink-muted">
            Memuat halaman permohonan akses...
          </main>
        }
      >
        <ContactAdminInner />
      </Suspense>

      <PublicFooter rightText="Pusat Permohonan Akses & Bantuan SPM-Prodi" />
    </div>
  )
}
