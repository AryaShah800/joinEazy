import type { ReactNode } from 'react'
import { Logo } from '@/components/Logo'
import { SegmentedProgress, StatusLegend } from '@/components/status'

const SAMPLE = [
  { key: 'a', status: 'SUBMITTED', label: 'Relational Schema Design' },
  { key: 'b', status: 'SUBMITTED', label: 'REST API Implementation' },
  { key: 'c', status: 'ACKNOWLEDGED', label: 'React Dashboard UI' },
  { key: 'd', status: 'PENDING', label: 'System Design Report' },
] as const

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>

      <aside className="hidden border-l border-line bg-white lg:flex lg:flex-col lg:justify-center lg:px-16">
        <div className="max-w-md">
          <p className="text-3xl leading-tight font-semibold tracking-tight text-balance">
            Your group’s whole term, in one line.
          </p>
          <p className="mt-3 text-base text-muted text-pretty">
            Form a group, upload to the assignment’s OneDrive folder, then confirm in two steps. Professors see every
            group and every student update as it happens.
          </p>
          <div className="mt-10 rounded-xl border border-line bg-page p-5">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium">Alpha Builders</span>
              <span className="font-mono text-sm tabular-nums text-muted">2/4</span>
            </div>
            <SegmentedProgress segments={[...SAMPLE]} className="mt-3 h-3" />
            <div className="mt-4">
              <StatusLegend statuses={['SUBMITTED', 'ACKNOWLEDGED', 'PENDING']} />
            </div>
          </div>
        </div>
      </aside>
    </div>
  )
}
