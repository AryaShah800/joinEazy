import { Link } from 'react-router'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { usePageTitle } from '@/hooks/usePageTitle'

export function NotFoundPage() {
  usePageTitle('Page not found')
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo />
      <div>
        <h1 className="text-xl font-semibold">This page doesn’t exist</h1>
        <p className="mt-1 text-sm text-muted">Check the address, or go back to your workspace.</p>
      </div>
      <Button asChild>
        <Link to="/">Go to my workspace</Link>
      </Button>
    </div>
  )
}
