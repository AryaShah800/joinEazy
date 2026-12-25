import { ArrowRight, Clock3, GraduationCap, Presentation, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { usePageTitle } from '@/hooks/usePageTitle'
import { SlowServerNotice } from './auth/SlowServerNotice'
import { useSignIn, type DemoRole } from './auth/useSignIn'
import { RolePreviews } from './landing/RolePreviews'
import './landing/landing.css'

function AssignmentPreview() {
  return (
    <figure className="assignment-folder" aria-label="Example group assignment">
      <svg aria-hidden="true" viewBox="0 0 600 390" preserveAspectRatio="none">
        <path d="M0 16Q0 0 16 0H274Q291 0 301 14L354 90Q364 104 381 104H584Q600 104 600 120V374Q600 390 584 390H16Q0 390 0 374Z" />
      </svg>
      <p className="folder-code">CS301</p>
      <p className="folder-course">Full-Stack Engineering</p>
      <figcaption>
        <p>React Dashboard UI</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span><UsersRound aria-hidden /> Alpha Builders</span>
          <span className="font-mono text-[#ffb47c]"><Clock3 aria-hidden /> Due Monday</span>
        </div>
      </figcaption>
    </figure>
  )
}

const steps = [
  'Upload your group’s work to OneDrive.',
  'Your group leader acknowledges the upload in Joineazy.',
  'The leader confirms the submission for the whole group.',
]

function SignOffSteps() {
  return (
    <section className="landing-width landing-split sign-off">
      <h2>How it works</h2>
      <ol>
        {steps.map((step, index) => (
          <li key={step}>
            <span aria-hidden="true">{index + 1}</span>
            <p>{step}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

type DemoPosition = 'hero' | 'bottom'

export function LandingPage() {
  usePageTitle('Joineazy: group and individual assignments for every course')
  const { signInAsDemo, pending, error, slow } = useSignIn()
  const [active, setActive] = useState<DemoPosition>('hero')

  function demos(position: DemoPosition) {
    function start(role: DemoRole) {
      setActive(position)
      void signInAsDemo(role)
    }

    return (
      <div>
        <div className="demo-actions">
          <Button onClick={() => start('student')} loading={pending === 'student'} disabled={pending !== null}>
            {pending !== 'student' && <GraduationCap aria-hidden />}
            Demo student
          </Button>
          <Button variant="secondary" onClick={() => start('professor')} loading={pending === 'professor'} disabled={pending !== null}>
            {pending !== 'professor' && <Presentation aria-hidden />}
            Demo professor
          </Button>
        </div>
        {active === position && error && <p className="mt-3 text-rose-600" role="alert">{error}</p>}
        {active === position && slow && <SlowServerNotice />}
      </div>
    )
  }

  return (
    <div className="landing bg-[#eff4ff] text-navy">
      <header className="landing-width flex min-h-17 items-center justify-between border-b border-[#cad6ec] sm:min-h-22">
        <Logo />
        <Link to="/login" className="landing-link">
          Sign in <ArrowRight size={18} aria-hidden />
        </Link>
      </header>
      <main>
        <section className="landing-width landing-split landing-hero">
          <div>
            <h1>Track individual and group assignments</h1>
            <p>Students check deadlines by course, and professors see who’s submitted work.</p>
            {demos('hero')}
          </div>
          <AssignmentPreview />
        </section>
        <div className="bg-white">
          <SignOffSteps />
        </div>
        <RolePreviews />
        <div className="landing-width flex flex-col gap-4 py-10 sm:flex-row sm:items-start sm:justify-between sm:py-16">
          {demos('bottom')}
          <Link to="/register" className="landing-link self-center sm:self-start">
            Create an account <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </main>
    </div>
  )
}
