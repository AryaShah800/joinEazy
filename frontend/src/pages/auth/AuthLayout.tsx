import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Logo } from '@/components/Logo'
import { usePageTitle } from '@/hooks/usePageTitle'
import { Campus } from './Campus'

// Keep the register, fields and actions on the same column lines.
export const authRow = 'grid gap-x-6 gap-y-5 md:grid-cols-[1fr_1fr_12rem] lg:gap-x-10 lg:grid-cols-[1fr_1fr_14rem]'
export const authInput = 'h-12 border-slate-400 bg-slate-900/40 text-white placeholder:text-slate-400 hover:border-white focus-visible:border-white aria-invalid:border-rose-300'
export const authSubmit = 'min-h-12 justify-between bg-white px-5 text-base text-navy hover:bg-indigo-100 active:bg-indigo-200 md:mt-[26px]'

interface Props {
  title: string
  registering: boolean
  children: ReactNode
}

export function AuthLayout({ title, registering, children }: Props) {
  usePageTitle(title === 'Sign in' ? 'Sign in to Joineazy' : title)

  return (
    <main className="on-dark flex min-h-dvh flex-col bg-navy text-white">
      <div className="px-5 sm:px-10 lg:px-16">
        <header className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-x-3 border-b border-white/20 py-4 md:py-5">
          <Logo inverse />
          <Link
            to={registering ? '/login' : '/register'}
            className="inline-flex min-h-11 items-center text-[13px] font-semibold underline decoration-white/50 underline-offset-4 hover:decoration-white sm:text-sm"
          >
            {registering ? 'Sign in' : 'Create an account'}
          </Link>
        </header>
        {/* Keep the register still when Google, validation or the cold-start notice appears. */}
        <div className="mx-auto max-w-[1120px] pt-8 pb-5 md:pt-[clamp(2rem,22vh_-_8rem,6rem)] [&_label]:text-white [&_.text-muted]:text-slate-300 [&_.text-rose-600]:text-rose-300">
          <h1 className="border-b-2 border-white/70 pb-5 text-[2.5rem] leading-[1.08] font-bold tracking-[-0.045em] md:pb-7 md:text-[clamp(3rem,5vw,4rem)]">
            {title}
            <span aria-hidden className="ml-[0.07em] inline-block size-[0.16em] rounded-full bg-[#f3a76b]" />
          </h1>
          {children}
        </div>
      </div>
      <Campus />
    </main>
  )
}
