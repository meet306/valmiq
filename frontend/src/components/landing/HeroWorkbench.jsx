import { useEffect, useState } from 'react';
import { Check, Lock } from 'lucide-react';

const TABS = [
  { id: 'diagnostic', label: '1. Skill Check' },
  { id: 'typing', label: '2. Writing Test' },
  { id: 'roi', label: '3. Certificate' },
];

const DEMO_SKILLS = [
  { name: 'Writing Clear Prompts', score: 92, status: 'Passed', tone: 'bg-emerald-600', pill: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  { name: 'Keeping Data Private', score: 58, status: 'Needs Practice', tone: 'bg-amber-500', pill: 'text-amber-700 bg-amber-50 border-amber-200' },
  { name: 'Checking AI Mistakes', score: 62, status: 'Needs Practice', tone: 'bg-amber-500', pill: 'text-amber-700 bg-amber-50 border-amber-200' },
  { name: 'Safe AI Workflows', score: 86, status: 'Certified', tone: 'bg-blue-600', pill: 'text-blue-700 bg-blue-50 border-blue-200' },
];

const SAMPLE_TYPED =
  'Summarize this support ticket using ONLY the verified notes below. Hide any customer email or API key. Reply in clean JSON with issue, owner, and status.';

export default function HeroWorkbench() {
  const [activeTab, setActiveTab] = useState('diagnostic');
  const [userPaused, setUserPaused] = useState(false);
  const [typedLen, setTypedLen] = useState(SAMPLE_TYPED.length);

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
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_60px_-20px_rgba(15,23,42,0.14)]">
      {/* Window bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="ml-2 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
            <Lock className="h-3 w-3 text-emerald-600" />
            valmiq.pages.dev
          </span>
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-200/70 p-0.5">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`rounded-md px-3 py-1 text-[11px] font-semibold transition-all ${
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

      {/* Workbench body */}
      <div className="min-h-[375px] bg-white p-6">
        {activeTab === 'diagnostic' && (
          <div key="diag" className="animate-fade-up space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="text-xs font-semibold text-blue-600">
                  18-Minute Skill Check Complete
                </div>
                <h3 className="mt-1 text-lg font-bold text-slate-900">
                  Your Team AI Score Report
                </h3>
                <p className="text-xs text-slate-500">
                  Shows exactly which skills are strong and which need a short course
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-right">
                <div className="text-[11px] font-medium text-slate-500">Overall Score</div>
                <div className="text-2xl font-extrabold tabular-nums text-slate-900">74.5%</div>
              </div>
            </div>

            <div className="space-y-3.5">
              {DEMO_SKILLS.map((skill) => (
                <div key={skill.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{skill.name}</span>
                    <div className="flex items-center gap-2.5">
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
              <div>
                <div className="text-xs font-bold text-slate-900">
                  Next Step: Watch 2 Short Video Courses
                </div>
                <div className="text-[11px] text-slate-600">
                  Assigned automatically for skills under 80%
                </div>
              </div>
              <span className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-[11px] font-semibold text-white">
                Start Lesson
              </span>
            </div>
          </div>
        )}

        {activeTab === 'typing' && (
          <div key="typing" className="animate-fade-up space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <span className="text-sm font-bold text-slate-900">
                Real Writing &amp; Privacy Check
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                Auto-Graded
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
              <div className="font-semibold text-slate-800">
                Task: Fix this unsafe prompt before sending company notes to an AI tool
              </div>
              <div className="mt-2 rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 font-mono text-[11px] text-red-800">
                Bad prompt: &quot;Here is sk_live_984x and alice@corp.com. Guess why checkout broke.&quot;
              </div>
            </div>

            <div className="rounded-xl border border-blue-200 bg-white p-3.5 shadow-sm">
              <div className="mb-1 text-[11px] font-bold text-blue-700">
                Employee Answer
              </div>
              <p className="min-h-[54px] font-mono text-xs leading-relaxed text-slate-800">
                {SAMPLE_TYPED.slice(0, typedLen)}
                {typedLen < SAMPLE_TYPED.length && (
                  <span className="animate-cursor inline-block h-3.5 w-1.5 translate-y-0.5 bg-blue-600" />
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {['Private data hidden', 'Clear output format', 'No guessing allowed'].map(
                (item) => (
                  <div
                    key={item}
                    className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] font-semibold text-emerald-800"
                  >
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {activeTab === 'roi' && (
          <div key="roi" className="animate-fade-up space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <span className="text-sm font-bold text-slate-900">
                Score Improvement &amp; Certificate
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                After Training
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-[11px] font-medium text-slate-500">Before Training</div>
                <div className="mt-1 text-xl font-extrabold tabular-nums text-slate-700">
                  56%
                </div>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5">
                <div className="text-[11px] font-medium text-blue-700">After Training</div>
                <div className="mt-1 text-xl font-extrabold tabular-nums text-blue-900">
                  87%
                </div>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                <div className="text-[11px] font-medium text-emerald-700">Improvement</div>
                <div className="mt-1 text-xl font-extrabold tabular-nums text-emerald-700">
                  +31%
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                    Skill Certificate Unlocked
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-slate-900">
                    Keeping Data Private in AI — 90% Score
                  </div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    Passed 80% exam goal · Certificate ID: VLM-8492A1F0
                  </div>
                </div>
                <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm">
                  Download PDF
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
