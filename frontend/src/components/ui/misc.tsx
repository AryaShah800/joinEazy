import { Checkbox as CheckboxPrimitive, Tabs as TabsPrimitive } from 'radix-ui'
import { Check } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('rounded-xl bg-slate-200/80 motion-safe:animate-shimmer', className)} {...props} />
}

export function Panel({ className, ...props }: ComponentProps<'section'>) {
  return <section className={cn('surface', className)} {...props} />
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon: ReactNode
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-700 ring-4 ring-indigo-50/50 [&_svg]:size-6">{icon}</div>
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Checkbox({ className, ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      className={cn(
        'grid size-4.5 shrink-0 place-items-center rounded border border-slate-300 bg-white shadow-xs transition-colors data-[state=checked]:border-indigo-600 data-[state=checked]:bg-indigo-600',
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator>
        <Check className="size-3.5 text-white" strokeWidth={3} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export const Tabs = TabsPrimitive.Root
export const TabsContent = TabsPrimitive.Content

export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      className={cn('inline-flex w-fit max-w-full gap-1 rounded-xl bg-slate-200/70 p-1 max-sm:w-full', className)}
      {...props}
    />
  )
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        'min-h-10 flex-auto rounded-lg px-2 py-2 text-[13px] font-semibold text-slate-600 transition-colors hover:text-ink data-[state=active]:bg-white data-[state=active]:text-indigo-700 data-[state=active]:shadow-sm sm:px-5 sm:text-sm',
        className,
      )}
      {...props}
    />
  )
}

export function Mono({ className, ...props }: ComponentProps<'span'>) {
  return <span className={cn('font-mono text-[0.8125rem] tabular-nums', className)} {...props} />
}
