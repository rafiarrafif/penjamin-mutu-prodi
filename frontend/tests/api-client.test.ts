import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AUTH_UNAUTHORIZED_EVENT, call } from '@/lib/api/client'
import { ApiError, getStatusLabel, mapFieldErrors } from '@/lib/api/errors'
import { DepartmentSchema } from '@/lib/api/schemas/department'

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('API client & error mapping', () => {
  it('injects operationType automatically and parses array data', async () => {
    let capturedBody: unknown = null

    server.use(
      http.post('*/api/proxy/departments/getalllist', async ({ request }) => {
        capturedBody = await request.json()
        return HttpResponse.json({
          success: true,
          status: 200,
          message: {
            title: 'Berhasil',
            description: 'Daftar departemen dimuat.',
          },
          data: [
            {
              id: 'dept-1',
              name: 'Teknik Informatika',
              description: null,
            },
          ],
        })
      }),
    )

    const res = await call('/departments/getalllist', 'READ', undefined, {
      schema: DepartmentSchema,
    })

    expect(capturedBody).toEqual({ operationType: 'READ' })
    expect(res.status).toBe(200)
    expect(res.data).toHaveLength(1)
    expect(res.data[0].name).toBe('Teknik Informatika')
  })

  it('treats HTTP 201 on approvalprovision as non-error envelope', async () => {
    server.use(
      http.post('*/api/proxy/accounts/approvalprovision', () => {
        return HttpResponse.json(
          {
            success: true,
            status: 201,
            message: {
              title: 'Sudah terverifikasi',
              description: 'Akun tersebut sudah diaktifkan sebelumnya.',
            },
            data: [],
          },
          { status: 201 },
        )
      }),
    )

    const res = await call('/accounts/approvalprovision', 'CREATE', {
      email: 'verified@simutu.ac.id',
    })
    expect(res.status).toBe(201)
    expect(res.message.title).toBe('Sudah terverifikasi')
  })

  it('throws ApiError with field error mapping on 4xx validation error', async () => {
    server.use(
      http.post('*/api/proxy/documents/frequencies/', () => {
        return HttpResponse.json(
          {
            success: false,
            status: 409,
            message: {
              title: 'Konflik kode',
              description: 'Kode frekuensi sudah digunakan.',
            },
            errors: [
              { field: 'code', message: 'Kode sudah terdaftar' },
              { field: 'label', message: 'Label bentrok' },
            ],
          },
          { status: 409 },
        )
      }),
    )

    await expect(
      call('/documents/frequencies/', 'CREATE', {
        code: 'SEMESTER',
        label: 'Per Semester',
      }),
    ).rejects.toSatisfy((err: unknown) => {
      if (!(err instanceof ApiError)) return false
      expect(err.status).toBe(409)
      expect(mapFieldErrors(err)).toEqual({
        code: 'Kode sudah terdaftar',
        label: 'Label bentrok',
      })
      expect(getStatusLabel(err).title).toBe('Konflik kode')
      return true
    })
  })

  it('dispatches AUTH_UNAUTHORIZED_EVENT on 401 responses', async () => {
    const listener = vi.fn()
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, listener)

    server.use(
      http.post('*/api/proxy/session/current', () => {
        return HttpResponse.json(
          {
            success: false,
            status: 401,
            message: {
              title: 'Unauthorized',
              description: 'Token kedaluwarsa.',
            },
          },
          { status: 401 },
        )
      }),
    )

    await expect(call('/session/current', 'READ')).rejects.toBeInstanceOf(
      ApiError,
    )
    expect(listener).toHaveBeenCalledTimes(1)

    window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, listener)
  })

  it('treats 404 as success when treat404AsSuccess is enabled', async () => {
    server.use(
      http.post('*/api/proxy/sessions/revokecurrent', () => {
        return HttpResponse.json(
          {
            success: false,
            status: 404,
            message: {
              title: 'Not found',
              description: 'Sesi tidak ditemukan.',
            },
          },
          { status: 404 },
        )
      }),
    )

    const res = await call('/sessions/revokecurrent', 'DELETE', undefined, {
      treat404AsSuccess: true,
    })
    expect(res.status).toBe(404)
    expect(res.message.title).toBe('Sesi sudah berakhir')
  })
})
