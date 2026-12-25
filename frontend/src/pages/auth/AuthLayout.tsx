import type { ReactNode } from 'react'
import { Logo } from '@/components/Logo'
import { UsersRound } from 'lucide-react'
import { SegmentedProgress, StatusBadge } from '@/components/status'

const SAMPLE = [
  { key: 'a', status: 'SUBMITTED', label: 'Relational Schema Design' },
  { key: 'b', status: 'SUBMITTED', label: 'REST API Implementation' },
  { key: 'c', status: 'ACKNOWLEDGED', label: 'React Dashboard UI' },
  { key: 'd', status: 'PENDING', label: 'System Design Report' },
] as const

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[46%_54%]">
      <div className="flex flex-col bg-white px-6 py-7 sm:px-12 sm:py-10">
        <Logo />
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-10 lg:pb-24">
          <h1 className="text-3xl font-bold tracking-[-0.04em] sm:text-[34px]">{title}</h1>
          <p className="mt-2 text-muted">{subtitle}</p>
          <div className="mt-7 [&_input]:h-11 [&_button]:h-11">{children}</div>
        </div>
      </div>
      <aside className="grid-paper grid place-items-center border-line bg-indigo-50/60 px-5 py-10 lg:border-l lg:px-12">
        <div className="w-full max-w-[540px]">
          <h2 className="text-[32px] leading-[1.08] font-bold tracking-[-0.05em] lg:text-[clamp(40px,3.7vw,56px)]">
            Every course,<br /><span className="text-indigo-600">from start to sign-off.</span>
          </h2>
          <p className="mt-4 max-w-lg leading-relaxed text-slate-600 sm:text-base">
            See what’s due in each course, upload to OneDrive, then sign off on your own work or for your group.
            Professors see who has submitted and who hasn’t.
          </p>
          <img src="/campus.svg" alt="" width="640" height="198" className="mt-6 w-full" />
          <div className="relative -mt-1 rounded-2xl border border-line bg-white p-4 shadow-[0_18px_45px_-16px_#3730a338] sm:p-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-indigo-50 text-indigo-700"><UsersRound size={20} /></span>
              <div>
                <p className="eyebrow">Example group</p>
                <p className="text-base font-semibold tracking-tight">Alpha Builders</p>
              </div>
              <span className="ml-auto font-mono text-xl font-semibold">2/4</span>
            </div>
            <SegmentedProgress segments={[...SAMPLE]} className="my-4 h-3" />
            <ul className="divide-y divide-line">
              {SAMPLE.map((item) => (
                <li key={item.key} className="flex flex-wrap items-center justify-between gap-1 py-2 last:pb-0">
                  <span className="text-[13px] font-medium sm:text-sm">{item.label}</span>
                  <StatusBadge status={item.status} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
    </main>
  )
}
