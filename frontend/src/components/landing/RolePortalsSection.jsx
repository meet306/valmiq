import { useState } from 'react';
import { Check } from 'lucide-react';

const ROLES = [
  {
    id: 'employee',
    label: 'For Employees',
    headline: 'A clear, guided path—no guessing what to do next.',
    summary:
      'Every learner opens Velmiq and immediately sees their next step: take the 18-minute baseline check, watch short YouTube lessons for skills under 80%, pass the skill test, and earn certificates.',
    photo: '/media/photos/learner_workspace_editorial.jpg',
    photoCaption: 'Clean study workspace with video briefings and practical checklists',
    highlights: [
      'Simple 3-step home page showing exactly what to do next',
      'Short YouTube lessons paired with real writing & safety tests',
      'Printable certificates and badges once you score 80% or higher',
      'Friendly team leaderboard and 2-minute practice games in Skill Arena',
    ],
  },
  {
    id: 'org_admin',
    label: 'For Managers & HR',
    headline: 'See real team skill progress before and after training.',
    summary:
      'Stop tracking who merely clicked "Next" on slides. Managers see real skill scores by department, assign courses, and compare pre-training vs. post-training improvement.',
    photo: '/media/photos/hero_team_editorial.jpg',
    photoCaption: 'Department readiness charts and before/after score reports',
    highlights: [
      'Live average scores across your entire organization and departments',
      'Clear before-and-after training growth reports',
      'All 8 starter courses ready in one click, plus custom course builder',
      'Invite staff by email and delegate selected admin tools to team leads',
    ],
  },
  {
    id: 'superadmin',
    label: 'For Platform Owners',
    headline: 'Keep every company completely private and secure.',
    summary:
      'Set up new company workspaces in seconds with strict data separation, automatic email invites, and full activity logs across the platform.',
    photo: '/media/photos/privacy_security.jpg',
    photoCaption: 'Strong database privacy keeping each company separate',
    highlights: [
      'Create new organizations with starter courses ready automatically',
      'Company records stay strictly separated inside PostgreSQL',
      'Safe password storage and 24-hour single-use invite links',
      'Full activity logs for every login, invite, and setting change',
    ],
  },
];

export default function RolePortalsSection() {
  const [selected, setSelected] = useState('employee');
  const active = ROLES.find((r) => r.id === selected) || ROLES[0];

  return (
    <section
      id="roles"
      className="reveal-section border-y border-slate-200 bg-white py-16 sm:py-24"
    >
      <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Built For Everyone
            </div>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Tailored views for learners, managers, and admins.
            </h2>
          </div>

          <div className="inline-flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1">
            {ROLES.map((role) => {
              const isSelected = role.id === active.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => setSelected(role.id)}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {role.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          key={active.id}
          className="animate-fade-up mt-10 grid grid-cols-1 items-center gap-10 rounded-2xl border border-slate-200 bg-slate-50/80 p-6 sm:p-10 lg:grid-cols-12"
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
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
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
