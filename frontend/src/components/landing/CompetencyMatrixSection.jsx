import { useState } from 'react';
import { ArrowRight, Award, CheckCircle2, PlayCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

const COMPETENCIES = [
  {
    key: 'prompt_engineering',
    name: 'Prompt Engineering',
    short: 'Schemas & Injection Defense',
    image: '/media/photos/prompt_engineering.jpg',
    problemSolved: 'Vague prompts causing flaky outputs and prompt-injection vulnerabilities.',
    practicalTask: 'Write delimited role prompts enforcing strict JSON output contracts.',
    courseMinutes: '14 min video + 4-Q test',
    badge: 'Structured Prompt Architect',
  },
  {
    key: 'privacy_security',
    name: 'Privacy & Security',
    short: 'Zero-Leak PII Hygiene',
    image: '/media/photos/privacy_security.jpg',
    problemSolved: 'Employees pasting live API keys, tokens, and customer PII into AI tools.',
    practicalTask: 'Sanitize raw production incident logs before LLM analysis via typing drills.',
    courseMinutes: '12 min video + 4-Q test',
    badge: 'Zero-Leak Guardian',
  },
  {
    key: 'critical_verification',
    name: 'Critical Verification',
    short: 'Hallucination Catching',
    image: '/media/photos/critical_verification.jpg',
    problemSolved: 'Teams shipping fabricated citations, wrong arithmetic, and ungrounded summaries.',
    practicalTask: 'Audit AI-generated reports against source evidence and rewrite safe disclaimers.',
    courseMinutes: '15 min video + 4-Q test',
    badge: 'Fact-Grounded Reviewer',
  },
  {
    key: 'workflow_automation',
    name: 'Workflow Automation',
    short: 'Safe Agent Guardrails',
    image: '/media/photos/workflow_automation.jpg',
    problemSolved: 'Fragile agent loops performing unapproved payouts or side-effecting tool calls.',
    practicalTask: 'Design schema gates, idempotency keys, and human-in-the-loop approvals.',
    courseMinutes: '16 min video + 4-Q test',
    badge: 'Resilient Agent Builder',
  },
  {
    key: 'ai_ethics_safety',
    name: 'AI Ethics & Safety',
    short: 'Bias & Governance',
    image: '/media/photos/ai_ethics_safety.jpg',
    problemSolved: 'Unchecked proxy bias in screening, scoring, and customer-facing automation.',
    practicalTask: 'Diagnose fairness disparities and draft transparent disclosure controls.',
    courseMinutes: '12 min video + 4-Q test',
    badge: 'Responsible AI Steward',
  },
  {
    key: 'data_literacy',
    name: 'Data Literacy',
    short: 'Metric & Denominator Rigor',
    image: '/media/photos/data_literacy.jpg',
    problemSolved: 'Misleading dashboards confusing vanity engagement with actual readiness ROI.',
    practicalTask: 'Identify survivorship bias, wrong denominators, and dirty training inputs.',
    courseMinutes: '13 min video + 4-Q test',
    badge: 'Decision-Grade Analyst',
  },
  {
    key: 'domain_application',
    name: 'Domain Application',
    short: 'Role-Specific ROI',
    image: '/media/photos/domain_application.jpg',
    problemSolved: 'Applying generic chatbots where high-leverage domain workflows actually matter.',
    practicalTask: 'Select the right human-plus-AI architecture for support, engineering, or ops.',
    courseMinutes: '14 min video + 4-Q test',
    badge: 'Applied AI Strategist',
  },
  {
    key: 'collaboration_communication',
    name: 'Collaboration & Communication',
    short: 'Executive Handoffs',
    image: '/media/photos/collaboration_communication.jpg',
    problemSolved: 'Unclear provenance and AI-generated noise slowing down cross-team reviews.',
    practicalTask: 'Produce concise, assumption-tagged briefings built for peer sign-off.',
    courseMinutes: '11 min video + 4-Q test',
    badge: 'Clarity & Handoff Lead',
  },
];

export default function CompetencyMatrixSection() {
  const [selectedKey, setSelectedKey] = useState(COMPETENCIES[0].key);
  const active = COMPETENCIES.find((c) => c.key === selectedKey) || COMPETENCIES[0];

  return (
    <section id="skills" className="reveal-section py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
            8-Skill Competency Standard
          </span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Every skill required for safe, productive enterprise AI.
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Organizations receive all 8 skill courses and matching certification exams out of the box. Select any competency below to inspect what Velmiq tests and certifies.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left 8-pill selector */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            {COMPETENCIES.map((item, idx) => {
              const isSelected = item.key === active.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSelectedKey(item.key)}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                    isSelected
                      ? 'border-blue-600 bg-white shadow-sm ring-2 ring-blue-100'
                      : 'border-slate-200 bg-white/70 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold tabular-nums ${
                        isSelected
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      0{idx + 1}
                    </span>
                    <div>
                      <div className="text-sm font-bold text-slate-900">{item.name}</div>
                      <div className="text-xs text-slate-500">{item.short}</div>
                    </div>
                  </div>
                  <ArrowRight
                    className={`h-4 w-4 shrink-0 transition-transform ${
                      isSelected ? 'translate-x-0.5 text-blue-600' : 'text-slate-300'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Right featured detail showcase */}
          <div className="lg:col-span-7">
            <div
              key={active.key}
              className="animate-fade-up overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
                <img
                  src={active.image}
                  alt={active.name}
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-[1.02]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/20 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-3 text-white">
                  <div>
                    <span className="inline-block rounded-md bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm">
                      {active.short}
                    </span>
                    <h3 className="mt-1.5 text-2xl font-extrabold tracking-tight">
                      {active.name}
                    </h3>
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold shadow-sm">
                    <Award className="h-3.5 w-3.5" />
                    80%+ Exam Target
                  </div>
                </div>
              </div>

              <div className="space-y-5 p-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Workplace Problem Solved
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {active.problemSolved}
                    </p>
                  </div>

                  <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                      Hands-On Mastery Task
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {active.practicalTask}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                  <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <PlayCircle className="h-4 w-4 text-red-600" />
                      {active.courseMinutes}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Unlocks badge: <strong className="text-slate-900">{active.badge}</strong>
                    </span>
                  </div>

                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700"
                  >
                    Access in Learning Hub
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
