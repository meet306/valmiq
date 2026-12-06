import { BookOpen, KeyRound, LayoutDashboard, Settings, Trophy, User } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';

const EMPLOYEE_NAV = [
  { label: 'Overview', to: '/employee', icon: LayoutDashboard, end: true },
  { label: 'Learning Hub', to: '/employee/learning', icon: BookOpen },
  { label: 'Skill Arena & Badges', to: '/employee/arena', icon: Trophy },
  { label: 'My Profile', to: '/employee/profile', icon: User },
  { label: 'Account Settings', to: '/employee/settings', icon: Settings },
  { label: 'Change Password', to: '/employee/change-password', icon: KeyRound },
];

export default function EmployeeShell({ title, breadcrumbs = [], children }) {
  return (
    <DashboardLayout
      title={title}
      breadcrumbs={breadcrumbs}
      navItems={EMPLOYEE_NAV}
    >
      {children}
    </DashboardLayout>
  );
}
