import {
  Award,
  BookOpen,
  ClipboardCheck,
  Gamepad2,
  Home,
  Trophy,
  User,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';

const EMPLOYEE_NAV = [
  { type: 'section', label: 'Start Here' },
  { label: 'Overview', to: '/employee', icon: Home, end: true },

  { type: 'section', label: 'Learning Path' },
  { label: 'Baseline & Exams', to: '/employee/assessments', icon: ClipboardCheck, badge: 'Step 1' },
  { label: 'Video Courses', to: '/employee/courses', icon: BookOpen, badge: 'Step 2' },
  { label: 'Certificates & Badges', to: '/employee/certificates', icon: Award, badge: '80%+' },

  { type: 'section', label: 'Practice & Rank' },
  { label: 'Skill Arena', to: '/employee/arena', icon: Gamepad2 },
  { label: 'Team Leaderboard', to: '/employee/leaderboard', icon: Trophy },

  { type: 'section', label: 'Account' },
  { label: 'Profile & Settings', to: '/employee/profile', icon: User },
];

export default function EmployeeShell({
  title,
  breadcrumbs = [],
  headerRight = null,
  children,
}) {
  return (
    <DashboardLayout
      title={title}
      breadcrumbs={breadcrumbs}
      navItems={EMPLOYEE_NAV}
      headerRight={headerRight}
    >
      {children}
    </DashboardLayout>
  );
}
