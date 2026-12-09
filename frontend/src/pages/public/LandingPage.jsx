import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  Database,
  Eye,
  KeyRound,
  Lock,
  Menu,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Video,
  X,
} from 'lucide-react';
import CompetencyMatrixSection from '../../components/landing/CompetencyMatrixSection';
import DiagnosticSimulatorSection from '../../components/landing/DiagnosticSimulatorSection';
import HeroWorkbench from '../../components/landing/HeroWorkbench';
import RolePortalsSection from '../../components/landing/RolePortalsSection';
import { getDashboardPathForRole, useAuth } from '../../context/AuthContext';

const TICKER_SKILLS = [
  'Prompt Engineering',
  'Privacy & Security',
  'Critical Verification',
  'Workflow Automation',
  'AI Ethics & Safety',
  'Data Literacy',
  'Domain Application',
  'Collaboration & Communication',
];

const PROBLEMS = [
  {
    icon: ShieldAlert,
    problem: 'Unredacted Secrets & PII Leaks',
    detail:
      'Employees paste customer emails, internal financials, and API keys directly into AI prompts without redaction habits.',
    solution:
      'Hands-on log sanitization & typing challenges enforce strict zero-leak hygiene.',
  },
  {
    icon: Eye,
    problem: 'Unverified AI Hallucinations',
    detail:
      'Teams ship fabricated citations, faulty math, and confident falsehoods straight into code and client reports.',
    solution:
      'Real document-grounding audits train employees to inspect sources before trusting outputs.',
  },
  {
    icon: Video,
    problem: 'Passive Video Fatigue',
    detail:
      'Traditional LMS courses show 40-minute slide decks and mark staff "complete" with zero proof they can execute.',
    solution:
      '18-min baseline detects exact gaps, then pairs YouTube briefings with typing mastery tests.',
  },
  {
    icon: TrendingUp,
    problem: 'Zero ROI Visibility for Leadership',
    detail:
      'Executives fund AI subscriptions across teams with no clear measure of skill lift or compliance exposure.',
    solution:
      'Pre- vs. post-training ROI deltas, department heatmaps, and verified 80%+ certification gates.',
  },
];

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Activate Invite & Start Baseline',
    desc: 'Employees activate their 24-hour invite link with all 8 skill modules ready—and begin a focused 18-minute Baseline Diagnostic.',
  },
  {
    step: '02',
    title: 'Auto-Detect Skill Gaps (< 80%)',
    desc: 'Deterministic rubric grading evaluates typed prompts, redactions, and scenarios to spotlight each competency scoring below 80%.',
  },
  {
    step: '03',
    title: 'Watch Video & Pass Typing Lab',
    desc: 'Learners complete curated YouTube lessons, architecture diagrams, and practical 4-challenge typing + scenario mastery tests.',
  },
  {
    step: '04',
    title: 'Earn 80% Certificate & Compete',
    desc: 'Passing the matching Certification Exam at 80%+ awards a printable VLM certificate, Gold Badges, and Skill Arena leaderboard rank.',
  },
];

const SECURITY_PILLARS = [
  {
    icon: Database,
    title: 'PostgreSQL 18 FORCE RLS',
    desc: 'Row-level security enforced inside the database transaction layer across all 23 tenant tables.',
  },
  {
    icon: Lock,
    title: 'HttpOnly + Double-Submit CSRF',
    desc: 'Argon2id password hashing paired with server-side revocable sessions and strict role guards.',
  },
  {
    icon: KeyRound,
    title: 'Scoped Sub Admin RBAC',
    desc: 'Organization Admins delegate fine-grained permissions without cross-tenant or escalation leaks.',
  },
  {
    icon: Award,
    title: 'Verifiable 80% Certification',
    desc: 'Certificates and gold achievement badges unlock exclusively after verified 80%+ assessment scores.',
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
      { threshold: 0.12 }
    );

    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                Velmiq
              </span>
              <span className="ml-2 hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:inline-block">
                AI Readiness
              </span>
            </div>
          </Link>

          {/* Desktop nav links */}
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#why-velmiq" className="transition hover:text-slate-900">
              Problems Solved
            </a>
            <a href="#how-it-works" className="transition hover:text-slate-900">
              How It Works
            </a>
            <a href="#try-demo" className="transition hover:text-slate-900">
              Live Demo
            </a>
            <a href="#skills" className="transition hover:text-slate-900">
              8 Competencies
            </a>
            <a href="#roles" className="transition hover:text-slate-900">
              Role Portals
            </a>
            <a href="#security" className="transition hover:text-slate-900">
              Security
            </a>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <Link
              to={dashboardHref}
              className="hidden items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-600 sm:inline-flex"
            >
              {user ? 'Open Dashboard' : 'Sign In to Workspace'}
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

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-3 text-sm font-medium text-slate-700">
              <a
                href="#why-velmiq"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-blue-600"
              >
                Problems Solved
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
                Live Demo
              </a>
              <a
                href="#skills"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-blue-600"
              >
                8 Competencies
              </a>
              <a
                href="#roles"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-blue-600"
              >
                Role Portals
              </a>
              <Link
                to={dashboardHref}
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
              >
                {user ? 'Open Dashboard' : 'Sign In to Workspace'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </nav>
          </div>
        )}
      </header>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-white bg-architectural-grid pb-16 pt-12 sm:pb-24 sm:pt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="animate-fade-up space-y-6 lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/80 px-3 py-1 text-xs font-semibold text-blue-700">
                <Sparkles className="h-3.5 w-3.5" />
                Enterprise AI Workforce Readiness Platform
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:leading-[1.1]">
                Measure, train, and certify your team&apos;s real AI skills.
              </h1>

              <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
                Buying AI licenses isn&apos;t enough if teams leak PII, miss hallucinations, or write weak prompts. Velmiq diagnoses exact skill gaps in 18 minutes, prescribes targeted YouTube training, and certifies mastery at <strong className="font-semibold text-slate-900">80%+ accuracy</strong>.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to={dashboardHref}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                  {user ? 'Go to My Workspace' : 'Sign In to Workspace'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#try-demo"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50"
                >
                  Try Interactive Challenge
                </a>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-slate-200/80 pt-5 sm:grid-cols-2">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div className="text-xs text-slate-600">
                    <strong className="block font-bold text-slate-900">18-Min Baseline</strong>
                    Mixed typing, redaction &amp; scenarios
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div className="text-xs text-slate-600">
                    <strong className="block font-bold text-slate-900">Pre/Post ROI Tracking</strong>
                    Verified competency deltas per team
                  </div>
                </div>
              </div>
            </div>

            {/* Right Interactive Product Workbench */}
            <div className="lg:col-span-7">
              <HeroWorkbench />
            </div>
          </div>
        </div>
      </section>

      {/* SUBTLE COMPETENCY MARQUEE */}
      <div className="overflow-hidden border-y border-slate-200 bg-slate-100/80 py-3.5">
        <div className="animate-marquee gap-4">
          {[...TICKER_SKILLS, ...TICKER_SKILLS].map((skill, index) => (
            <span
              key={`${skill}-${index}`}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 shadow-sm"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              {skill}
            </span>
          ))}
        </div>
      </div>

      {/* EDITORIAL PHOTO + OVERVIEW STRIP */}
      <section className="reveal-section py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border border-slate-200 lg:col-span-6">
              <img
                src="/media/photos/hero_team_editorial.jpg"
                alt="Engineering leaders reviewing Velmiq readiness metrics"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>

            <div className="space-y-4 lg:col-span-6">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                What Velmiq Delivers
              </span>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Replace guesswork with audited, organization-wide AI competency data.
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                Most companies cannot answer two basic questions: <em>&quot;Which departments can safely use AI right now?&quot;</em> and <em>&quot;Did our training actually improve performance?&quot;</em> Velmiq answers both by combining diagnostic testing, gap-driven training, and verified certification inside one multi-tenant workspace.
              </p>

              <div className="grid grid-cols-3 gap-4 border-t border-slate-100 pt-4">
                <div>
                  <div className="text-2xl font-extrabold tabular-nums text-slate-900">8</div>
                  <div className="text-xs text-slate-500">Core AI Competencies</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold tabular-nums text-slate-900">16</div>
                  <div className="text-xs text-slate-500">Baseline Diagnostic Tasks</div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold tabular-nums text-blue-600">80%+</div>
                  <div className="text-xs text-slate-500">Certification Standard</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROBLEM VS SOLUTION GRID */}
      <section id="why-velmiq" className="reveal-section pb-16 pt-4 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Problems We Solve
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Why generic LMS courses fail on workplace AI.
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every module inside Velmiq targets a concrete operational failure observed in modern teams adopting generative AI.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {PROBLEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.problem}
                  className="group rounded-2xl border border-slate-200 bg-white p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors group-hover:border-blue-200 group-hover:bg-blue-50 group-hover:text-blue-600">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="space-y-3">
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-red-600">
                          <AlertCircle className="h-3.5 w-3.5" />
                          Risk / Bottleneck
                        </div>
                        <h3 className="mt-1 text-lg font-bold text-slate-900">
                          {item.problem}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-slate-600">
                          {item.detail}
                        </p>
                      </div>

                      <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-3.5 py-2.5 text-xs font-medium text-emerald-950">
                        <span className="font-bold text-emerald-700">Velmiq Solution: </span>
                        {item.solution}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS 4-STEP FLOW */}
      <section
        id="how-it-works"
        className="reveal-section border-t border-slate-200/80 bg-slate-100/60 py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Step-by-Step Learner Journey
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Zero confusion from first login to certification.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {JOURNEY_STEPS.map((st) => (
              <div
                key={st.step}
                className="relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-blue-300 hover:shadow-sm"
              >
                <div>
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 font-display text-xs font-extrabold text-white">
                    {st.step}
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">{st.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{st.desc}</p>
                </div>
                <div className="mt-5 h-1 w-12 rounded-full bg-blue-600/20" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LIVE INTERACTIVE DIAGNOSTIC DEMO */}
      <DiagnosticSimulatorSection />

      {/* 8 COMPETENCY EXPLORER */}
      <CompetencyMatrixSection />

      {/* MULTI-ROLE PORTAL SHOWCASE */}
      <RolePortalsSection />

      {/* SECURITY & ARCHITECTURE BAR */}
      <section id="security" className="reveal-section py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Enterprise Security &amp; Architecture
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Engineered for strict tenant isolation from database to UI.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SECURITY_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-slate-900">{pillar.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {pillar.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CLOSING CTA SECTION */}
      <section className="reveal-section pb-16 sm:pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-8 rounded-3xl bg-slate-900 px-6 py-12 text-white shadow-xl sm:px-12 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                Ready for Your Organization
              </span>
              <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                See your workforce&apos;s true AI readiness score today.
              </h2>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                Sign in with your organization account or invitation link to launch the 18-minute Baseline Diagnostic, review pre/post analytics, and start certifying teams.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to={dashboardHref}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-500"
              >
                {user ? 'Return to Dashboard' : 'Sign In to Workspace'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#skills"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-5 py-3.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-700"
              >
                Review 8 Skills
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 bg-white py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">Velmiq</div>
              <div className="text-xs text-slate-500">
                Enterprise AI Skills Assessment, Gap Remediation &amp; Certification
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
            <a href="#why-velmiq" className="hover:text-slate-900">
              Problems Solved
            </a>
            <a href="#how-it-works" className="hover:text-slate-900">
              How It Works
            </a>
            <a href="#skills" className="hover:text-slate-900">
              8 Competencies
            </a>
            <a href="#security" className="hover:text-slate-900">
              Security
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
