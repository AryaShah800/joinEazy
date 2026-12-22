import { lazy, Suspense } from 'react'
import { Skeleton } from '@/components/ui/misc'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { HomeRedirect, PublicOnly, RequireRole } from '@/auth/guards'
import { LoginPage } from '@/pages/auth/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

const AppShell = lazy(() => import('@/components/layout/AppShell').then((page) => ({ default: page.AppShell })))
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage').then((page) => ({ default: page.RegisterPage })))
const AssignmentDetailPage = lazy(() => import('@/pages/professor/AssignmentDetailPage').then((page) => ({ default: page.AssignmentDetailPage })))
const ProfessorAssignmentsPage = lazy(() => import('@/pages/professor/ProfessorAssignmentsPage').then((page) => ({ default: page.ProfessorAssignmentsPage })))
const ProfessorOverviewPage = lazy(() => import('@/pages/professor/ProfessorOverviewPage').then((page) => ({ default: page.ProfessorOverviewPage })))
const TrackingPage = lazy(() => import('@/pages/professor/TrackingPage').then((page) => ({ default: page.TrackingPage })))
const GroupPage = lazy(() => import('@/pages/student/GroupPage').then((page) => ({ default: page.GroupPage })))
const StudentAssignmentsPage = lazy(() => import('@/pages/student/StudentAssignmentsPage').then((page) => ({ default: page.StudentAssignmentsPage })))
const StudentDashboardPage = lazy(() => import('@/pages/student/StudentDashboardPage').then((page) => ({ default: page.StudentDashboardPage })))

const router = createBrowserRouter([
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
          { index: true, element: <StudentDashboardPage /> },
          { path: 'assignments', element: <StudentAssignmentsPage /> },
          { path: 'group', element: <GroupPage /> },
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
          { index: true, element: <ProfessorOverviewPage /> },
          { path: 'assignments', element: <ProfessorAssignmentsPage /> },
          { path: 'assignments/:id', element: <AssignmentDetailPage /> },
          { path: 'tracking', element: <TrackingPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])

export function App() {
  return (
    <Suspense fallback={<Skeleton className="m-6 h-64" aria-label="Loading workspace" />}>
      <RouterProvider router={router} />
    </Suspense>
  )
}
