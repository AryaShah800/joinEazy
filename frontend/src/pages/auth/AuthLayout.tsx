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
    <main className="grid min-h-dvh bg-white lg:grid-cols-[48%_52%]">
      <div className="flex min-w-0 flex-col">
        <div className="relative flex min-h-28 items-center overflow-hidden bg-navy px-6 sm:px-12 lg:min-h-24 lg:bg-white">
          <span className="hidden lg:flex"><Logo /></span>
          <span className="flex text-white lg:hidden"><Logo inverse /></span>
          <img src="/campus.svg" alt="" className="absolute -right-8 bottom-0 w-56 max-[370px]:w-44 lg:hidden" />
        </div>
        <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col px-6 py-10 sm:justify-center lg:pb-28">
          <h1 className="text-[30px] leading-tight font-bold tracking-[-0.045em] sm:text-[36px]">{title}</h1>
          <p className="mt-2 leading-relaxed text-muted">{subtitle}</p>
          <div className="mt-7 [&_input]:h-12 [&_button]:min-h-12">{children}</div>
        </div>
      </div>
      <aside className="hidden min-w-0 flex-col items-center justify-between overflow-hidden bg-navy lg:flex">
        <div className="my-auto w-full max-w-[610px] px-12 pt-10 pb-5">
          <h2 className="text-[clamp(36px,3.5vw,52px)] leading-[1.08] font-bold tracking-[-0.05em] text-white">
            Every course,<br /><span className="text-[#ffcca4]">from start to sign-off.</span>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-200">
            Track deadlines and sign off on individual or group work. Professors can see who’s submitted.
          </p>
          <div className="mt-7 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-indigo-50 text-indigo-700"><UsersRound size={21} /></span>
              <div>
                <p className="eyebrow">Example group</p>
                <p className="text-lg font-bold tracking-tight">Alpha Builders</p>
              </div>
              <span className="ml-auto font-mono text-xl font-semibold">2/4</span>
            </div>
            <SegmentedProgress segments={[...SAMPLE]} className="my-4" />
            <ul className="divide-y divide-line">
              {SAMPLE.map((item) => (
                <li key={item.key} className="flex flex-wrap items-center justify-between gap-1 py-2 last:pb-0">
                  <span className="font-medium">{item.label}</span>
                  <StatusBadge status={item.status} />
                </li>
              ))}
            </ul>
          </div>
        </div>
        <img src="/campus.svg" alt="" width="660" height="310" className="w-full max-w-[min(78dvh,850px)]" />
      </aside>
    </main>
  )
}
