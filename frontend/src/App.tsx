import { createBrowserRouter, RouterProvider } from 'react-router'
import { HomeRedirect, PublicOnly, RequireRole } from '@/auth/guards'
import { AppShell } from '@/components/layout/AppShell'
import { LoginPage } from '@/pages/auth/LoginPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { AssignmentDetailPage } from '@/pages/professor/AssignmentDetailPage'
import { ProfessorAssignmentsPage } from '@/pages/professor/ProfessorAssignmentsPage'
import { ProfessorOverviewPage } from '@/pages/professor/ProfessorOverviewPage'
import { TrackingPage } from '@/pages/professor/TrackingPage'
import { GroupPage } from '@/pages/student/GroupPage'
import { StudentAssignmentsPage } from '@/pages/student/StudentAssignmentsPage'
import { StudentDashboardPage } from '@/pages/student/StudentDashboardPage'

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
  return <RouterProvider router={router} />
}
