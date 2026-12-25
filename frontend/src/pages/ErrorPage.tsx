import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { usePageTitle } from '@/hooks/usePageTitle'

/** Shown when a page crashes, or when its code can't load, for example after a new version was deployed. */
export function ErrorPage() {
  usePageTitle('Something went wrong')
  return (
    <div role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div>
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="mt-1 text-sm text-muted">Your submitted work is safe. Reload the page to carry on.</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={() => window.location.reload()}>Reload the page</Button>
        <Button variant="secondary" asChild>
          <a href="/">Go to my workspace</a>
        </Button>
      </div>
    </div>
  )
}
