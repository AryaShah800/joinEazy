import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Logo } from '@/components/Logo'
import { usePageTitle } from '@/hooks/usePageTitle'

export const authSubmit = 'min-h-11 w-full gap-2.5 text-base [&_svg]:size-[18px]'

export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  usePageTitle(title)

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#eff4ff] px-4 py-2 text-navy min-[375px]:px-6">
      <header className="mb-3 flex [@media(min-height:720px)]:mb-6">
        <Link to="/" className="inline-flex min-h-11 items-center rounded-md">
          <Logo />
        </Link>
      </header>
      <main className="w-full max-w-[400px]">
        <h1 className="mb-4 text-center text-[28px] leading-9 font-bold tracking-[-0.035em] text-balance [@media(min-height:720px)]:mb-6">
          {title}
        </h1>
        {children}
      </main>
    </div>
  )
}
