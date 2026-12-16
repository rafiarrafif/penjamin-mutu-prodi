import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const STORE_FILE = path.resolve(
  process.cwd(),
  '.data',
  'multiprodi-store.json',
)

export const MULTIPRODI_ROUTES = new Set([
  'accounts/getalllist',
  'accounts/restore',
  'programs',
  'program-studies',
  'programs/members',
  'programs/requirements',
  'coverage',
  'submissions/history',
  'submissions/changelog',
  'scoring/results',
  'scoring/manual',
  'scoring/comments',
  'scoring/history',
])

export interface MultiprodiStore {
  programs: Array<{
    id: string
    code: string
    name: string
    level: string
    kind: string
    is_active: boolean
    created_at: string
    updated_at: string
  }>
  members: Array<{
    account_id: string
    program_id: string
    fullname?: string
    email?: string
    role?: string
    created_at: string
  }>
  program_requirements: Array<{
    program_id: string
    requirement_id: string
    is_active: boolean
  }>
  submission_history: Array<{
    id: string
    submission_id: string
    program_id?: string | null
    version?: number
    is_late?: boolean
    from_status?: string | null
    to_status: string
    actor_id: string
    actor_name?: string | null
    note?: string | null
    is_backfill: boolean
    created_at: string
  }>
  scoring_results: Array<{
    id: string
    data_submission_id?: string | null
    scoring_method_id: string
    program_id: string
    period_id?: string | null
    source: 'AUTO' | 'MANUAL' | 'OVERRIDE'
    auto_score?: number | null
    manual_score?: number | null
    final_score: number
    manual_reason?: string | null
    scored_by_id?: string | null
    scored_at?: string | null
    status: 'DRAFT' | 'FINAL'
    is_provisional: boolean
    created_at: string
    updated_at: string
  }>
  scoring_comments: Array<{
    id: string
    result_id: string
    parent_id?: string | null
    author_id: string
    author_name?: string
    kind: 'CATATAN' | 'PERTANYAAN' | 'KEPUTUSAN'
    body: string
    created_at: string
    edited_at?: string | null
    deleted_at?: string | null
  }>
  scoring_history: Array<{
    id: string
    result_id: string
    event: string
    old_score?: number | null
    new_score?: number | null
    actor_id: string
    actor_name?: string | null
    reason?: string | null
    created_at: string
  }>
}

function defaultStore(): MultiprodiStore {
  const now = new Date().toISOString()
  return {
    programs: [
      {
        id: '11111111-1111-4111-8111-111111111101',
        code: 'SD-S1',
        name: 'S1 Sains Data',
        level: 'S1',
        kind: 'PRODI',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: '11111111-1111-4111-8111-111111111102',
        code: 'TI-S1',
        name: 'S1 Teknik Robotika & Kecerdasan Buatan',
        level: 'S1',
        kind: 'PRODI',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: '11111111-1111-4111-8111-111111111103',
        code: 'TE-S1',
        name: 'S1 Teknik Elektro',
        level: 'S1',
        kind: 'PRODI',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      {
        id: '11111111-1111-4111-8111-111111111199',
        code: 'FAK-FTMM',
        name: 'Fakultas Teknologi Maju dan Multidisiplin',
        level: 'FAKULTAS',
        kind: 'FAKULTAS',
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ],
    members: [],
    program_requirements: [],
    submission_history: [],
    scoring_results: [],
    scoring_comments: [],
    scoring_history: [],
  }
}

async function readStore(): Promise<MultiprodiStore> {
  try {
    const raw = await readFile(STORE_FILE, 'utf-8')
    const parsed = JSON.parse(raw) as Partial<MultiprodiStore>
    return { ...defaultStore(), ...parsed }
  } catch {
    const initial = defaultStore()
    await writeStore(initial)
    return initial
  }
}

async function writeStore(store: MultiprodiStore): Promise<void> {
  await mkdir(path.dirname(STORE_FILE), { recursive: true })
  await writeFile(STORE_FILE, JSON.stringify(store, null, 2), 'utf-8')
}

function envelope(data: unknown[], title = 'Berhasil', status = 200) {
  return new Response(
    JSON.stringify({
      success: status < 400,
      status,
      message: { title, description: title },
      data,
    }),
    {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    },
  )
}

export async function handleMultiprodiFallback(
  joinedPath: string,
  bodyText: string,
): Promise<Response | null> {
  if (!MULTIPRODI_ROUTES.has(joinedPath)) return null

  let payload: Record<string, unknown> = {}
  try {
    if (bodyText) payload = JSON.parse(bodyText) as Record<string, unknown>
  } catch {
    payload = {}
  }

  const op = String(payload.operationType || 'READ').toUpperCase()
  const store = await readStore()
  const now = new Date().toISOString()

  if (joinedPath === 'accounts/getalllist') {
    return envelope([], 'Daftar akun fallback')
  }

  if (joinedPath === 'accounts/restore') {
    const email = String(payload.email || '').trim()
    return envelope(
      email ? [{ email, restored: true }] : [],
      'Akun diaktifkan kembali',
    )
  }

  if (joinedPath === 'programs' || joinedPath === 'program-studies') {
    if (op === 'READ') {
      const id = typeof payload.id === 'string' ? payload.id : null
      const list = id
        ? store.programs.filter((p) => p.id === id)
        : store.programs
      return envelope(
        list.map((p) => ({
          ...p,
          sortname: p.code,
          slug: p.code.toLowerCase(),
        })),
      )
    }
    if (op === 'CREATE') {
      const code = String(payload.sortname || payload.code || '').trim()
      const name = String(payload.name || '').trim()
      if (!code || !name) {
        return envelope([], 'Kode/singkatan dan nama prodi wajib diisi', 400)
      }
      if (store.programs.some((p) => p.code.toLowerCase() === code.toLowerCase())) {
        return envelope([], `Kode prodi ${code} sudah terdaftar`, 409)
      }
      const item = {
        id: crypto.randomUUID(),
        code,
        sortname: code,
        slug: String(payload.slug || code).toLowerCase(),
        name,
        level: String(payload.level || 'S1'),
        kind: String(payload.kind || 'PRODI'),
        is_active: payload.is_active !== false,
        created_at: now,
        updated_at: now,
      }
      store.programs.push(item)
      await writeStore(store)
      return envelope([item], 'Program studi ditambahkan', 201)
    }
    if (op === 'UPDATE') {
      const id = String(payload.id || '')
      const idx = store.programs.findIndex((p) => p.id === id)
      if (idx === -1) return envelope([], 'Program studi tidak ditemukan', 404)
      store.programs[idx] = {
        ...store.programs[idx],
        ...(payload.code !== undefined ? { code: String(payload.code) } : {}),
        ...(payload.name !== undefined ? { name: String(payload.name) } : {}),
        ...(payload.level !== undefined ? { level: String(payload.level) } : {}),
        ...(payload.kind !== undefined ? { kind: String(payload.kind) } : {}),
        ...(payload.is_active !== undefined
          ? { is_active: Boolean(payload.is_active) }
          : {}),
        updated_at: now,
      }
      await writeStore(store)
      return envelope([store.programs[idx]], 'Program studi diperbarui')
    }
    if (op === 'DELETE') {
      const id = String(payload.id || '')
      store.programs = store.programs.filter((p) => p.id !== id)
      await writeStore(store)
      return envelope([], 'Program studi dihapus')
    }
  }

  if (joinedPath === 'programs/members') {
    if (op === 'READ') {
      const pid = typeof payload.program_id === 'string' ? payload.program_id : null
      const aid = typeof payload.account_id === 'string' ? payload.account_id : null
      const items = store.members.filter(
        (m) => (!pid || m.program_id === pid) && (!aid || m.account_id === aid),
      )
      return envelope(items)
    }
    if (op === 'CREATE') {
      const batch = Array.isArray(payload.members)
        ? (payload.members as Array<Record<string, unknown>>)
        : [payload]
      const added: MultiprodiStore['members'] = []
      for (const row of batch) {
        const accountId = String(row.account_id || row.email || '').trim()
        let programId = String(row.program_id || '').trim()
        if (!programId && row.program_code) {
          programId =
            store.programs.find(
              (p) =>
                p.code.toLowerCase() === String(row.program_code).toLowerCase(),
            )?.id ?? ''
        }
        if (!accountId || !programId) continue
        if (
          !store.members.some(
            (m) => m.account_id === accountId && m.program_id === programId,
          )
        ) {
          const entry = {
            account_id: accountId,
            program_id: programId,
            fullname: typeof row.fullname === 'string' ? row.fullname : undefined,
            email: typeof row.email === 'string' ? row.email : undefined,
            role: typeof row.role === 'string' ? row.role : undefined,
            created_at: now,
          }
          store.members.push(entry)
          added.push(entry)
        }
      }
      await writeStore(store)
      return envelope(added, 'Keanggotaan prodi disimpan', 201)
    }
    if (op === 'DELETE') {
      const pid = String(payload.program_id || '')
      const aid = String(payload.account_id || '')
      store.members = store.members.filter(
        (m) => !(m.program_id === pid && m.account_id === aid),
      )
      await writeStore(store)
      return envelope([], 'Anggota prodi dihapus')
    }
  }

  if (joinedPath === 'programs/requirements') {
    if (op === 'READ') {
      const pid = typeof payload.program_id === 'string' ? payload.program_id : null
      const items = pid
        ? store.program_requirements.filter((r) => r.program_id === pid)
        : store.program_requirements
      return envelope(items)
    }
    if (op === 'UPDATE') {
      const pid = String(payload.program_id || '')
      const rid = String(payload.requirement_id || '')
      const isActive = payload.is_active !== false
      const idx = store.program_requirements.findIndex(
        (r) => r.program_id === pid && r.requirement_id === rid,
      )
      const item = { program_id: pid, requirement_id: rid, is_active: isActive }
      if (idx === -1) store.program_requirements.push(item)
      else store.program_requirements[idx] = item
      await writeStore(store)
      return envelope([item], 'Kewajiban prodi diperbarui')
    }
  }

  if (joinedPath === 'coverage') {
    return envelope([], 'Coverage fallback')
  }

  if (joinedPath === 'submissions/history' || joinedPath === 'submissions/changelog') {
    const sid = typeof payload.submission_id === 'string' ? payload.submission_id : null
    const pid = typeof payload.program_id === 'string' ? payload.program_id : null
    const items = store.submission_history.filter(
      (h) => (!sid || h.submission_id === sid) && (!pid || h.program_id === pid),
    )
    return envelope(
      items.map((h) => ({
        ...h,
        table_name: 'data_submissions',
        table_id_related: h.submission_id,
        account_id_related: h.actor_id,
        action: h.to_status?.toUpperCase() || 'UPDATE',
        description: h.note || `${h.from_status ?? '-'} -> ${h.to_status}`,
      })),
    )
  }

  if (joinedPath === 'scoring/results') {
    const pid = typeof payload.program_id === 'string' ? payload.program_id : null
    const items = pid
      ? store.scoring_results.filter((r) => r.program_id === pid)
      : store.scoring_results
    return envelope(items)
  }

  if (joinedPath === 'scoring/manual') {
    if (op === 'READ') {
      const rid = typeof payload.result_id === 'string' ? payload.result_id : null
      const items = rid
        ? store.scoring_results.filter((r) => r.id === rid)
        : store.scoring_results
      return envelope(items)
    }
    const rawScore = String(payload.manual_score ?? payload.result ?? '').trim()
    const numericScore = Number(rawScore)
    const manualScore =
      rawScore !== '' && Number.isFinite(numericScore) ? numericScore : null
    const manualReason = String(
      payload.description ?? payload.manual_reason ?? '',
    ).trim()
    if (!rawScore) {
      return envelope([], 'Hasil / skor manual wajib diisi', 400)
    }
    if (manualReason.length < 3) {
      return envelope([], 'Deskripsi / alasan scoring manual wajib diisi', 400)
    }
    const resultId =
      typeof payload.result_id === 'string' && payload.result_id
        ? payload.result_id
        : crypto.randomUUID()
    const source: 'MANUAL' | 'OVERRIDE' =
      payload.source === 'OVERRIDE' ? 'OVERRIDE' : 'MANUAL'
    const status: 'DRAFT' | 'FINAL' =
      payload.status === 'FINAL' ? 'FINAL' : 'DRAFT'

    const existingIdx = store.scoring_results.findIndex((r) => r.id === resultId)
    const oldScore =
      existingIdx >= 0 ? store.scoring_results[existingIdx].final_score : null
    const updated = {
      id: resultId,
      data_submission_id:
        existingIdx >= 0
          ? store.scoring_results[existingIdx].data_submission_id
          : (payload.data_submission_id as string | null) ?? null,
      scoring_method_id:
        existingIdx >= 0
          ? store.scoring_results[existingIdx].scoring_method_id
          : String(payload.scoring_method_id || ''),
      program_id:
        existingIdx >= 0
          ? store.scoring_results[existingIdx].program_id
          : String(payload.program_id || '11111111-1111-4111-8111-111111111101'),
      period_id:
        existingIdx >= 0
          ? store.scoring_results[existingIdx].period_id
          : (payload.period_id as string | null) ?? null,
      source,
      auto_score:
        existingIdx >= 0 ? store.scoring_results[existingIdx].auto_score : null,
      manual_score: manualScore,
      final_score: manualScore ?? 0,
      result: rawScore,
      description: manualReason,
      manual_reason: manualReason,
      account_id_assigned: String(payload.actor_id || 'system'),
      scored_by_id: String(payload.actor_id || 'system'),
      scored_at: now,
      status,
      is_provisional: Boolean(payload.is_provisional),
      created_at:
        existingIdx >= 0 ? store.scoring_results[existingIdx].created_at : now,
      updated_at: now,
    }
    if (existingIdx >= 0) store.scoring_results[existingIdx] = updated
    else store.scoring_results.push(updated)

    store.scoring_history.push({
      id: crypto.randomUUID(),
      result_id: resultId,
      event:
        status === 'FINAL'
          ? source === 'OVERRIDE'
            ? 'OVERRIDDEN'
            : 'FINALIZED'
          : 'MANUAL_SET',
      old_score: oldScore,
      new_score: manualScore,
      actor_id: String(payload.actor_id || 'system'),
      actor_name:
        typeof payload.actor_name === 'string' ? payload.actor_name : 'Pengguna',
      reason: manualReason,
      created_at: now,
    })

    store.scoring_comments.push({
      id: crypto.randomUUID(),
      result_id: resultId,
      parent_id: null,
      author_id: String(payload.actor_id || 'system'),
      author_name:
        typeof payload.actor_name === 'string' ? payload.actor_name : 'Sistem',
      kind: 'KEPUTUSAN',
      body: `[${source} · ${status}] Skor: ${rawScore} — ${manualReason}`,
      created_at: now,
      edited_at: null,
      deleted_at: null,
    })

    await writeStore(store)
    return envelope([updated], 'Skor manual disimpan')
  }

  if (joinedPath === 'scoring/comments') {
    if (op === 'READ') {
      const rid = String(payload.result_id || '')
      const items = store.scoring_comments.filter(
        (c) => (!rid || c.result_id === rid) && !c.deleted_at,
      )
      return envelope(items)
    }
    if (op === 'CREATE') {
      const comment = {
        id: crypto.randomUUID(),
        result_id: String(payload.result_id || ''),
        parent_id: typeof payload.parent_id === 'string' ? payload.parent_id : null,
        author_id: String(payload.author_id || 'system'),
        author_name:
          typeof payload.author_name === 'string'
            ? payload.author_name
            : 'Pengguna',
        kind: (payload.kind as 'CATATAN' | 'PERTANYAAN' | 'KEPUTUSAN') || 'CATATAN',
        body: String(payload.body || '').trim(),
        created_at: now,
        edited_at: null,
        deleted_at: null,
      }
      store.scoring_comments.push(comment)
      await writeStore(store)
      return envelope([comment], 'Komentar ditambahkan', 201)
    }
    if (op === 'DELETE') {
      const cid = String(payload.id || '')
      const idx = store.scoring_comments.findIndex((c) => c.id === cid)
      if (idx >= 0) {
        store.scoring_comments[idx].deleted_at = now
        await writeStore(store)
      }
      return envelope([], 'Komentar dihapus')
    }
  }

  if (joinedPath === 'scoring/history') {
    const rid = typeof payload.result_id === 'string' ? payload.result_id : null
    const items = rid
      ? store.scoring_history.filter((h) => h.result_id === rid)
      : store.scoring_history
    return envelope(items)
  }

  return null
}
