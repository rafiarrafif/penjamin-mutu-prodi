import { Link } from 'react-router-dom'

export function BrandLockup({
  href = '/',
  subtitle = 'Universitas Sebelas Maret',
  variant = 'sidebar',
}: {
  href?: string
  subtitle?: string
  variant?: 'sidebar' | 'navbar'
}) {
  const isNavbar = variant === 'navbar'

  return (
    <Link
      to={href}
      className="flex flex-col no-underline transition-opacity hover:opacity-90"
    >
      <span
        className={
          isNavbar
            ? 'text-[19px] font-bold leading-[1.2] tracking-[-0.01em] text-white'
            : 'text-[20px] font-extrabold leading-[1.2] tracking-[-0.015em] text-brand-deep'
        }
      >
        SPM-Prodi
      </span>
      <span
        className={
          isNavbar
            ? 'mt-0.5 text-[11px] font-normal text-white/82'
            : 'mt-0.5 text-[11px] font-normal text-[#7D8C97]'
        }
      >
        {subtitle}
      </span>
    </Link>
  )
}
