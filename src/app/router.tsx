import { Navigate, Route, Routes } from 'react-router-dom';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterCompanyPage } from '@/features/auth/RegisterCompanyPage';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AppLayout } from '@/app/layout/AppLayout';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { EmployeesPage } from '@/features/employees/EmployeesPage';
import { LeavePage } from '@/features/leave/LeavePage';
import { AttendancePage } from '@/features/attendance/AttendancePage';
import { PayrollPage } from '@/features/payroll/PayrollPage';
import { RecruitmentPage } from '@/features/recruitment/RecruitmentPage';
import { PerformancePage } from '@/features/performance/PerformancePage';
import { ExpensePage } from '@/features/expense/ExpensePage';
import { AssetPage } from '@/features/asset/AssetPage';
import { HelpdeskPage } from '@/features/helpdesk/HelpdeskPage';
import { BillingPage } from '@/features/billing/BillingPage';
import { PlatformDashboardPage } from '@/features/platform/PlatformDashboardPage';
import { PlatformCompaniesPage } from '@/features/platform/PlatformCompaniesPage';
import { PlatformBillingPage } from '@/features/platform/PlatformBillingPage';
import { PlatformSupportPage } from '@/features/platform/PlatformSupportPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { ProfilePage } from '@/features/profile/ProfilePage';
import { RolesAccessPage } from '@/features/rbac/RolesAccessPage';

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterCompanyPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<DashboardPage />} />
        <Route path="/employees" element={<EmployeesPage />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/leave" element={<LeavePage />} />
        <Route path="/payroll" element={<PayrollPage />} />
        <Route path="/recruitment" element={<RecruitmentPage />} />
        <Route path="/performance" element={<PerformancePage />} />
        <Route path="/expense" element={<ExpensePage />} />
        <Route path="/assets" element={<AssetPage />} />
        <Route path="/helpdesk" element={<HelpdeskPage />} />
        <Route path="/billing" element={<BillingPage />} />
        <Route path="/platform" element={<PlatformDashboardPage />} />
        <Route path="/platform/companies" element={<PlatformCompaniesPage />} />
        <Route path="/platform/billing" element={<PlatformBillingPage />} />
        <Route path="/platform/support" element={<PlatformSupportPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/roles-access" element={<RolesAccessPage />} />
        <Route path="/security" element={<Navigate to="/profile" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
