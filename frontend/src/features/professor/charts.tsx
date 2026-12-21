import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts'
import { formatShortDate } from '@/lib/format'
import type { AdminOverview } from '@/lib/types'
import { cn } from '@/lib/utils'

type CompletionRow = AdminOverview['completionByAssignment'][number]

const INDIGO = '#6366f1'
const TRACK = '#f1f5f9'
const AXIS_INK = '#64748b'
const ROW_HEIGHT = 44

const truncate = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

function CompletionTooltip({ active, payload }: TooltipContentProps) {
  const row = active ? (payload?.[0]?.payload as CompletionRow | undefined) : undefined
  if (!row) return null
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-ink">{row.title}</p>
      <p className="mt-1 text-slate-600">
        <span className="font-mono">
          {row.submitted}/{row.targeted}
        </span>{' '}
        groups submitted, <span className="font-mono">{row.rate}%</span>
      </p>
      <p className="text-muted">Due {formatShortDate(row.dueDate)}</p>
    </div>
  )
}

// Recharts wraps long category ticks onto two lines; a single truncated line keeps rows aligned.
function TitleTick({ x, y, payload, max }: { x?: number; y?: number; payload?: { value: string }; max: number }) {
  return (
    <text x={x} y={y} dy={4} textAnchor="end" fill="#334155" fontSize={12}>
      <title>{payload?.value}</title>
      {truncate(payload?.value ?? '', max)}
    </text>
  )
}

// Drawn by hand so a 0% bar (zero width, which LabelList skips) still shows its 0/n.
function RatioLabel({ x, y, width, height, value }: { x?: number | string; y?: number | string; width?: number | string; height?: number | string; value?: unknown }) {
  const left = Number(x ?? 0) + Number(width ?? 0) + 8
  const middle = Number(y ?? 0) + Number(height ?? 0) / 2
  return (
    <text x={left} y={middle} dy={4} fill="#334155" fontSize={11} fontFamily="JetBrains Mono Variable, monospace">
      {String(value ?? '')}
    </text>
  )
}

// Single series, so no legend: the title axis and the n/m label at each bar's end carry identity and value.
export function CompletionByAssignmentChart({ rows, compact }: { rows: CompletionRow[]; compact?: boolean }) {
  // Recharts 3 drops zero-value bars with their track and label; 0.01% is sub-pixel but keeps the row drawn.
  const data = rows.map((r) => ({ ...r, plotted: r.rate || 0.01, ratio: `${r.submitted}/${r.targeted}` }))
  const maxChars = compact ? 15 : 26
  return (
    <div style={{ height: Math.max(rows.length, 1) * ROW_HEIGHT + 28 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 44, bottom: 0, left: 0 }} barCategoryGap={14}>
          <XAxis
            type="number"
            domain={[0, 100]}
            ticks={[0, 50, 100]}
            tickFormatter={(v: number) => `${v}%`}
            tick={{ fill: AXIS_INK, fontSize: 11, fontFamily: 'JetBrains Mono Variable, monospace' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="title"
            width={compact ? 108 : 176}
            tick={<TitleTick max={maxChars} />}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={CompletionTooltip} cursor={{ fill: 'rgba(99,102,241,0.06)' }} isAnimationActive={false} />
          <Bar dataKey="plotted" fill={INDIGO} radius={[0, 4, 4, 0]} background={{ fill: TRACK, radius: 4 }} maxBarSize={16} isAnimationActive={false}>
            <LabelList dataKey="ratio" content={RatioLabel} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

const BREAKDOWN = [
  { key: 'submitted', label: 'Submitted', block: 'bg-submitted', text: 'text-white' },
  { key: 'acknowledged', label: 'Awaiting confirmation', block: 'bg-progress', text: 'text-white' },
  { key: 'pending', label: 'Pending', block: 'bg-pending', text: 'text-slate-900' },
  { key: 'overdue', label: 'Overdue', block: 'bg-overdue', text: 'text-white' },
] as const

// One whole (every targeted group × assignment pair) split into its states: a tall segmented bar reads truer than a donut.
export function StatusBreakdownBar({ breakdown }: { breakdown: AdminOverview['statusBreakdown'] }) {
  const total = BREAKDOWN.reduce((sum, b) => sum + breakdown[b.key], 0)
  if (total === 0) return <div className="h-7 rounded bg-slate-100" aria-label="No targeted work yet" role="img" />
  const parts = BREAKDOWN.map((b) => ({ ...b, value: breakdown[b.key], share: Math.round((breakdown[b.key] / total) * 100) }))
  const summary = parts.map((p) => `${p.label} ${p.value} (${p.share}%)`).join(', ')

  return (
    <div>
      <div className="flex h-7 gap-0.5" role="img" aria-label={`${total} group submissions: ${summary}`}>
        {parts
          .filter((p) => p.value > 0)
          .map((p) => (
            <div
              key={p.key}
              title={`${p.label}: ${p.value} of ${total} (${p.share}%)`}
              style={{ flexGrow: p.value }}
              className={cn('flex min-w-0 basis-0 items-center rounded px-2 font-mono text-xs font-medium', p.block, p.text)}
            >
              {p.share >= 12 && <span className="truncate">{p.share}%</span>}
            </div>
          ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {parts.map((p) => (
          <li key={p.key} className="flex items-center gap-2">
            <span className={cn('size-2.5 shrink-0 rounded-sm', p.block)} aria-hidden />
            <span className="truncate text-slate-600">{p.label}</span>
            <span className="ml-auto font-mono text-ink">{p.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
