import { BookOpen, LayoutDashboard, Trophy, User } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';

const EMPLOYEE_NAV = [
  { label: 'Overview', to: '/employee', icon: LayoutDashboard, end: true },
  { label: 'Learning Hub', to: '/employee/learning', icon: BookOpen },
  { label: 'Skill Arena & Badges', to: '/employee/arena', icon: Trophy },
  { label: 'Profile & Settings', to: '/employee/profile', icon: User },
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
