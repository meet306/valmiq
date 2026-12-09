import { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  FileCheck2,
  Lock,
  Sparkles,
  TerminalSquare,
  TrendingUp,
  Youtube,
} from 'lucide-react';

const TABS = [
  { id: 'diagnostic', label: '1. Baseline Diagnostic' },
  { id: 'typing', label: '2. Hands-On Rubric' },
  { id: 'roi', label: '3. ROI & Certificate' },
];

const DEMO_SKILLS = [
  { name: 'Prompt Engineering', score: 92, status: 'Ready', tone: 'bg-emerald-600', pill: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  { name: 'Privacy & Security', score: 58, status: 'Gap < 80%', tone: 'bg-amber-500', pill: 'text-amber-700 bg-amber-50 border-amber-200' },
  { name: 'Critical Verification', score: 62, status: 'Gap < 80%', tone: 'bg-amber-500', pill: 'text-amber-700 bg-amber-50 border-amber-200' },
  { name: 'Workflow Automation', score: 86, status: 'Certified', tone: 'bg-blue-600', pill: 'text-blue-700 bg-blue-50 border-blue-200' },
];

const SAMPLE_TYPED =
  'Role: Security Auditor. Summarize the attached ticket using ONLY verified log lines. Redact [API_KEY] and [CUSTOMER_EMAIL]. Return strict JSON {severity, owner, root_cause}.';

export default function HeroWorkbench() {
  const [activeTab, setActiveTab] = useState('diagnostic');
  const [userPaused, setUserPaused] = useState(false);
  const [typedLen, setTypedLen] = useState(SAMPLE_TYPED.length);

  // Subtle auto-cycle through product views until visitor interacts
  useEffect(() => {
    if (userPaused) return undefined;
    const timer = setInterval(() => {
      setActiveTab((prev) => {
        const idx = TABS.findIndex((t) => t.id === prev);
        return TABS[(idx + 1) % TABS.length].id;
      });
    }, 5200);
    return () => clearInterval(timer);
  }, [userPaused]);

  // Typing animation whenever Tab 2 activates
  useEffect(() => {
    if (activeTab !== 'typing') return undefined;
    setTypedLen(28);
    const id = setInterval(() => {
      setTypedLen((prev) => {
        if (prev >= SAMPLE_TYPED.length) {
          clearInterval(id);
          return prev;
        }
        return prev + 4;
      });
    }, 28);
    return () => clearInterval(id);
  }, [activeTab]);

  const handleSelectTab = (id) => {
    setUserPaused(true);
    setActiveTab(id);
  };

  return (
    <div className="relative">
      {/* Main realistic application chrome */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_24px_70px_-18px_rgba(15,23,42,0.16)]">
        {/* Window top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="ml-2 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
              <Lock className="h-3 w-3 text-emerald-600" />
              workspace.velmiq.app
            </span>
          </div>

          {/* Interactive switcher inside browser */}
          <div className="flex flex-wrap gap-1 rounded-lg bg-slate-200/70 p-0.5">
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectTab(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Workbench Canvas */}
        <div className="min-h-[370px] bg-white p-5 sm:p-6">
          {activeTab === 'diagnostic' && (
            <div key="diag" className="animate-fade-up space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                    <Sparkles className="h-3 w-3" />
                    Step 1 Baseline Completed
                  </span>
                  <h3 className="mt-1.5 text-base font-bold text-slate-900">
                    8-Competency Gap Detection Report
                  </h3>
                  <p className="text-xs text-slate-500">
                    16 real-world typing, redaction &amp; scenario challenges graded deterministically
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-right">
                  <div className="text-[11px] font-medium text-slate-500">Velmiq Readiness</div>
                  <div className="text-xl font-extrabold tabular-nums text-slate-900">74.5%</div>
                </div>
              </div>

              <div className="space-y-3">
                {DEMO_SKILLS.map((skill) => (
                  <div key={skill.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{skill.name}</span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${skill.pill}`}
                        >
                          {skill.status}
                        </span>
                        <span className="w-9 text-right font-bold tabular-nums text-slate-900">
                          {skill.score}%
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${skill.tone}`}
                        style={{ width: `${skill.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <Youtube className="h-5 w-5 shrink-0 text-red-600" />
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      2 Priority Video Courses Auto-Queued
                    </div>
                    <div className="text-[11px] text-slate-600">
                      Privacy &amp; Security + Critical Verification below 80% gate
                    </div>
                  </div>
                </div>
                <span className="rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white">
                  Start Gap Course
                </span>
              </div>
            </div>
          )}

          {activeTab === 'typing' && (
            <div key="typing" className="animate-fade-up space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <TerminalSquare className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-bold text-slate-900">
                    Hands-On Typing &amp; Redaction Evaluator
                  </span>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  Live Rubric Engine
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                <div className="font-semibold text-slate-700">
                  Challenge: Rewrite this unsafe employee prompt before sending to an external LLM
                </div>
                <div className="mt-1.5 rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 font-mono text-[11px] text-red-800">
                  Unsafe: &quot;Here is sk_live_984x and alice@corp.com. Guess why checkout failed.&quot;
                </div>
              </div>

              <div className="rounded-xl border border-blue-200 bg-white p-3.5 shadow-sm">
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-blue-700">
                  Employee Typed Response
                </div>
                <p className="min-h-[54px] font-mono text-xs leading-relaxed text-slate-800">
                  {SAMPLE_TYPED.slice(0, typedLen)}
                  {typedLen < SAMPLE_TYPED.length && (
                    <span className="animate-cursor inline-block h-3.5 w-1.5 translate-y-0.5 bg-blue-600" />
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  'Secrets & PII Redacted',
                  'Strict JSON Schema Set',
                  'No Unverified Guessing',
                ].map((criterion) => (
                  <div
                    key={criterion}
                    className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-2 text-[11px] font-semibold text-emerald-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{criterion}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'roi' && (
            <div key="roi" className="animate-fade-up space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                  <span className="text-sm font-bold text-slate-900">
                    Measured Pre/Post Training ROI &amp; Certification
                  </span>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  Employees-Only Scoring
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="text-[11px] font-medium text-slate-500">Baseline Avg</div>
                  <div className="mt-0.5 text-lg font-extrabold tabular-nums text-slate-700">
                    56.4%
                  </div>
                </div>
                <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3">
                  <div className="text-[11px] font-medium text-blue-700">Post-Training</div>
                  <div className="mt-0.5 text-lg font-extrabold tabular-nums text-blue-900">
                    87.2%
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                  <div className="text-[11px] font-medium text-emerald-700">Verified Lift</div>
                  <div className="mt-0.5 text-lg font-extrabold tabular-nums text-emerald-700">
                    +30.8%
                  </div>
                </div>
              </div>

              <div className="rounded-xl border-2 border-amber-200 bg-gradient-to-br from-amber-50/80 via-white to-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                      <Award className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                        Verified Competency Certificate
                      </div>
                      <div className="text-sm font-bold text-slate-900">
                        Privacy &amp; Security in Enterprise AI — 90%
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Issued via 80%+ Exam Gate · ID: VLM-8492A1F0
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm">
                    <FileCheck2 className="h-3.5 w-3.5 text-blue-600" />
                    Printable PDF
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Subtle floating stat card bottom-left on desktop */}
      <div className="animate-float-gentle mt-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-white/95 px-4 py-2.5 shadow-lg sm:absolute sm:-bottom-5 sm:-left-6 sm:mt-0">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-4 w-4" />
        </div>
        <div>
          <div className="text-xs font-bold text-slate-900">80% Certification Gate</div>
          <div className="text-[11px] text-slate-500">Badges &amp; certificates earned by proof</div>
        </div>
      </div>
    </div>
  );
}
