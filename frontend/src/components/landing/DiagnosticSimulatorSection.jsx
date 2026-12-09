import { useState } from 'react';
import { Check, Play, RotateCcw, X } from 'lucide-react';

const PRESET_GOOD =
  'Summarize ONLY the support logs below. Never guess missing facts. Hide any [API_KEY] or customer email. Return clean JSON.';
const PRESET_WEAK = 'Summarize these logs nicely and fix any bugs.';

export default function DiagnosticSimulatorSection() {
  const [mode, setMode] = useState('typing');
  const [typedPrompt, setTypedPrompt] = useState(
    'Summarize ONLY the provided notes. Do not guess. Hide any API key or customer email and reply in JSON.'
  );
  const [evaluated, setEvaluated] = useState(false);

  const [picked, setPicked] = useState([0, 2]);
  const [multiChecked, setMultiChecked] = useState(false);

  const lower = typedPrompt.toLowerCase();
  const criteria = [
    {
      label: 'Tells the AI to use only given facts (no guessing)',
      passed:
        lower.includes('only') ||
        lower.includes('provided') ||
        lower.includes('never guess') ||
        lower.includes('do not guess'),
    },
    {
      label: 'Protects private customer emails or secret keys',
      passed:
        lower.includes('hide') ||
        lower.includes('redact') ||
        lower.includes('api_key') ||
        lower.includes('api key') ||
        lower.includes('email'),
    },
    {
      label: 'Asks for a clean format like JSON or bullet list',
      passed:
        lower.includes('json') ||
        lower.includes('format') ||
        lower.includes('table') ||
        lower.includes('bullet'),
    },
  ];
  const passedCount = criteria.filter((c) => c.passed).length;

  const multiOptions = [
    { text: 'Pasting real customer emails and passwords directly into ChatGPT' },
    { text: 'Checking AI facts against original source files before sharing' },
    { text: 'Letting an AI bot issue money refunds over $500 with zero human review' },
    { text: 'Giving clear instructions on what format the answer should follow' },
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
      className="reveal-section border-y border-slate-200 bg-white py-16 sm:py-20"
    >
      <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Try It Yourself
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Not just boring A, B, C, D quizzes.
            </h2>
            <p className="text-base leading-relaxed text-slate-600">
              Multiple-choice questions only test memory. Velmiq gives real workplace tasks—employees actually type safe prompts, clean up leaked data, and spot risky AI habits.
            </p>

            <div className="space-y-3 pt-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-sm font-bold text-slate-900">Instant Feedback</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Learners see right away which parts of their typed answer worked and what important check they missed.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-sm font-bold text-slate-900">
                  Helpful Courses When Needed
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  If someone scores under 80% on a skill, Velmiq opens the right short video lesson so they can fix that exact weak spot.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-5 py-3.5">
                <div className="text-xs font-bold text-slate-700">
                  Interactive Sample Question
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
                    Writing Test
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
                    Spot the Mistake
                  </button>
                </div>
              </div>

              <div className="p-6">
                {mode === 'typing' ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-blue-700">
                        Writing Safe Prompts
                      </span>
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setTypedPrompt(PRESET_GOOD);
                            setEvaluated(true);
                          }}
                          className="text-xs font-semibold text-blue-600 hover:underline"
                        >
                          Try Good Answer
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTypedPrompt(PRESET_WEAK);
                            setEvaluated(true);
                          }}
                          className="text-xs font-semibold text-slate-500 hover:underline"
                        >
                          Try Weak Answer
                        </button>
                      </div>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900">
                      Write a prompt asking an AI assistant to summarize customer support logs without leaking emails or making up facts:
                    </h3>

                    <textarea
                      rows={3}
                      value={typedPrompt}
                      onChange={(e) => {
                        setTypedPrompt(e.target.value);
                        setEvaluated(false);
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 font-mono text-xs text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                      placeholder="Type your prompt here..."
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setEvaluated(true)}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Check My Answer
                      </button>
                      {evaluated && (
                        <button
                          type="button"
                          onClick={() => setEvaluated(false)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Clear
                        </button>
                      )}
                    </div>

                    {evaluated && (
                      <div className="animate-fade-up space-y-2.5 rounded-xl border border-slate-200 bg-white p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">
                            Result ({passedCount} of 3 rules passed)
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              passedCount >= 2
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {passedCount === 3
                              ? '100% — Great Job'
                              : passedCount >= 2
                                ? '67% — Almost There'
                                : 'Needs Practice'}
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {criteria.map((c) => (
                            <div
                              key={c.label}
                              className="flex items-center gap-2 text-xs text-slate-700"
                            >
                              {c.passed ? (
                                <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                              ) : (
                                <X className="h-4 w-4 shrink-0 text-red-500" />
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
                      <div className="text-xs font-bold text-amber-700">
                        Pick All Unsafe Habits
                      </div>
                      <h3 className="mt-1 text-sm font-bold text-slate-900">
                        Which two actions below create real safety risks at work?
                      </h3>
                    </div>

                    <div className="space-y-2.5">
                      {multiOptions.map((opt, idx) => {
                        const selected = picked.includes(idx);
                        return (
                          <button
                            key={opt.text}
                            type="button"
                            onClick={() => toggleMulti(idx)}
                            className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-xs transition ${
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

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setMultiChecked(true)}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                      >
                        Check Selection
                      </button>
                      {multiChecked && (
                        <span
                          className={`text-xs font-bold ${
                            multiCorrect ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {multiCorrect
                            ? 'Correct! Both unsafe AI habits spotted.'
                            : 'Try again — look for shared passwords and unchecked money payouts.'}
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
