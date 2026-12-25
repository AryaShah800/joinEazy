import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts'
import { formatShortDate } from '@/lib/format'
import type { CourseAssignment, StatusBreakdown } from '@/lib/types'
import { AlertTriangle, CheckCircle2, Clock3, Hourglass } from 'lucide-react'
import { cn } from '@/lib/utils'

type CompletionRow = CourseAssignment

// Completion is the "submitted" share, so it wears the submitted green used across the app.
const SUBMITTED_GREEN = '#059669'
const TRACK = '#f1f5f9'
const AXIS_INK = '#475569'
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
        {row.submissionType === 'GROUP' ? 'groups' : 'students'} submitted, <span className="font-mono">{row.rate}%</span>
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
    <text x={left} y={middle} dy={4} fill="#334155" fontSize={12} fontFamily="JetBrains Mono Variable, monospace">
      {String(value ?? '')}
    </text>
  )
}

// Single series, so no legend: the title axis and the n/m label at each bar's end carry identity and value.
export function CompletionByAssignmentChart({ rows, compact }: { rows: CompletionRow[]; compact?: boolean }) {
  // Recharts 3 drops zero-value bars with their track and label; 0.01% is sub-pixel but keeps the row drawn.
  const data = rows.map((r) => ({ ...r, plotted: r.rate || 0.01, ratio: `${r.submitted}/${r.targeted}` }))
  const maxChars = compact ? 14 : 24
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
          <Tooltip content={CompletionTooltip} cursor={{ fill: 'rgba(5,150,105,0.06)' }} isAnimationActive={false} />
          <Bar dataKey="plotted" fill={SUBMITTED_GREEN} radius={[0, 4, 4, 0]} background={{ fill: TRACK, radius: 4 }} maxBarSize={16} isAnimationActive={false}>
            <LabelList dataKey="ratio" content={RatioLabel} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

const BREAKDOWN = [
  { key: 'submitted', label: 'Submitted', fill: '#059669', ink: '#ffffff', icon: CheckCircle2, tone: 'text-submitted' },
  { key: 'acknowledged', label: 'Awaiting confirmation', fill: '#6366f1', ink: '#ffffff', icon: Hourglass, tone: 'text-progress' },
  { key: 'pending', label: 'Pending', fill: '#f59e0b', ink: '#0f172a', icon: Clock3, tone: 'text-pending' },
  { key: 'overdue', label: 'Overdue', fill: '#e11d48', ink: '#ffffff', icon: AlertTriangle, tone: 'text-overdue' },
] as const

type BreakdownKey = (typeof BREAKDOWN)[number]['key']

// Share printed inside each block at its leading edge; a block too narrow for it prints none (the legend has the count).
function ShareLabel({ x, y, width, height, value, ink }: { x?: number | string; y?: number | string; width?: number | string; height?: number | string; value?: unknown; ink: string }) {
  if (Number(width ?? 0) < 40) return null
  return (
    <text x={Number(x) + 8} y={Number(y) + Number(height) / 2} dy={4} fill={ink} fontSize={11} fontWeight={500} fontFamily="JetBrains Mono Variable, monospace">
      {String(value ?? '')}
    </text>
  )
}

function BreakdownTooltip({ active, payload, total }: TooltipContentProps & { total: number }) {
  const item = active ? payload?.[0] : undefined
  if (!item) return null
  const meta = BREAKDOWN.find((b) => b.key === item.dataKey)
  const value = Number(item.value ?? 0)
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-ink">{meta?.label}</p>
      <p className="mt-0.5 text-slate-600">
        <span className="font-mono">
          {value}/{total}
        </span>{' '}
        submissions, <span className="font-mono">{Math.round((value / total) * 100)}%</span>
      </p>
    </div>
  )
}

// One whole (every submission owed) split into its states. A tall segmented bar reads truer than a
// donut: one stacked Recharts row, each part its own block, separated by a 2px surface gap.
export function StatusBreakdownBar({ breakdown }: { breakdown: StatusBreakdown }) {
  const total = BREAKDOWN.reduce((sum, b) => sum + breakdown[b.key], 0)
  if (total === 0) return <div className="h-7 rounded bg-slate-100" aria-label="No targeted work yet" role="img" />
  const share = (key: BreakdownKey) => Math.round((breakdown[key] / total) * 100)
  const row = { ...breakdown, ...Object.fromEntries(BREAKDOWN.map((b) => [`${b.key}Share`, `${share(b.key)}%`])) }
  const summary = BREAKDOWN.map((b) => `${b.label} ${breakdown[b.key]} (${share(b.key)}%)`).join(', ')

  return (
    <div>
      <div className="h-7" role="img" aria-label={`${total} submissions: ${summary}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={[row]} layout="vertical" margin={{ top: 0, right: 0, bottom: 0, left: 0 }} barCategoryGap={0}>
            <XAxis type="number" domain={[0, total]} hide />
            <YAxis type="category" hide />
            <Tooltip content={(props) => <BreakdownTooltip {...props} total={total} />} shared={false} cursor={false} isAnimationActive={false} />
            {BREAKDOWN.filter((b) => breakdown[b.key] > 0).map((b) => (
              <Bar key={b.key} dataKey={b.key} stackId="whole" fill={b.fill} radius={4} stroke="#ffffff" strokeWidth={2} isAnimationActive={false}>
                <LabelList dataKey={`${b.key}Share`} content={(props) => <ShareLabel {...props} ink={b.ink} />} />
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="mt-4 grid gap-x-5 gap-y-2 text-[13px] sm:grid-cols-2">
        {BREAKDOWN.map((b) => (
          <li key={b.key} className="flex items-center gap-2">
            <b.icon className={cn('size-4 shrink-0', b.tone)} aria-hidden />
            <span className="truncate text-slate-600">{b.label}</span>
            <span className="ml-auto font-mono text-ink">{breakdown[b.key]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// The same parts-of-a-whole as StatusBreakdownBar, small enough for a card. Its counts are in the label.
export function StatusShareBar({ breakdown }: { breakdown: StatusBreakdown }) {
  const parts = BREAKDOWN.filter((b) => breakdown[b.key] > 0)
  return (
    <div
      role="img"
      aria-label={parts.length ? parts.map((b) => `${b.label} ${breakdown[b.key]}`).join(', ') : 'Nothing to submit yet'}
      className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-slate-100"
    >
      {parts.map((b) => (
        <span
          key={b.key}
          title={`${b.label}: ${breakdown[b.key]}`}
          className="h-full origin-left animate-fill"
          style={{ flexGrow: breakdown[b.key], backgroundColor: b.fill }}
        />
      ))}
    </div>
  )
}
