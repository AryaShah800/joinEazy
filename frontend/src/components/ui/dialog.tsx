import { X } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { useRef, type ComponentProps, type MouseEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogClose = DialogPrimitive.Close

const DOUBLE_CLICK_MS = 500
const FIRST_CONTROL = ':is(input, textarea, select, button, a[href]):not(:disabled)'

// The second click of a double-click would otherwise land on whatever has just appeared under the pointer.
function ignoreRepeatClick(event: MouseEvent) {
  if (event.detail < 2) return
  event.preventDefault()
  event.stopPropagation()
}

interface DialogContentProps extends ComponentProps<typeof DialogPrimitive.Content> {
  title: string
  description?: ReactNode
}

export function DialogContent({ title, description, className, children, ...props }: DialogContentProps) {
  const body = useRef<HTMLDivElement>(null)
  const opener = useRef<Element | null>(null)
  const openedAt = useRef(0)
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-navy/55 transition-opacity duration-150 data-[state=closed]:opacity-0 starting:opacity-0" />
      <DialogPrimitive.Content
        className={cn(
          'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col rounded-lg bg-white transition-opacity duration-150 focus:outline-none starting:opacity-0',
          className,
        )}
        onClickCapture={ignoreRepeatClick}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          opener.current = document.activeElement
          openedAt.current = event.timeStamp
          body.current?.querySelector<HTMLElement>(FIRST_CONTROL)?.focus()
        }}
        // These dialogs open from state, not a Radix trigger, so Radix has nothing to give focus back to.
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          const target = opener.current?.isConnected ? opener.current : document.querySelector('main')
          if (target instanceof HTMLElement) target.focus({ preventScroll: true })
        }}
        onPointerDownOutside={(event) => {
          if (event.timeStamp - openedAt.current < DOUBLE_CLICK_MS) event.preventDefault()
        }}
        {...props}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <DialogPrimitive.Title className="section-heading">{title}</DialogPrimitive.Title>
            {description ? (
              <DialogPrimitive.Description className="mt-1 text-sm text-muted">{description}</DialogPrimitive.Description>
            ) : (
              <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
            )}
          </div>
          <DialogPrimitive.Close className="-mt-1 -mr-2 grid size-10 shrink-0 place-items-center rounded-md text-muted hover:bg-slate-200 hover:text-ink" aria-label="Close">
            <X className="size-4" />
          </DialogPrimitive.Close>
        </div>
        <div ref={body} className="overflow-y-auto px-5 py-4">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

export function DialogFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('mt-5 flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end', className)} {...props} />
}
