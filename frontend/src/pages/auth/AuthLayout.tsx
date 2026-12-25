import type { ReactNode } from 'react'
import { Logo } from '@/components/Logo'
import { usePageTitle } from '@/hooks/usePageTitle'
import { Campus } from './Campus'

export const authInput = 'h-12 border-slate-400 bg-slate-900/40 text-white placeholder:text-slate-400 hover:border-white focus-visible:border-white aria-invalid:border-rose-300'
export const authSubmit = 'min-h-[52px] w-full bg-[#f3a76b] text-base font-bold text-navy hover:bg-orange-200 active:bg-orange-300'

interface Props {
  title: string
  children: ReactNode
}

export function AuthLayout({ title, children }: Props) {
  const signingIn = title === 'Sign in'
  usePageTitle(signingIn ? 'Sign in to Joineazy' : title)

  return (
    <main className="on-dark flex min-h-dvh flex-col bg-navy text-white">
      <header className="flex px-5 pt-5 sm:px-10 sm:pt-6 lg:px-14">
        <Logo inverse />
      </header>
      <div className={`px-5 pt-8 pb-5 ${signingIn ? 'md:pt-[clamp(0.75rem,20dvh_-_8.75rem,4.5rem)]' : 'md:pt-4'}`}>
        {/* The official Google button has a maximum width of 400px. */}
        <div className="mx-auto max-w-[400px] [&_label]:text-white [&_.text-muted]:text-slate-300 [&_.text-rose-600]:text-rose-300">
          <h1 className={`mb-6 text-[2.5rem] leading-[1.08] font-bold tracking-[-0.045em] text-balance ${signingIn ? 'sm:text-[3.25rem]' : ''}`}>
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
