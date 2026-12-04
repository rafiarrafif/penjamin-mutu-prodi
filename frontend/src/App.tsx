import { Route, Routes } from 'react-router-dom'
import ProtectedAppLayout from './app/(app)/layout'
import AccountsPage from './app/(app)/accounts/page'
import DashboardPage from './app/(app)/dashboard/page'
import DepartmentsPage from './app/(app)/departments/page'
import DepartmentDetailPage from './app/(app)/departments/[id]/page'
import CategoriesPage from './app/(app)/master/categories/page'
import CategoryDetailPage from './app/(app)/master/categories/[id]/page'
import FrequenciesPage from './app/(app)/master/frequencies/page'
import PeriodsPage from './app/(app)/master/periods/page'
import RequirementsPage from './app/(app)/master/requirements/page'
import RequirementDetailPage from './app/(app)/master/requirements/[id]/page'
import ProfilePage from './app/(app)/profile/page'
import ReviewPage from './app/(app)/review/page'
import SubmissionsPage from './app/(app)/submissions/page'
import NewSubmissionPage from './app/(app)/submissions/new/page'
import SubmissionDetailPage from './app/(app)/submissions/[id]/page'
import AuthCallbackPage from './app/(public)/auth/callback/page'
import ContactAdminPage from './app/(public)/contact-admin/page'
import LoginPage from './app/(public)/login/page'
import LandingPage from './app/(public)/page'
import NotFoundPage from './app/not-found'

export function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
      <Route path="/contact-admin" element={<ContactAdminPage />} />

      <Route element={<ProtectedAppLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/submissions" element={<SubmissionsPage />} />
        <Route path="/submissions/new" element={<NewSubmissionPage />} />
        <Route path="/submissions/:id" element={<SubmissionDetailPage />} />
        <Route path="/review" element={<ReviewPage />} />
        <Route path="/departments" element={<DepartmentsPage />} />
        <Route path="/departments/:id" element={<DepartmentDetailPage />} />
        <Route path="/master/categories" element={<CategoriesPage />} />
        <Route path="/master/categories/:id" element={<CategoryDetailPage />} />
        <Route path="/master/requirements" element={<RequirementsPage />} />
        <Route path="/master/requirements/:id" element={<RequirementDetailPage />} />
        <Route path="/master/periods" element={<PeriodsPage />} />
        <Route path="/master/frequencies" element={<FrequenciesPage />} />
        <Route path="/accounts" element={<AccountsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

export default App
