import {
  Activity,
  Building2,
  ClipboardList,
  LayoutDashboard,
  PlusCircle,
  Settings,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';

const SUPERADMIN_NAV = [
  { label: 'Overview', to: '/superadmin', icon: LayoutDashboard, end: true },
  { label: 'Organizations', to: '/superadmin/organizations', icon: Building2 },
  {
    label: 'Create Organization',
    to: '/superadmin/organizations/new',
    icon: PlusCircle,
  },
  { label: 'Platform Activity', to: '/superadmin/activity', icon: Activity },
  { label: 'Audit Logs', to: '/superadmin/audit-logs', icon: ClipboardList },
  { label: 'Settings', to: '/superadmin/settings', icon: Settings },
];

export default function SuperadminShell({ title, breadcrumbs = [], children }) {
  return (
    <DashboardLayout
      title={title}
      breadcrumbs={breadcrumbs}
      navItems={SUPERADMIN_NAV}
    >
      {children}
    </DashboardLayout>
  );
}
