import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import VelmiqLogo from '../../components/VelmiqLogo';
import CompetencyMatrixSection from '../../components/landing/CompetencyMatrixSection';
import DiagnosticSimulatorSection from '../../components/landing/DiagnosticSimulatorSection';
import HeroWorkbench from '../../components/landing/HeroWorkbench';
import RolePortalsSection from '../../components/landing/RolePortalsSection';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext';

const TICKER_SKILLS = [
  'Writing Clear Prompts',
  'Keeping Data Private',
  'Spotting AI Mistakes',
  'Safe AI Workflows',
  'Fair & Safe AI Use',
  'Reading Data & Numbers',
  'Using AI in Your Role',
  'Clear Team Sharing',
];

const PROBLEMS = [
  {
    num: '01',
    problem: 'Sharing Private Company Data',
    detail:
      'Staff sometimes paste customer names, passwords, or private company files directly into public AI tools.',
    solution: 'Practice hiding sensitive data in real sample logs before sending prompts.',
  },
  {
    num: '02',
    problem: 'Trusting Wrong AI Answers',
    detail:
      'AI tools can sound confident while inventing fake links, wrong numbers, or false summaries.',
    solution: 'Hands-on review checks teach employees to spot mistakes before sharing work.',
  },
  {
    num: '03',
    problem: 'Boring Courses Nobody Remembers',
    detail:
      'Long slide courses get skipped through fast, leaving employees no better at using AI on the job.',
    solution: 'Short YouTube videos paired with real typing exercises instead of just slides.',
  },
  {
    num: '04',
    problem: 'No Proof of Team Progress',
    detail:
      'Managers buy AI subscriptions for teams without knowing who can use them safely and well.',
    solution: 'Track team scores before training, after training, and who passed 80%+ exams.',
  },
];

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Take the 18-Minute Check',
    desc: 'New employees sign in via email invite and start one short baseline check across 8 everyday AI skills.',
  },
  {
    step: '02',
    title: 'See Exact Skill Gaps',
    desc: 'Any skill scoring below 80% is highlighted clearly so each person knows exactly what to improve.',
  },
  {
    step: '03',
    title: 'Watch Videos & Practice',
    desc: 'Learners watch short YouTube lessons and complete real typing and safety checks.',
  },
  {
    step: '04',
    title: 'Earn 80% Certificate',
    desc: 'Pass the matching skill exam at 80% or higher to unlock a printable certificate and achievement badges.',
  },
];

const SECURITY_PILLARS = [
  {
    title: 'Private Company Workspaces',
    desc: 'Each company is strictly isolated in PostgreSQL so teams never see data from another organization.',
  },
  {
    title: 'Safe Sign-In & Sessions',
    desc: 'Strong password hashing, secure cookies, and 24-hour single-use email activation links.',
  },
  {
    title: 'Custom Team Permissions',
    desc: 'Organization admins choose exactly which tools Sub Admins can open for their department.',
  },
  {
    title: 'Real Proof Before Badges',
    desc: 'Certificates and gold achievement badges unlock only after passing 80%+ hands-on exams.',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const dashboardHref = user ? getDashboardPathForRole(user.role) : '/login';

  useEffect(() => {
    const sections = document.querySelectorAll('.reveal-section');
    if (!('IntersectionObserver' in window)) {
      sections.forEach((el) => el.classList.add('is-visible'));
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="flex w-full items-center justify-between px-5 py-3.5 sm:px-8 lg:px-12 xl:px-16">
          <Link to="/">
            <VelmiqLogo size={34} />
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#why-velmiq" className="transition hover:text-slate-900">
              Problems We Solve
            </a>
            <a href="#how-it-works" className="transition hover:text-slate-900">
              How It Works
            </a>
            <a href="#try-demo" className="transition hover:text-slate-900">
              Try Sample Test
            </a>
            <a href="#skills" className="transition hover:text-slate-900">
              8 Skills
            </a>
            <a href="#roles" className="transition hover:text-slate-900">
              Who It&apos;s For
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to={dashboardHref}
              className="hidden items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-600 sm:inline-flex"
            >
              {user ? 'Open Dashboard' : 'Sign In'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-5 py-4 md:hidden">
            <nav className="flex flex-col gap-3 text-sm font-medium text-slate-700">
              <a
                href="#why-velmiq"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-blue-600"
              >
                Problems We Solve
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-blue-600"
              >
                How It Works
              </a>
              <a
                href="#try-demo"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-blue-600"
              >
                Try Sample Test
              </a>
              <a
                href="#skills"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-blue-600"
              >
                8 Skills
              </a>
              <a
                href="#roles"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-blue-600"
              >
                Who It&apos;s For
              </a>
              <Link
                to={dashboardHref}
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
              >
                {user ? 'Open Dashboard' : 'Sign In'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </nav>
          </div>
        )}
      </header>

      {/* HERO SECTION */}
      <section className="bg-white bg-architectural-grid pb-16 pt-12 sm:pb-24 sm:pt-16">
        <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="animate-fade-up space-y-6 lg:col-span-5">
              <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                AI Skill Testing &amp; Training for Teams
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:leading-[1.12]">
                See how well your team uses AI — and help them get better.
              </h1>

              <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
                Many teams use AI every day, yet still leak private data, miss wrong answers, or write weak prompts. Velmiq gives each employee a quick 18-minute skill check, shows what to improve, and certifies them with short video lessons and hands-on practice.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to={dashboardHref}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                  {user ? 'Go to Dashboard' : 'Sign In'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#try-demo"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50"
                >
                  Try a Quick Test
                </a>
              </div>

              <div className="grid grid-cols-2 gap-6 border-t border-slate-200 pt-5">
                <div>
                  <div className="text-sm font-bold text-slate-900">18-Minute Check</div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    Finds real skill gaps right away
                  </div>
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">80% Certificate Gate</div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    Clear before &amp; after scores
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <HeroWorkbench />
            </div>
          </div>
        </div>
      </section>

      {/* SKILL TICKER */}
      <div className="overflow-hidden border-y border-slate-200 bg-slate-100/80 py-3.5">
        <div className="animate-marquee gap-4">
          {[...TICKER_SKILLS, ...TICKER_SKILLS].map((skill, index) => (
            <span
              key={`${skill}-${index}`}
              className="whitespace-nowrap rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

      {/* EDITORIAL PHOTO + WHAT YOU GET */}
      <section className="reveal-section py-16 sm:py-20">
        <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16">
          <div className="grid grid-cols-1 items-center gap-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border border-slate-200 lg:col-span-6">
              <img
                src="/media/photos/hero_team_editorial.jpg"
                alt="Team reviewing AI readiness metrics together"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>

            <div className="space-y-4 lg:col-span-6">
              <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                What Your Team Gets
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Stop guessing who knows how to use AI safely at work.
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                Most companies cannot answer two simple questions: <em>&quot;Which teams can use AI safely right now?&quot;</em> and <em>&quot;Did our training actually help?&quot;</em> Velmiq answers both clearly with real tests, short video lessons, and team scorecards.
              </p>

              <div className="grid grid-cols-3 gap-4 border-t border-slate-100 pt-5">
                <div>
                  <div className="text-2xl font-extrabold tabular-nums text-slate-900">8</div>
                  <div className="text-xs text-slate-500">Workplace AI Skills</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold tabular-nums text-slate-900">16</div>
                  <div className="text-xs text-slate-500">Starter Check Tasks</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold tabular-nums text-blue-600">80%+</div>
                  <div className="text-xs text-slate-500">Certificate Pass Goal</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROBLEMS SOLVED */}
      <section id="why-velmiq" className="reveal-section pb-16 pt-4 sm:pb-24">
        <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16">
          <div className="max-w-2xl">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Problems We Solve
            </div>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Why normal training courses do not work for AI.
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every part of Velmiq is built to fix real mistakes teams make with AI every day.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {PROBLEMS.map((item) => (
              <div
                key={item.problem}
                className="rounded-2xl border border-slate-200 bg-white p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
              >
                <div className="flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 font-display text-xs font-extrabold text-white">
                    {item.num}
                  </span>
                  <div className="space-y-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{item.problem}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">
                        {item.detail}
                      </p>
                    </div>

                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5 text-xs font-medium text-emerald-950">
                      <span className="font-bold text-emerald-700">How Velmiq helps: </span>
                      {item.solution}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section
        id="how-it-works"
        className="reveal-section border-t border-slate-200 bg-slate-100/70 py-16 sm:py-20"
      >
        <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16">
          <div className="max-w-2xl">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
              How It Works
            </div>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Four simple steps from sign-in to certificate.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {JOURNEY_STEPS.map((st) => (
              <div
                key={st.step}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:border-blue-300 hover:shadow-sm"
              >
                <div>
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 font-display text-xs font-extrabold text-white">
                    {st.step}
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">{st.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{st.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <DiagnosticSimulatorSection />
      <CompetencyMatrixSection />
      <RolePortalsSection />

      {/* SECURITY SUMMARY */}
      <section id="security" className="reveal-section py-16 sm:py-20">
        <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16">
          <div className="max-w-2xl">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Built Safely
            </div>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Private workspaces designed for real companies.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SECURITY_PILLARS.map((pillar) => (
              <div
                key={pillar.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-slate-300"
              >
                <h3 className="text-sm font-bold text-slate-900">{pillar.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {pillar.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="reveal-section pb-16 sm:pb-24">
        <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16">
          <div className="flex flex-col items-start justify-between gap-8 rounded-3xl bg-slate-900 px-6 py-12 text-white sm:px-12 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-blue-300">
                Get Started
              </div>
              <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                Ready to check your team&apos;s AI skills?
              </h2>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                Sign in with your company account or email invitation link to take the 18-minute baseline test and start earning skill certificates.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to={dashboardHref}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-blue-500"
              >
                {user ? 'Open Dashboard' : 'Sign In Now'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#skills"
                className="rounded-xl border border-slate-700 bg-slate-800 px-5 py-3.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-700"
              >
                See All 8 Skills
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 bg-white py-10">
        <div className="flex w-full flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-center sm:px-8 lg:px-12 xl:px-16">
          <VelmiqLogo
            size={30}
            subtitle="AI Skill Testing, Training & Certification"
          />

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
            <a href="#why-velmiq" className="hover:text-slate-900">
              Problems We Solve
            </a>
            <a href="#how-it-works" className="hover:text-slate-900">
              How It Works
            </a>
            <a href="#skills" className="hover:text-slate-900">
              8 Skills
            </a>
            <a href="#roles" className="hover:text-slate-900">
              Who It&apos;s For
            </a>
            <Link to="/login" className="font-bold text-blue-600 hover:text-blue-700">
              Sign In →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
