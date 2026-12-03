import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'

const ContactAdminPayloadSchema = z.object({
  senderName: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter.')
    .max(255, 'Nama lengkap maksimal 255 karakter.'),
  senderEmail: z
    .string()
    .trim()
    .email('Format email Google tidak valid.')
    .max(255, 'Email maksimal 255 karakter.'),
  requestedRole: z.enum(['lecturer', 'verificator', 'admin']),
  reason: z.string().trim().max(80).optional().default('manual'),
  status: z.string().trim().max(20).optional().default(''),
  errorTitle: z.string().trim().max(255).optional().default(''),
  errorDescription: z.string().trim().max(500).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
})

export interface StoredAdminRequest {
  ticketId: string
  submittedAt: string
  senderName: string
  senderEmail: string
  requestedRole: 'lecturer' | 'verificator' | 'admin'
  reason: string
  status: string
  errorTitle: string
  errorDescription: string
  notes: string
}

const DEFAULT_ADMIN_EMAIL =
  process.env.NEXT_PUBLIC_ADMIN_EMAIL?.trim() || 'spm-prodi@staff.uns.ac.id'

function generateTicketId(now: Date): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `SPM-${y}${m}${d}-${rand}`
}

async function persistAdminRequest(entry: StoredAdminRequest): Promise<void> {
  try {
    const dataDir = path.join(process.cwd(), '.data')
    const filePath = path.join(dataDir, 'admin-requests.json')
    await mkdir(dataDir, { recursive: true })

    let existing: StoredAdminRequest[] = []
    try {
      const raw = await readFile(filePath, 'utf-8')
      const parsed = JSON.parse(raw) as unknown
      if (Array.isArray(parsed)) {
        existing = parsed as StoredAdminRequest[]
      }
    } catch {
      existing = []
    }

    const updated = [entry, ...existing].slice(0, 200)
    await writeFile(filePath, JSON.stringify(updated, null, 2), 'utf-8')
  } catch {
    // Non-fatal fallback on read-only environments
  }
}

export async function POST(request: NextRequest) {
  let rawBody: unknown
  try {
    rawBody = await request.json()
  } catch {
    return NextResponse.json(
      {
        success: false,
        status: 400,
        message: {
          title: 'Permintaan tidak valid',
          description: 'Body request harus berupa JSON yang valid.',
        },
        errors: [],
      },
      { status: 400 },
    )
  }

  const parsed = ContactAdminPayloadSchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        status: 422,
        message: {
          title: 'Validasi formulir gagal',
          description:
            parsed.error.issues[0]?.message ||
            'Periksa kembali isian formulir Anda.',
        },
        errors: parsed.error.issues.map((issue) => ({
          field: String(issue.path[0] ?? 'form'),
          message: issue.message,
        })),
      },
      { status: 422 },
    )
  }

  const now = new Date()
  const ticketId = generateTicketId(now)
  const submittedAt = now.toISOString()

  const record: StoredAdminRequest = {
    ticketId,
    submittedAt,
    senderName: parsed.data.senderName,
    senderEmail: parsed.data.senderEmail,
    requestedRole: parsed.data.requestedRole,
    reason: parsed.data.reason,
    status: parsed.data.status,
    errorTitle: parsed.data.errorTitle,
    errorDescription: parsed.data.errorDescription,
    notes: parsed.data.notes,
  }

  await persistAdminRequest(record)

  const webhookUrl = process.env.ADMIN_REQUEST_WEBHOOK_URL?.trim()
  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
        signal: AbortSignal.timeout(5000),
      })
    } catch {
      // Do not fail user feedback if optional webhook is unreachable
    }
  }

  return NextResponse.json(
    {
      success: true,
      status: 201,
      ticketId,
      submittedAt,
      adminEmail: DEFAULT_ADMIN_EMAIL,
      message: {
        title: 'Permohonan akses berhasil dikirim',
        description: `Pesan Anda telah diteruskan kepada Admin dengan nomor tiket ${ticketId}.`,
      },
    },
    { status: 201 },
  )
}
