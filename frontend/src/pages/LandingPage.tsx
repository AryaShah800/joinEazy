import { Link } from 'react-router'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { SlowServerNotice } from '@/pages/auth/SlowServerNotice'
import { useSignIn } from '@/pages/auth/useSignIn'
import { usePageTitle } from '@/hooks/usePageTitle'

export function LandingPage() {
  usePageTitle('Joineazy: group and individual assignments for every course')
  const { signInAsDemo, pending, error, slow } = useSignIn()
  const demos = (
    <div className="flex gap-3">
      <Button onClick={() => signInAsDemo('student')} loading={pending === 'student'} disabled={pending !== null}>Demo student</Button>
      <Button onClick={() => signInAsDemo('professor')} loading={pending === 'professor'} disabled={pending !== null}>Demo professor</Button>
    </div>
  )

  return (
    <>
      <header>
        <Logo />
        <Link to="/login">Sign in</Link>
      </header>
      <main>
        <h1>Joineazy</h1>
        {demos}
        {error && <p role="alert">{error}</p>}
        {slow && <SlowServerNotice />}
        {demos}
        <Link to="/register">Create an account</Link>
      </main>
    </>
  )
}
