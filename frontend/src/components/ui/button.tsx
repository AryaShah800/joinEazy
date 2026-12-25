import { cva, type VariantProps } from 'class-variance-authority'
import { Loader2 } from 'lucide-react'
import { Slot } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex min-h-10 max-w-full items-center justify-center gap-2 rounded-[10px] text-sm font-semibold transition-[background-color,box-shadow,transform] duration-150 active:scale-[.98] disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-indigo-600 text-white shadow-[inset_0_1px_0_#ffffff33,0_2px_5px_#312e8126] hover:bg-indigo-700 active:bg-indigo-800',
        secondary: 'border border-slate-300 bg-white text-ink shadow-xs hover:border-indigo-300 hover:bg-indigo-50 active:bg-slate-100',
        ghost: 'text-slate-600 hover:bg-slate-100 hover:text-ink',
        danger: 'bg-rose-600 text-white shadow-xs hover:bg-rose-700',
        link: 'h-auto px-0 text-indigo-600 underline-offset-4 hover:underline',
      },
      size: {
        sm: 'px-3 py-2 text-[13px]',
        md: 'px-4 py-2.5',
        lg: 'min-h-11 px-5 py-2.5',
        icon: 'size-10 shrink-0',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean; loading?: boolean }

export function Button({ className, variant, size, asChild, loading, disabled, children, ...props }: ButtonProps) {
  const Component = asChild ? Slot.Root : 'button'
  return (
    <Component
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading && <Loader2 className="animate-spin" aria-hidden />}
          {children}
        </>
      )}
    </Component>
  )
}
