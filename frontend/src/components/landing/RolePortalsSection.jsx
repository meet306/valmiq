import { useState } from 'react';
import { BarChart3, CheckCircle2, GraduationCap, Shield } from 'lucide-react';

const ROLES = [
  {
    id: 'employee',
    label: 'Employee Learner',
    icon: GraduationCap,
    headline: 'A crystal-clear path from diagnostic gap to certified AI fluency.',
    summary:
      'No confusing menus or empty dashboards. New employees immediately know their exact next step—from the 18-minute Baseline Diagnostic to curated YouTube video courses and the employees-only Skill Arena.',
    photo: '/media/photos/learner_workspace_editorial.jpg',
    photoCaption: 'Distraction-free learning studio with real video briefings & hands-on typing checks',
    highlights: [
      'Guided 3-Step Home: Baseline -> Priority Video Courses -> Certification',
      'Curated YouTube briefings paired with live prompt & PII-redaction typing tests',
      'Verified 80%+ printable certificates (VLM-ID) & Gold Achievement Badges',
      'Employees-only XP leaderboard & 2-minute daily Skill Arena challenges',
    ],
  },
  {
    id: 'org_admin',
    label: 'Org Admin & L&D Leaders',
    icon: BarChart3,
    headline: 'Prove pre- vs. post-training ROI across every team and department.',
    summary:
      'Track true readiness instead of click-through attendance. See assessed score coverage vs. unassessed employees, inspect 8-skill department heatmaps, and delegate scoped Sub Admin permissions cleanly.',
    photo: '/media/photos/hero_team_editorial.jpg',
    photoCaption: 'Executive & department skill intelligence with CSV/JSON exports',
    highlights: [
      'True Assessed Velmiq Score cleanly separated from unassessed headcount',
      'Pre- vs. Post-Training ROI deltas per employee and department',
      'One-click 8-skill curriculum seeding + custom assessment & course authoring',
      'Granular Sub Admin delegation without privilege escalation risks',
    ],
  },
  {
    id: 'superadmin',
    label: 'Platform Superadmin',
    icon: Shield,
    headline: 'Enterprise multi-tenant isolation enforced right inside PostgreSQL.',
    summary:
      'Provision isolated organizations with auto-seeded curricula and verified 24-hour onboarding emails in one atomic flow, backed by immutable audit logs and PostgreSQL FORCE Row-Level Security.',
    photo: '/media/photos/privacy_security.jpg',
    photoCaption: 'Strict tenant isolation, Argon2id credentials & full security audit logs',
    highlights: [
      'Atomic organization onboarding + auto-seeded 8-course & 8-exam library',
      'PostgreSQL ENABLE + FORCE ROW LEVEL SECURITY across all 23 tenant tables',
      'HttpOnly cookie sessions, double-submit CSRF tokens & Brevo HTTPS invites',
      'Platform-wide activity audit trails & verified multi-factor reset controls',
    ],
  },
];

export default function RolePortalsSection() {
  const [selected, setSelected] = useState('employee');
  const active = ROLES.find((r) => r.id === selected) || ROLES[0];

  return (
    <section
      id="roles"
      className="reveal-section border-y border-slate-200/80 bg-white py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Multi-Role Architecture
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Built for employees, L&amp;D managers, and platform security.
            </h2>
          </div>

          <div className="inline-flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1">
            {ROLES.map((role) => {
              const Icon = role.icon;
              const isSelected = role.id === active.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelected(role.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4 text-blue-600" />
                  {role.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          key={active.id}
          className="animate-fade-up mt-10 grid grid-cols-1 items-center gap-8 rounded-2xl border border-slate-200 bg-slate-50/70 p-6 sm:p-8 lg:grid-cols-12"
        >
          <div className="space-y-5 lg:col-span-6">
            <h3 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {active.headline}
            </h3>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              {active.summary}
            </p>
            <ul className="space-y-3 pt-1">
              {active.highlights.map((pt) => (
                <li key={pt} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <img
                src={active.photo}
                alt={active.label}
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="border-t border-slate-100 bg-white px-4 py-3 text-xs font-medium text-slate-600">
                {active.photoCaption}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
