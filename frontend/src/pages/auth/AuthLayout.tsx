import type { ReactNode } from 'react'
import { Logo } from '@/components/Logo'
import { usePageTitle } from '@/hooks/usePageTitle'
import './auth.css'

export const authInput = 'h-[52px] border-[#818da1] px-3.5 sm:text-base hover:border-navy'
export const authSubmit = 'min-h-[52px] w-full gap-2.5 text-base font-bold [&_svg]:size-5'

const coursework = [
  { code: 'CS301', assignment: 'React Dashboard UI', day: 'Monday' },
  { code: 'DS210', assignment: 'Chart Critique', day: 'Tuesday' },
  { code: 'CS340', assignment: 'Query Optimization Lab', day: 'Thursday' },
]

function CourseFiles() {
  return (
    <div className="course-files" aria-hidden inert>
      {coursework.map(({ code, assignment, day }) => (
        <div className="course-file" key={code}>
          <div className="file-tab">
            {code}
            <svg viewBox="0 0 120 100" preserveAspectRatio="none" fill="currentColor">
              <path d="M0 0H8Q20 0 29 11L91 89Q100 100 112 100H0Z" />
            </svg>
          </div>
          <div className="file-deadline">
            {assignment}
            <span className="h-px flex-1 bg-current opacity-50" />
            <span className="font-mono">Due {day}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

interface Props {
  title: string
  children: ReactNode
}

export function AuthLayout({ title, children }: Props) {
  const signingIn = title === 'Sign in'
  usePageTitle(signingIn ? 'Sign in to Joineazy' : title)

  return (
    <main className="auth-page grid min-h-dvh bg-white text-navy">
      <header className="auth-header bg-navy text-white">
        <Logo inverse />
        <CourseFiles />
      </header>
      <div className="flex min-w-0 items-center justify-center px-5 py-4 min-[375px]:px-6 sm:p-8">
        {/* The official Google button has a maximum width of 400px. */}
        <div className="w-full max-w-[400px]">
          <h1 className={`leading-[1.04] font-bold tracking-[-0.055em] text-balance ${signingIn ? 'mb-7 text-5xl sm:mb-8 sm:text-6xl' : 'mb-6 text-4xl sm:text-[44px]'}`}>
            {title}
          </h1>
          {children}
        </div>
      </div>
    </main>
  )
}
