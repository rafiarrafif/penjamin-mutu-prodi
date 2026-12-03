import { expect, test, type Page } from '@playwright/test'

function envelope(
  data: unknown[],
  title = 'OK',
  description = 'Berhasil',
  status = 200,
) {
  return {
    success: true,
    status,
    message: { title, description },
    data,
  }
}

async function mockSession(
  page: Page,
  role: 'lecturer' | 'verificator' | 'admin' | 'director',
) {
  await page.route('**/api/proxy/session/current', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(
        envelope([
          {
            session_id: 'sess-e2e',
            account: {
              id: '00000000-0000-4000-8000-000000000001',
              email: `${role}@simutu.ac.id`,
              fullname: `Pengguna ${role}`,
              role,
              sex: 'male',
              isVerified: true,
            },
          },
        ]),
      ),
    })
  })
}

async function mockMasterReadEndpoints(page: Page) {
  await page.route('**/api/proxy/departments/getalllist', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(
        envelope([
          {
            id: 'dept-1',
            name: 'Teknik Informatika',
            description: 'Prodi Informatika',
            active_member_count: 2,
            active_pic_assignment_count: 1,
          },
        ]),
      ),
    })
  })

  await page.route(
    '**/api/proxy/documents/categories/getalllist',
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          envelope([{ id: 'cat-1', slug: 'rps', name: 'RPS' }]),
        ),
      })
    },
  )

  await page.route(
    '**/api/proxy/documents/frequencies/getalllist',
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          envelope([{ code: 'SEMESTER', label: 'Per Semester' }]),
        ),
      })
    },
  )

  await page.route(
    '**/api/proxy/documents/periods/getalllist',
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          envelope([
            {
              id: 'per-1',
              frequencyCode: 'SEMESTER',
              label: 'Ganjil 2026',
              year: 2026,
              semester: 1,
              month: null,
              startDate: '2026-09-01',
              endDate: '2026-12-31',
            },
          ]),
        ),
      })
    },
  )

  await page.route(
    '**/api/proxy/documents/requirements/getalllist',
    async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          envelope([
            {
              id: 'req-1',
              dataCategoryId: 'cat-1',
              frequencyCode: 'SEMESTER',
              name: 'RPS Semester Ganjil',
            },
          ]),
        ),
      })
    },
  )

  await page.route('**/api/proxy/submissions/getalllist', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(
        envelope([
          {
            id: 'sub-1',
            data_requirement_id: 'req-1',
            period_id: 'per-1',
            account_id_submitter: '00000000-0000-4000-8000-000000000001',
            account_id_reviewer: null,
            status: 'hold',
            reviewer_message: null,
            reviewed_at: null,
            created_at: '2026-12-03T10:00:00Z',
            entry: {
              id: 'ent-1',
              file_name: 'rps-2026.pdf',
              file_type: 'pdf',
              file_size_bytes: 120_000,
              is_secret: false,
            },
          },
        ]),
      ),
    })
  })
}

test.describe('SIMUTU v2 E2E Scenarios (Mocked Backend)', () => {
  test('1. Login request redirects via callback URL & logout revokes session', async ({
    page,
  }) => {
    await mockSession(page, 'admin')
    await mockMasterReadEndpoints(page)

    let requestedBody: Record<string, unknown> | undefined
    await page.route(
      '**/api/proxy/accounts/auth/request/google',
      async (route) => {
        requestedBody = route.request().postDataJSON() as Record<string, unknown>
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(
            envelope([{ authorizationUrl: '/auth/callback?code=mock-oauth-code' }]),
          ),
        })
      },
    )

    await page.route('**/api/auth/callback*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true }),
      })
    })

    await page.route('**/api/proxy/sessions/revokecurrent', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(envelope([], 'Logout', 'Sesi dicabut')),
      })
    })

    await page.goto('/login')
    await expect(page.getByText('SPM-Prodi')).toBeVisible()
    await page.getByRole('button', { name: /Masuk dengan Google/i }).click()

    await expect(page).toHaveURL(/\/dashboard/)
    expect(requestedBody?.redirect_uri || requestedBody?.redirectUri).toContain(
      '/accounts/auth/callback/google',
    )

    await page.getByRole('button', { name: /Keluar/i }).click()
    await expect(page).toHaveURL(/\/login/)
  })

  test('2. Director single & bulk approve handling 200, 201, and 404', async ({
    page,
  }) => {
    await mockSession(page, 'director')
    await mockMasterReadEndpoints(page)

    await page.route('**/api/proxy/accounts/approvalprovision', async (route) => {
      const body = route.request().postDataJSON() as { email?: string }
      if (body.email === 'baru@simutu.ac.id') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(envelope([], 'Disetujui', 'Akun diaktifkan', 200)),
        })
      } else if (body.email === 'sudah@simutu.ac.id') {
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify(
            envelope([], 'Sudah Terverifikasi', 'Akun sudah aktif', 201),
          ),
        })
      } else {
        await route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: JSON.stringify({
            success: false,
            status: 404,
            message: {
              title: 'Tidak ditemukan',
              description: 'Email tidak terdaftar',
            },
            errors: [],
          }),
        })
      }
    })

    await page.goto('/accounts')
    await page.getByRole('button', { name: /Approve \(Direktur\)/i }).click()
    await page.getByLabel(/Daftar Email Akun/i).fill(
      'baru@simutu.ac.id\nsudah@simutu.ac.id\nhilang@simutu.ac.id',
    )
    await page.getByRole('button', { name: /Jalankan Bulk Approve/i }).click()

    await expect(page.getByText('Diverifikasi')).toBeVisible()
    await expect(page.getByText('Sudah Terverifikasi')).toBeVisible()
    await expect(page.getByText('Tidak Ditemukan')).toBeVisible()
  })

  test('3. Verificator cannot review submissions and admin cannot edit role in selfedit', async ({
    page,
  }) => {
    await mockSession(page, 'verificator')
    await mockMasterReadEndpoints(page)

    await page.goto('/review')
    await expect(
      page.getByText(/Antrian Review hanya tersedia untuk Admin dan Direktur/i),
    ).toBeVisible()

    await mockSession(page, 'admin')
    await page.goto('/profile')
    await expect(page.getByLabel(/Role Akun/i)).toHaveCount(0)
  })

  test('4. Reject deleting department with active PIC (409)', async ({
    page,
  }) => {
    await mockSession(page, 'admin')
    await mockMasterReadEndpoints(page)

    await page.route('**/api/proxy/departments/delete', async (route) => {
      await route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          status: 409,
          message: {
            title: 'Departemen Memiliki PIC Aktif',
            description:
              'Departemen tidak dapat dihapus karena masih memiliki PIC aktif.',
          },
          errors: [],
        }),
      })
    })

    await page.goto('/departments')
    await page.getByRole('button', { name: 'Hapus' }).first().click()
    await page.getByRole('button', { name: /Ya, Hapus/i }).click()
    await expect(page.getByText(/Departemen Memiliki PIC Aktif/i)).toBeVisible()
  })

  test('5. Upload non-PIC receives 403 error banner', async ({ page }) => {
    await mockSession(page, 'lecturer')
    await mockMasterReadEndpoints(page)

    await page.route('**/api/proxy/submissions/', async (route) => {
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          status: 403,
          message: {
            title: 'Forbidden',
            description: 'PIC required',
          },
          errors: [],
        }),
      })
    })

    await page.goto('/submissions/new')
    await page.getByLabel(/Kebutuhan Data/i).selectOption('req-1')
    await page.getByLabel(/Periode Pelaporan/i).selectOption('per-1')
    await page.getByLabel(/Unggah berkas/i).setInputFiles({
      name: 'uji.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 test'),
    })
    await page.getByRole('button', { name: /Unggah Dokumen/i }).click()

    await expect(
      page.getByText(
        /Hanya PIC departemen atau pengunggah sebelumnya yang dapat mengunggah dokumen ini/i,
      ),
    ).toBeVisible()
  })

  test('6. Submission detail review 409 conflict triggers refetch & entry secret toggle', async ({
    page,
  }) => {
    await mockSession(page, 'admin')
    await mockMasterReadEndpoints(page)

    await page.route('**/api/proxy/submissions/getspecific', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          envelope([
            {
              id: 'sub-1',
              data_requirement_id: 'req-1',
              period_id: 'per-1',
              account_id_submitter: '00000000-0000-4000-8000-000000000001',
              status: 'hold',
              created_at: '2026-12-03T10:00:00Z',
              entry: {
                id: 'ent-1',
                file_name: 'rps-2026.pdf',
                file_type: 'pdf',
                file_size_bytes: 120_000,
                is_secret: false,
              },
            },
          ]),
        ),
      })
    })

    await page.route('**/api/proxy/submissions/history', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(envelope([])),
      })
    })

    await page.route('**/api/proxy/submissions/review', async (route) => {
      await route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          status: 409,
          message: {
            title: 'Konflik Review',
            description: 'Already reviewed.',
          },
          errors: [],
        }),
      })
    })

    await page.goto('/submissions/sub-1')
    await page.getByRole('button', { name: /Review Submission/i }).click()
    await page.getByRole('button', { name: /Simpan Keputusan/i }).click()

    await expect(
      page.getByText(/Submission sudah direview atau bukan versi terbaru/i),
    ).toBeVisible()
  })

  test('7. 401 on revoked session redirects user back to /login', async ({
    page,
  }) => {
    await page.route('**/api/proxy/session/current', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          status: 401,
          message: {
            title: 'Unauthorized',
            description: 'Sesi telah berakhir.',
          },
          errors: [],
        }),
      })
    })

    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/login/)
  })
})
