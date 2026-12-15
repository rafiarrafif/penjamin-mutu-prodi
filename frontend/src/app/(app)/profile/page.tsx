'use client'

import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { PageHeader } from '@/components/shared/PageHeader'
import {
  DangerBanner,
  SuccessBanner,
} from '@/components/ui/alert-banner'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { FormField, SelectField } from '@/components/ui/form-field'
import { useToast } from '@/components/ui/toast'
import { useSelfEditMutation } from '@/features/accounts/use-accounts'
import { canChangeRole, formatRoleLabel } from '@/features/session/rbac'
import { useSession } from '@/features/session/session-context'
import { ApiError, mapFieldErrors } from '@/lib/api/errors'
import {
  SelfEditFormSchema,
  type SelfEditFormValues,
} from '@/lib/api/schemas/account'

export default function ProfilePage() {
  const { account, role } = useSession()
  const { showToast } = useToast()
  const mutation = useSelfEditMutation()
  const isDirector = canChangeRole(role)

  const [banner, setBanner] = useState<{
    kind: 'success' | 'error'
    title: string
    description: string
  } | null>(null)

  const form = useForm<SelfEditFormValues>({
    resolver: zodResolver(SelfEditFormSchema),
    defaultValues: {
      fullname: account?.fullname ?? '',
      nip: account?.nip ?? '',
      email: account?.email ?? '',
      sex: account?.sex ?? 'male',
      phone_no: account?.phoneNo ?? '',
      address: account?.address ?? '',
      role: (account?.role as SelfEditFormValues['role']) ?? 'lecturer',
    },
  })

  useEffect(() => {
    if (account) {
      form.reset({
        fullname: account.fullname,
        nip: account.nip ?? '',
        email: account.email,
        sex: account.sex || 'male',
        phone_no: account.phoneNo ?? '',
        address: account.address ?? '',
        role: (account.role as SelfEditFormValues['role']) ?? 'lecturer',
      })
    }
  }, [account, form])

  async function onSubmit(values: SelfEditFormValues) {
    setBanner(null)
    try {
      const payload = {
        fullname: values.fullname,
        ...(values.nip ? { nip: values.nip } : {}),
        email: values.email,
        sex: values.sex,
        ...(values.phone_no ? { phone_no: values.phone_no } : {}),
        ...(values.address ? { address: values.address } : {}),
        ...(isDirector && values.role ? { role: values.role } : {}),
      }

      const res = await mutation.mutateAsync(payload)
      setBanner({
        kind: 'success',
        title: res.message.title,
        description: res.message.description,
      })
      showToast({
        variant: 'success',
        title: res.message.title,
        description: res.message.description,
      })
    } catch (err) {
      if (err instanceof ApiError) {
        const fieldMap = mapFieldErrors(err)
        for (const [field, message] of Object.entries(fieldMap)) {
          form.setError(field as keyof SelfEditFormValues, { message })
        }
        const desc =
          err.status === 409
            ? 'Email sudah digunakan oleh akun lain.'
            : err.description
        setBanner({ kind: 'error', title: err.title, description: desc })
        showToast({ variant: 'error', title: err.title, description: desc })
      }
    }
  }

  return (
    <>
      <PageHeader
        eyebrow={formatRoleLabel(role).toUpperCase()}
        title="Profil saya"
        description="Kelola informasi pribadi dan identitas akun pribadi Anda."
        backHref="/dashboard"
        backLabel="Kembali ke Dashboard"
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        <Card padding="lg">
          <CardTitle>Informasi pribadi</CardTitle>
          <CardDescription className="mt-0.5">
            Kolom bertanda * wajib diisi.
          </CardDescription>

          <form
            onSubmit={form.handleSubmit((vals) => void onSubmit(vals))}
            className="mt-4 flex flex-col gap-4"
          >
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <FormField label="Account ID" value={account?.id ?? ''} locked />
              <FormField
                label="Peran Saat Ini"
                value={formatRoleLabel(account?.role)}
                locked
              />
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <FormField
                label="Nama Lengkap"
                required
                maxLength={255}
                error={form.formState.errors.fullname?.message}
                {...form.register('fullname')}
              />
              <FormField
                label="NIP (Opsional, 18 digit)"
                maxLength={18}
                placeholder="198801012015041001"
                error={form.formState.errors.nip?.message}
                {...form.register('nip')}
              />
            </div>

            <FormField
              label="Email Institusi"
              type="email"
              required
              maxLength={255}
              error={form.formState.errors.email?.message}
              {...form.register('email')}
            />

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <FormField
                label="Jenis Kelamin (maks. 6 karakter)"
                maxLength={6}
                placeholder="male / female"
                error={form.formState.errors.sex?.message}
                {...form.register('sex')}
              />
              <FormField
                label="Nomor Telepon"
                maxLength={15}
                placeholder="Maks. 15 karakter"
                error={form.formState.errors.phone_no?.message}
                {...form.register('phone_no')}
              />
            </div>

            <FormField
              label="Alamat"
              maxLength={255}
              placeholder="Alamat domisili atau unit kerja"
              error={form.formState.errors.address?.message}
              {...form.register('address')}
            />

            {isDirector && (
              <SelectField
                label="Peran (Khusus Direktur)"
                error={form.formState.errors.role?.message}
                options={[
                  { value: 'director', label: 'Direktur (director)' },
                  { value: 'admin', label: 'Admin (admin)' },
                  { value: 'verificator', label: 'Verifikator (verificator)' },
                  { value: 'lecturer', label: 'Dosen (lecturer)' },
                ]}
                {...form.register('role')}
              />
            )}

            {banner?.kind === 'error' && (
              <DangerBanner title={banner.title}>
                {banner.description}
              </DangerBanner>
            )}
            {banner?.kind === 'success' && (
              <SuccessBanner title={banner.title}>
                {banner.description}
              </SuccessBanner>
            )}

            <div className="flex items-center gap-2.5 pt-1">
              <Button
                type="submit"
                variant="action"
                isLoading={mutation.isPending}
                loadingText="Menyimpan..."
              >
                Simpan perubahan
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  form.reset()
                  setBanner(null)
                }}
              >
                Batal
              </Button>
            </div>
          </form>
        </Card>

        <Card padding="lg">
          <CardTitle>Keamanan &amp; ketentuan akun</CardTitle>
          <p className="mt-3 text-[12.5px] leading-[1.6] text-[#64727D]">
            Gunakan email institusi yang terdaftar untuk memastikan akses
            penugasan, unggah dokumen, serta notifikasi berjalan sesuai peran.
          </p>
          <p className="mt-3 text-[12.5px] leading-[1.6] text-[#64727D]">
            Email harus unik di dalam sistem. Kolom peran hanya dapat diubah oleh
            akun dengan peran Direktur.
          </p>
        </Card>
      </div>
    </>
  )
}
