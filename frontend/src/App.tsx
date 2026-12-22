import { Suspense, lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import ProtectedAppLayout from './app/(app)/layout'
import AuthCallbackPage from './app/(public)/auth/callback/page'
import ContactAdminPage from './app/(public)/contact-admin/page'
import LoginPage from './app/(public)/login/page'
import LandingPage from './app/(public)/page'
import NotFoundPage from './app/not-found'

const PublicSubmissionPage = lazy(
  () => import('./app/(public)/public/submissions/[id]/page'),
)

const DashboardPage = lazy(() => import('./app/(app)/dashboard/page'))
const SubmissionsPage = lazy(() => import('./app/(app)/submissions/page'))
const NewSubmissionPage = lazy(() => import('./app/(app)/submissions/new/page'))
const SubmissionDetailPage = lazy(
  () => import('./app/(app)/submissions/[id]/page'),
)
const ReviewPage = lazy(() => import('./app/(app)/review/page'))
const DepartmentsPage = lazy(() => import('./app/(app)/departments/page'))
const DepartmentDetailPage = lazy(
  () => import('./app/(app)/departments/[id]/page'),
)
const CategoriesPage = lazy(() => import('./app/(app)/master/categories/page'))
const CategoryDetailPage = lazy(
  () => import('./app/(app)/master/categories/[id]/page'),
)
const RequirementsPage = lazy(
  () => import('./app/(app)/master/requirements/page'),
)
const RequirementDetailPage = lazy(
  () => import('./app/(app)/master/requirements/[id]/page'),
)
const PeriodsPage = lazy(() => import('./app/(app)/master/periods/page'))
const FrequenciesPage = lazy(() => import('./app/(app)/master/frequencies/page'))
const ScoringPage = lazy(() => import('./app/(app)/scoring/page'))
const ProgramsPage = lazy(() => import('./app/(app)/programs/page'))
const CoveragePage = lazy(() => import('./app/(app)/coverage/page'))
const AccountsPage = lazy(() => import('./app/(app)/accounts/page'))
const ProfilePage = lazy(() => import('./app/(app)/profile/page'))
const NotificationsPage = lazy(() => import('./app/(app)/notifications/page'))
const AuditPage = lazy(() => import('./app/(app)/audit/page'))

function RouteFallback() {
  return (
    <div className="flex min-h-[240px] items-center justify-center">
      <div className="flex items-center gap-2.5 text-[13px] text-ink-muted">
        <span
          aria-hidden="true"
          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-brand-action border-t-transparent"
        />
        <span>Memuat halaman...</span>
      </div>
    </div>
  )
}

export function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/contact-admin" element={<ContactAdminPage />} />
        <Route
          path="/public/submissions/:id"
          element={<PublicSubmissionPage />}
        />

        <Route element={<ProtectedAppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/submissions" element={<SubmissionsPage />} />
          <Route path="/submissions/new" element={<NewSubmissionPage />} />
          <Route path="/submissions/:id" element={<SubmissionDetailPage />} />
          <Route path="/review" element={<ReviewPage />} />
          <Route path="/departments" element={<DepartmentsPage />} />
          <Route path="/departments/:id" element={<DepartmentDetailPage />} />
          <Route path="/master/categories" element={<CategoriesPage />} />
          <Route
            path="/master/categories/:id"
            element={<CategoryDetailPage />}
          />
          <Route path="/master/requirements" element={<RequirementsPage />} />
          <Route
            path="/master/requirements/:id"
            element={<RequirementDetailPage />}
          />
          <Route path="/master/periods" element={<PeriodsPage />} />
          <Route path="/master/frequencies" element={<FrequenciesPage />} />
          <Route path="/scoring" element={<ScoringPage />} />
          <Route path="/programs" element={<ProgramsPage />} />
          <Route path="/coverage" element={<CoveragePage />} />
          <Route path="/accounts" element={<AccountsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/audit" element={<AuditPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}

export default App
