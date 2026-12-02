import { Navigate, Route, Routes } from 'react-router-dom';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterCompanyPage } from '@/features/auth/RegisterCompanyPage';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { RoleRoute } from '@/components/RoleRoute';
import { AppLayout } from '@/app/layout/AppLayout';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { EmployeesPage } from '@/features/employees/EmployeesPage';
import { DocumentsPage } from '@/features/employees/DocumentsPage';
import { DepartmentsPage } from '@/features/employees/DepartmentsPage';
import { MyTeamPage } from '@/features/org/MyTeamPage';
import { LeavePage } from '@/features/leave/LeavePage';
import { AttendancePage } from '@/features/attendance/AttendancePage';
import { PayrollPage } from '@/features/payroll/PayrollPage';
import { RecruitmentPage } from '@/features/recruitment/RecruitmentPage';
import { ReferPage } from '@/features/recruitment/ReferPage';
import { ComingSoonPage } from '@/components/ComingSoonPage';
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
        <Route
          path="/departments"
          element={
            <RoleRoute roles={['COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE', 'RECRUITER']}>
              <DepartmentsPage />
            </RoleRoute>
          }
        />
        <Route path="/my-team" element={<MyTeamPage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/leave" element={<LeavePage />} />
        <Route path="/payroll" element={<PayrollPage />} />
        <Route
          path="/recruitment"
          element={
            <RoleRoute roles={['COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE', 'RECRUITER']}>
              <RecruitmentPage />
            </RoleRoute>
          }
        />
        <Route path="/refer" element={<ReferPage />} />
        <Route path="/performance" element={<ComingSoonPage title="Performance" />} />
        <Route path="/expense" element={<ExpensePage />} />
        <Route path="/assets" element={<AssetPage />} />
        <Route path="/helpdesk" element={<HelpdeskPage />} />
        <Route
          path="/billing"
          element={
            <RoleRoute roles={['COMPANY_ADMIN', 'FINANCE_MANAGER']}>
              <BillingPage />
            </RoleRoute>
          }
        />
        <Route path="/platform" element={<RoleRoute roles={['SUPER_ADMIN']}><PlatformDashboardPage /></RoleRoute>} />
        <Route path="/platform/companies" element={<RoleRoute roles={['SUPER_ADMIN']}><PlatformCompaniesPage /></RoleRoute>} />
        <Route path="/platform/billing" element={<RoleRoute roles={['SUPER_ADMIN']}><PlatformBillingPage /></RoleRoute>} />
        <Route path="/platform/support" element={<RoleRoute roles={['SUPER_ADMIN']}><PlatformSupportPage /></RoleRoute>} />
        <Route
          path="/reports"
          element={
            <RoleRoute roles={['COMPANY_ADMIN', 'HR_MANAGER', 'HR_EXECUTIVE', 'FINANCE_MANAGER', 'DEPARTMENT_MANAGER']}>
              <ReportsPage />
            </RoleRoute>
          }
        />
        <Route path="/profile" element={<ProfilePage />} />
        <Route
          path="/roles-access"
          element={
            <RoleRoute roles={['COMPANY_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER', 'TEAM_LEADER']}>
              <RolesAccessPage />
            </RoleRoute>
          }
        />
        <Route path="/security" element={<Navigate to="/profile" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
