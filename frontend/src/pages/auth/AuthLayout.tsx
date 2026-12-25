import type { ReactNode } from 'react'
import { Logo } from '@/components/Logo'
import { Mono } from '@/components/ui/misc'
import { SegmentedProgress, StatusBadge } from '@/components/status'
import { usePageTitle } from '@/hooks/usePageTitle'

const SAMPLE = [
  { key: 'a', status: 'SUBMITTED', label: 'Relational Schema Design' },
  { key: 'b', status: 'SUBMITTED', label: 'REST API Implementation' },
  { key: 'c', status: 'ACKNOWLEDGED', label: 'React Dashboard UI' },
  { key: 'd', status: 'PENDING', label: 'System Design Report' },
] as const

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  usePageTitle(title)
  return (
    <main className="grid min-h-dvh bg-white lg:grid-cols-[48%_52%]">
      <div className="flex min-w-0 flex-col">
        <div className="flex min-h-20 items-center px-6 sm:px-12 lg:min-h-24">
          <Logo />
        </div>
        <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col px-6 py-10 sm:justify-center lg:pb-28">
          <h1 className="page-title">{title}</h1>
          <p className="mt-2 leading-relaxed text-muted">{subtitle}</p>
          <div className="mt-7 [&_input]:h-12 [&_button]:min-h-12">{children}</div>
        </div>
      </div>
      <aside className="hidden min-w-0 items-center justify-center bg-navy px-10 py-16 text-white lg:flex">
        <div className="w-full max-w-lg">
          <h2 className="text-4xl leading-tight font-semibold">Group submissions</h2>
          <p className="mt-3 max-w-md text-base leading-relaxed text-slate-200">
            The group leader confirms each upload. Everyone in the group can see what’s left to submit.
          </p>
          <section className="mt-10 rounded-lg bg-white p-6 text-ink">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="section-heading">Alpha Builders</h3>
              <p className="text-muted"><Mono className="font-semibold text-ink">2/4</Mono> submitted</p>
            </div>
            <SegmentedProgress segments={[...SAMPLE]} className="mt-3 mb-5" />
            <ul className="divide-y divide-line">
              {SAMPLE.map((item) => (
                <li key={item.key} className="flex flex-wrap items-center justify-between gap-2 py-3 last:pb-0">
                  <span className="font-medium">{item.label}</span>
                  <StatusBadge status={item.status} />
                </li>
              ))}
            </ul>
          </section>
          <p className="mt-3 text-[13px] text-slate-300">Example from the demo workspace</p>
        </div>
      </aside>
    </main>
  )
}
