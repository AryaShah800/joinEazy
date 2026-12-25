import { AlertTriangle, CheckCircle2, Clock3, Hourglass, MinusCircle, UsersRound } from 'lucide-react'
import type { SubmissionStatus } from './types'

export const STATUS_META: Record<
  SubmissionStatus,
  { label: string; badge: string; segment: string; icon: typeof CheckCircle2 }
> = {
  SUBMITTED: {
    label: 'Submitted',
    badge: 'bg-emerald-50 text-emerald-800',
    segment: 'bg-submitted',
    icon: CheckCircle2,
  },
  ACKNOWLEDGED: {
    label: 'Awaiting confirmation',
    badge: 'bg-indigo-50 text-indigo-600',
    segment: 'bg-progress',
    icon: Hourglass,
  },
  PENDING: {
    label: 'Pending',
    badge: 'bg-amber-50 text-amber-800',
    segment: 'bg-pending',
    icon: Clock3,
  },
  OVERDUE: {
    label: 'Overdue',
    badge: 'bg-rose-50 text-rose-700',
    segment: 'bg-overdue',
    icon: AlertTriangle,
  },
  NO_GROUP: {
    label: 'No group',
    badge: 'bg-slate-100 text-slate-600',
    segment: 'bg-idle',
    icon: UsersRound,
  },
  NOT_ASSIGNED: {
    label: 'Not assigned',
    badge: 'bg-white text-slate-600',
    segment: 'bg-slate-100',
    icon: MinusCircle,
  },
}
