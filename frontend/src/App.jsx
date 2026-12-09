import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider, getDashboardPathForRole, useAuth } from './context/AuthContext';
import AcceptInvitationPage from './pages/auth/AcceptInvitationPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import LoginPage from './pages/auth/LoginPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import LandingPage from './pages/public/LandingPage';
import EmployeeArenaPage from './pages/employee/EmployeeArenaPage';
import EmployeeAssessmentsPage from './pages/employee/EmployeeAssessmentsPage';
import EmployeeCertificatesPage from './pages/employee/EmployeeCertificatesPage';
import EmployeeCoursesPage from './pages/employee/EmployeeCoursesPage';
import EmployeeLeaderboardPage from './pages/employee/EmployeeLeaderboardPage';
import EmployeeOverviewPage from './pages/employee/EmployeeOverviewPage';
import EmployeeProfilePage from './pages/employee/EmployeeProfilePage';
import AddEmployeePage from './pages/organization-admin/AddEmployeePage';
import AddSubAdminPage from './pages/organization-admin/AddSubAdminPage';
import DepartmentsPage from './pages/organization-admin/DepartmentsPage';
import EmployeePerformanceDetailPage from './pages/organization-admin/EmployeePerformanceDetailPage';
import EmployeesPage from './pages/organization-admin/EmployeesPage';
import ExecutiveIntelligencePage from './pages/organization-admin/ExecutiveIntelligencePage';
import LearningManagementPage from './pages/organization-admin/LearningManagementPage';
import ManagePermissionsPage from './pages/organization-admin/ManagePermissionsPage';
import OrgAnalyticsPage from './pages/organization-admin/OrgAnalyticsPage';
import OrganizationDetailsPage from './pages/organization-admin/OrganizationDetailsPage';
import OrgAuditLogsPage from './pages/organization-admin/OrgAuditLogsPage';
import OrgOverviewPage from './pages/organization-admin/OrgOverviewPage';
import OrgSettingsPage from './pages/organization-admin/OrgSettingsPage';
import SubAdminsPage from './pages/organization-admin/SubAdminsPage';
import SubadminOverviewPage from './pages/subadmin/SubadminOverviewPage';
import CreateOrganizationPage from './pages/superadmin/CreateOrganizationPage';
import OrganizationDetailPage from './pages/superadmin/OrganizationDetailPage';
import OrganizationsListPage from './pages/superadmin/OrganizationsListPage';
import SuperadminAuditLogsPage from './pages/superadmin/SuperadminAuditLogsPage';
import SuperadminOverviewPage from './pages/superadmin/SuperadminOverviewPage';
import SuperadminSettingsPage from './pages/superadmin/SuperadminSettingsPage';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading Velmiq...
      </div>
    );
  }
  return (
    <Navigate
      to={user ? getDashboardPathForRole(user.role) : '/'}
      replace
    />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        {/* Public Auth Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/superadmin/login" element={<Navigate to="/login" replace />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/accept-invitation" element={<AcceptInvitationPage />} />

        {/* Superadmin Routes */}
        <Route
          path="/superadmin"
          element={
            <ProtectedRoute allowedRoles={['SUPERADMIN']}>
              <SuperadminOverviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/superadmin/organizations"
          element={
            <ProtectedRoute allowedRoles={['SUPERADMIN']}>
              <OrganizationsListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/superadmin/organizations/new"
          element={
            <ProtectedRoute allowedRoles={['SUPERADMIN']}>
              <CreateOrganizationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/superadmin/organizations/:id"
          element={
            <ProtectedRoute allowedRoles={['SUPERADMIN']}>
              <OrganizationDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/superadmin/activity"
          element={
            <ProtectedRoute allowedRoles={['SUPERADMIN']}>
              <SuperadminAuditLogsPage title="Platform Activity" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/superadmin/audit-logs"
          element={
            <ProtectedRoute allowedRoles={['SUPERADMIN']}>
              <SuperadminAuditLogsPage title="Audit Logs" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/superadmin/settings"
          element={
            <ProtectedRoute allowedRoles={['SUPERADMIN']}>
              <SuperadminSettingsPage />
            </ProtectedRoute>
          }
        />

        {/* Organization Admin Routes */}
        <Route
          path="/org"
          element={
            <ProtectedRoute allowedRoles={['ORGANIZATION_ADMIN']}>
              <OrgOverviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/org/analytics"
          element={
            <ProtectedRoute allowedRoles={['ORGANIZATION_ADMIN']}>
              <OrgAnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/org/executive"
          element={
            <ProtectedRoute allowedRoles={['ORGANIZATION_ADMIN']}>
              <ExecutiveIntelligencePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/org/learning"
          element={
            <ProtectedRoute allowedRoles={['ORGANIZATION_ADMIN']}>
              <LearningManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/org/employees/:id/performance"
          element={
            <ProtectedRoute allowedRoles={['ORGANIZATION_ADMIN']}>
              <EmployeePerformanceDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/org/employees"
          element={
            <ProtectedRoute allowedRoles={['ORGANIZATION_ADMIN']}>
              <EmployeesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/org/employees/new"
          element={
            <ProtectedRoute allowedRoles={['ORGANIZATION_ADMIN']}>
              <AddEmployeePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/org/subadmins"
          element={
            <ProtectedRoute allowedRoles={['ORGANIZATION_ADMIN']}>
              <SubAdminsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/org/subadmins/new"
          element={
            <ProtectedRoute allowedRoles={['ORGANIZATION_ADMIN']}>
              <AddSubAdminPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/org/subadmins/:id/permissions"
          element={
            <ProtectedRoute allowedRoles={['ORGANIZATION_ADMIN']}>
              <ManagePermissionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/org/departments"
          element={
            <ProtectedRoute allowedRoles={['ORGANIZATION_ADMIN']}>
              <DepartmentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/org/details"
          element={
            <ProtectedRoute allowedRoles={['ORGANIZATION_ADMIN']}>
              <OrganizationDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/org/audit-logs"
          element={
            <ProtectedRoute allowedRoles={['ORGANIZATION_ADMIN']}>
              <OrgAuditLogsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/org/settings"
          element={
            <ProtectedRoute allowedRoles={['ORGANIZATION_ADMIN']}>
              <OrgSettingsPage />
            </ProtectedRoute>
          }
        />

        {/* Sub Admin Routes (guarded by delegated granular permissions) */}
        <Route
          path="/subadmin"
          element={
            <ProtectedRoute allowedRoles={['SUB_ADMIN']}>
              <SubadminOverviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/subadmin/analytics"
          element={
            <ProtectedRoute
              allowedRoles={['SUB_ADMIN']}
              requiredPermissions={['reports.view']}
            >
              <OrgAnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/subadmin/executive"
          element={
            <ProtectedRoute
              allowedRoles={['SUB_ADMIN']}
              requiredPermissions={['reports.executive', 'reports.view']}
              requireAllPermissions={false}
            >
              <ExecutiveIntelligencePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/subadmin/learning"
          element={
            <ProtectedRoute
              allowedRoles={['SUB_ADMIN']}
              requiredPermissions={[
                'assessment.view',
                'assessment.assign',
                'assessment.manage',
                'training.view',
                'training.assign',
                'training.manage',
              ]}
              requireAllPermissions={false}
            >
              <LearningManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/subadmin/employees/:id/performance"
          element={
            <ProtectedRoute
              allowedRoles={['SUB_ADMIN']}
              requiredPermissions={['reports.view', 'employee.view']}
              requireAllPermissions={true}
            >
              <EmployeePerformanceDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/subadmin/employees"
          element={
            <ProtectedRoute
              allowedRoles={['SUB_ADMIN']}
              requiredPermissions={['employee.view']}
            >
              <EmployeesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/subadmin/employees/new"
          element={
            <ProtectedRoute
              allowedRoles={['SUB_ADMIN']}
              requiredPermissions={['employee.create']}
            >
              <AddEmployeePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/subadmin/subadmins"
          element={
            <ProtectedRoute
              allowedRoles={['SUB_ADMIN']}
              requiredPermissions={['subadmin.view']}
            >
              <SubAdminsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/subadmin/subadmins/new"
          element={
            <ProtectedRoute
              allowedRoles={['SUB_ADMIN']}
              requiredPermissions={['subadmin.create']}
            >
              <AddSubAdminPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/subadmin/subadmins/:id/permissions"
          element={
            <ProtectedRoute
              allowedRoles={['SUB_ADMIN']}
              requiredPermissions={['subadmin.update']}
            >
              <ManagePermissionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/subadmin/departments"
          element={
            <ProtectedRoute
              allowedRoles={['SUB_ADMIN']}
              requiredPermissions={[
                'department.view',
                'department.create',
                'department.update',
                'department.delete',
              ]}
              requireAllPermissions={false}
            >
              <DepartmentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/subadmin/details"
          element={
            <ProtectedRoute
              allowedRoles={['SUB_ADMIN']}
              requiredPermissions={['organization.view', 'organization.update']}
              requireAllPermissions={false}
            >
              <OrganizationDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/subadmin/settings"
          element={
            <ProtectedRoute allowedRoles={['SUB_ADMIN']}>
              <OrgSettingsPage />
            </ProtectedRoute>
          }
        />

        {/* Employee Routes */}
        <Route
          path="/employee"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <EmployeeOverviewPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/assessments"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <EmployeeAssessmentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/courses"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <EmployeeCoursesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/learning"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <Navigate to="/employee/courses" replace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/certificates"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <EmployeeCertificatesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/arena"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <EmployeeArenaPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/leaderboard"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <EmployeeLeaderboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/profile"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <EmployeeProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/settings"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <Navigate to="/employee/profile" replace />
            </ProtectedRoute>
          }
        />
        <Route
          path="/employee/change-password"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <Navigate to="/employee/profile" replace />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </AuthProvider>
  );
}
