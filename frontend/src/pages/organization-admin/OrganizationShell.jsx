import {
  BarChart3,
  BookOpen,
  Building2,
  ClipboardList,
  FolderTree,
  LayoutDashboard,
  LineChart,
  Settings,
  Shield,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../layouts/DashboardLayout';

export default function OrganizationShell({ title, breadcrumbs = [], children }) {
  const { user, hasPermission, hasAnyPermission } = useAuth();
  const isOrgAdmin = user?.role === 'ORGANIZATION_ADMIN';
  const basePath = isOrgAdmin ? '/org' : '/subadmin';

  const navItems = [
    { label: 'Overview', to: basePath, icon: LayoutDashboard, end: true },
  ];

  if (isOrgAdmin || hasPermission('reports.view')) {
    navItems.push({
      label: 'Analytics & Reports',
      to: `${basePath}/analytics`,
      icon: BarChart3,
    });
  }
  if (isOrgAdmin || hasAnyPermission(['reports.executive', 'reports.view'])) {
    navItems.push({
      label: 'Executive Intelligence',
      to: `${basePath}/executive`,
      icon: LineChart,
    });
  }
  if (
    isOrgAdmin ||
    hasAnyPermission([
      'assessment.view',
      'assessment.assign',
      'assessment.manage',
      'training.view',
      'training.assign',
      'training.manage',
    ])
  ) {
    navItems.push({
      label: 'Assessments & Training',
      to: `${basePath}/learning`,
      icon: BookOpen,
    });
  }

  if (isOrgAdmin || hasPermission('employee.view')) {
    navItems.push({
      label: 'Employees',
      to: `${basePath}/employees`,
      icon: Users,
    });
  }
  if (isOrgAdmin || hasPermission('employee.create')) {
    navItems.push({
      label: 'Add Employee',
      to: `${basePath}/employees/new`,
      icon: UserPlus,
    });
  }
  if (isOrgAdmin || hasPermission('subadmin.view')) {
    navItems.push({
      label: 'Sub Admins',
      to: `${basePath}/subadmins`,
      icon: Shield,
    });
  }
  if (isOrgAdmin || hasPermission('subadmin.create')) {
    navItems.push({
      label: 'Add Sub Admin',
      to: `${basePath}/subadmins/new`,
      icon: UserPlus,
    });
  }
  if (
    isOrgAdmin ||
    hasAnyPermission([
      'department.view',
      'department.create',
      'department.update',
      'department.delete',
    ])
  ) {
    navItems.push({
      label: 'Departments',
      to: `${basePath}/departments`,
      icon: FolderTree,
    });
  }
  if (isOrgAdmin || hasAnyPermission(['organization.view', 'organization.update'])) {
    navItems.push({
      label: 'Organization Details',
      to: `${basePath}/details`,
      icon: Building2,
    });
  }
  if (isOrgAdmin) {
    navItems.push({
      label: 'Audit Logs',
      to: `${basePath}/audit-logs`,
      icon: ClipboardList,
    });
  }

  navItems.push({
    label: 'Settings',
    to: `${basePath}/settings`,
    icon: Settings,
  });

  return (
    <DashboardLayout
      title={title}
      breadcrumbs={breadcrumbs}
      navItems={navItems}
    >
      {children}
    </DashboardLayout>
  );
}
