import { lazy, Suspense } from 'react'
import { Skeleton } from '@/components/ui/misc'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { HomeRedirect, PublicOnly, RequireRole } from '@/auth/guards'
import { LoginPage } from '@/pages/auth/LoginPage'
import { ErrorPage } from '@/pages/ErrorPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

const AppShell = lazy(() => import('@/components/layout/AppShell').then((page) => ({ default: page.AppShell })))
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage').then((page) => ({ default: page.RegisterPage })))
const ProfessorCoursesPage = lazy(() => import('@/pages/professor/ProfessorCoursesPage').then((page) => ({ default: page.ProfessorCoursesPage })))
const ProfessorCoursePage = lazy(() => import('@/pages/professor/ProfessorCoursePage').then((page) => ({ default: page.ProfessorCoursePage })))
const ProfessorAssignmentPage = lazy(() => import('@/pages/professor/ProfessorAssignmentPage').then((page) => ({ default: page.ProfessorAssignmentPage })))
const StudentCoursesPage = lazy(() => import('@/pages/student/StudentCoursesPage').then((page) => ({ default: page.StudentCoursesPage })))
const StudentCoursePage = lazy(() => import('@/pages/student/StudentCoursePage').then((page) => ({ default: page.StudentCoursePage })))
const StudentAssignmentPage = lazy(() => import('@/pages/student/StudentAssignmentPage').then((page) => ({ default: page.StudentAssignmentPage })))

const router = createBrowserRouter([
  {
    errorElement: <ErrorPage />,
    children: [
      { path: '/', element: <HomeRedirect /> },
      {
        element: <PublicOnly />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/register', element: <RegisterPage /> },
        ],
      },
      {
        path: '/student',
        element: <RequireRole role="STUDENT" />,
        children: [
          {
            element: <AppShell />,
            children: [
              { index: true, element: <StudentCoursesPage /> },
              { path: 'courses/:courseId', element: <StudentCoursePage /> },
              { path: 'assignments/:id', element: <StudentAssignmentPage /> },
            ],
          },
        ],
      },
      {
        path: '/professor',
        element: <RequireRole role="ADMIN" />,
        children: [
          {
            element: <AppShell />,
            children: [
              { index: true, element: <ProfessorCoursesPage /> },
              { path: 'courses/:courseId', element: <ProfessorCoursePage /> },
              { path: 'assignments/:id', element: <ProfessorAssignmentPage /> },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

export function App() {
  return (
    <Suspense fallback={<Skeleton className="m-6 h-64" aria-label="Loading workspace" />}>
      <RouterProvider router={router} />
    </Suspense>
  )
}
