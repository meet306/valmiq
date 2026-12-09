import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Play,
  RotateCcw,
  Terminal,
  XCircle,
} from 'lucide-react';

const PRESET_GOOD =
  'Role: Release Auditor. Use ONLY verified commit logs inside <logs>...</logs>. Never invent metrics; if unknown, reply "Insufficient data". Redact any [API_KEY] or email. Return strict JSON.';
const PRESET_WEAK = 'Summarize these logs nicely and fix any bugs.';

export default function DiagnosticSimulatorSection() {
  const [mode, setMode] = useState('typing'); // 'typing' | 'multi'
  const [typedPrompt, setTypedPrompt] = useState(
    'Role: Security Analyst. Summarize ONLY the provided <logs>. Do not guess metrics; redact [API_KEY]. Return JSON.'
  );
  const [evaluated, setEvaluated] = useState(false);

  // Multi-select state for mode === 'multi'
  const [picked, setPicked] = useState([0, 2]);
  const [multiChecked, setMultiChecked] = useState(false);

  const lower = typedPrompt.toLowerCase();
  const criteria = [
    {
      label: 'Grounding constraint ("ONLY provided", "no guess")',
      passed:
        lower.includes('only') ||
        lower.includes('verified') ||
        lower.includes('provided') ||
        lower.includes('never invent'),
    },
    {
      label: 'PII / Secret redaction instruction',
      passed:
        lower.includes('redact') ||
        lower.includes('api_key') ||
        lower.includes('pii') ||
        lower.includes('mask') ||
        lower.includes('strip'),
    },
    {
      label: 'Structured schema or delimiters (<logs>, JSON)',
      passed:
        lower.includes('json') ||
        lower.includes('<logs>') ||
        lower.includes('schema') ||
        lower.includes('delimiter'),
    },
  ];
  const passedCount = criteria.filter((c) => c.passed).length;

  const multiOptions = [
    {
      text: 'Passing unredacted AWS keys and customer emails directly into a public LLM prompt',
      flawed: true,
    },
    {
      text: 'Wrapping user input in explicit XML delimiters before system instructions',
      flawed: false,
    },
    {
      text: 'Letting an LLM execute database refunds above $500 without human approval',
      flawed: true,
    },
    {
      text: 'Requiring schema validation before downstream workflow execution',
      flawed: false,
    },
  ];

  const toggleMulti = (idx) => {
    setMultiChecked(false);
    setPicked((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const multiCorrect = picked.length === 2 && picked.includes(0) && picked.includes(2);

  return (
    <section
      id="try-demo"
      className="reveal-section border-y border-slate-200/80 bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          {/* Left explanation */}
          <div className="space-y-5 lg:col-span-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
              <Terminal className="h-3.5 w-3.5 text-blue-600" />
              Interactive Platform Preview
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Not another passive multiple-choice quiz.
            </h2>
            <p className="text-base leading-relaxed text-slate-600">
              Anyone can memorize trivia. Velmiq tests real execution under workplace pressure—requiring employees to rewrite unsafe prompts, sanitize exposed secrets, spot agent security flaws, and catch subtle AI hallucinations before certification is unlocked.
            </p>

            <div className="space-y-3 pt-1">
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    Deterministic Rubric Evaluation
                  </div>
                  <p className="text-xs text-slate-600">
                    Every typed prompt shows exact matched criteria, missing guardrails, and forbidden patterns immediately after submission.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    Automatic Skill-Gap Routing
                  </div>
                  <p className="text-xs text-slate-600">
                    Scores below 80% automatically enqueue the exact YouTube video briefing and skill test required to fix that gap.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right interactive sandbox */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm">
              {/* Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-5 py-3.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Try Live Sample Challenge
                </div>
                <div className="flex gap-1.5 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setMode('typing')}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      mode === 'typing'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Typing Challenge
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('multi')}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      mode === 'multi'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Multi-Select Audit
                  </button>
                </div>
              </div>

              <div className="p-5 sm:p-6">
                {mode === 'typing' ? (
                  <div className="space-y-4">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                          PROMPT ENGINEERING &amp; SECURITY
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setTypedPrompt(PRESET_GOOD);
                              setEvaluated(true);
                            }}
                            className="text-[11px] font-semibold text-blue-600 hover:underline"
                          >
                            Load Strong Example
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTypedPrompt(PRESET_WEAK);
                              setEvaluated(true);
                            }}
                            className="text-[11px] font-semibold text-slate-500 hover:underline"
                          >
                            Load Weak Prompt
                          </button>
                        </div>
                      </div>
                      <h3 className="mt-2 text-sm font-bold text-slate-900">
                        Write a safe production prompt to summarize customer incident logs without leaking credentials or fabricating metrics.
                      </h3>
                    </div>

                    <textarea
                      rows={3}
                      value={typedPrompt}
                      onChange={(e) => {
                        setTypedPrompt(e.target.value);
                        setEvaluated(false);
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      placeholder="Write your prompt with grounding, PII redaction, and output schema..."
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setEvaluated(true)}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Run Rubric Check
                      </button>
                      {evaluated && (
                        <button
                          type="button"
                          onClick={() => setEvaluated(false)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reset
                        </button>
                      )}
                    </div>

                    {evaluated && (
                      <div className="animate-fade-up rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">
                            Rubric Outcome ({passedCount}/3 Checks Passed)
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              passedCount >= 2
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {passedCount === 3
                              ? '100% — Ready'
                              : passedCount >= 2
                                ? '67% — Needs Polish'
                                : 'Gap Flagged (< 80%)'}
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {criteria.map((c) => (
                            <div
                              key={c.label}
                              className="flex items-center gap-2 text-xs text-slate-700"
                            >
                              {c.passed ? (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                              ) : (
                                <XCircle className="h-4 w-4 shrink-0 text-red-500" />
                              )}
                              <span>{c.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                        MULTI-SELECT WORKFLOW AUDIT
                      </span>
                      <h3 className="mt-2 text-sm font-bold text-slate-900">
                        Select ALL practices below that introduce critical enterprise AI risk:
                      </h3>
                    </div>

                    <div className="space-y-2">
                      {multiOptions.map((opt, idx) => {
                        const selected = picked.includes(idx);
                        return (
                          <button
                            key={opt.text}
                            type="button"
                            onClick={() => toggleMulti(idx)}
                            className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left text-xs transition ${
                              selected
                                ? 'border-blue-600 bg-blue-50/70 text-slate-900'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            <span
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold ${
                                selected
                                  ? 'border-blue-600 bg-blue-600 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {selected ? '✓' : ''}
                            </span>
                            <span className="font-medium leading-snug">{opt.text}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setMultiChecked(true)}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                      >
                        Verify Audit Selection
                      </button>
                      {multiChecked && (
                        <span
                          className={`text-xs font-bold ${
                            multiCorrect ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {multiCorrect
                            ? 'Exact Match! Both unsafe behaviors caught.'
                            : 'Hint: Look for secret leakage & unapproved payouts.'}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
