import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const COMPETENCIES = [
  {
    key: 'prompt_engineering',
    name: 'Writing Clear Prompts',
    short: 'Get accurate answers the first time',
    image: '/media/photos/prompt_engineering.jpg',
    problemSolved: 'Unclear questions make AI give messy, useless, or wrong replies.',
    practicalTask: 'Write clear step-by-step instructions with rules and clean output format.',
    courseMinutes: '14 min video + practice test',
    badge: 'Clear Prompt Pro',
  },
  {
    key: 'privacy_security',
    name: 'Keeping Data Private',
    short: 'Never leak passwords or client details',
    image: '/media/photos/privacy_security.jpg',
    problemSolved: 'Pasting customer emails or API keys into public AI tools puts data at risk.',
    practicalTask: 'Clean up raw logs and hide private company data before using AI.',
    courseMinutes: '12 min video + practice test',
    badge: 'Privacy Guardian',
  },
  {
    key: 'critical_verification',
    name: 'Spotting AI Mistakes',
    short: 'Catch made-up facts and wrong math',
    image: '/media/photos/critical_verification.jpg',
    problemSolved: 'AI sometimes invents fake links or wrong numbers with full confidence.',
    practicalTask: 'Compare AI summaries against real facts and catch hidden errors.',
    courseMinutes: '15 min video + practice test',
    badge: 'Fact Checker',
  },
  {
    key: 'workflow_automation',
    name: 'Safe AI Workflows',
    short: 'Keep humans in charge of big actions',
    image: '/media/photos/workflow_automation.jpg',
    problemSolved: 'Automated tools can trigger expensive mistakes if nobody reviews them.',
    practicalTask: 'Add approval steps and safety checks before AI takes real actions.',
    courseMinutes: '16 min video + practice test',
    badge: 'Safe Builder',
  },
  {
    key: 'ai_ethics_safety',
    name: 'Fair & Safe AI Use',
    short: 'Avoid unfair bias in team decisions',
    image: '/media/photos/ai_ethics_safety.jpg',
    problemSolved: 'Using AI blindly in hiring or reviews can lead to unfair outcomes.',
    practicalTask: 'Spot unfair bias in AI examples and add clear human oversight.',
    courseMinutes: '12 min video + practice test',
    badge: 'Fair AI Leader',
  },
  {
    key: 'data_literacy',
    name: 'Reading Data & Numbers',
    short: 'Understand charts and real metrics',
    image: '/media/photos/data_literacy.jpg',
    problemSolved: 'Bad or incomplete charts can trick teams into making wrong business choices.',
    practicalTask: 'Spot misleading numbers and read AI reports accurately.',
    courseMinutes: '13 min video + practice test',
    badge: 'Data Smart',
  },
  {
    key: 'domain_application',
    name: 'Using AI in Your Role',
    short: 'Apply AI to real daily job tasks',
    image: '/media/photos/domain_application.jpg',
    problemSolved: 'Many teams only use AI for small drafts instead of real work savings.',
    practicalTask: 'Pick the right AI tool and workflow for support, ops, or engineering.',
    courseMinutes: '14 min video + practice test',
    badge: 'Work Smarter',
  },
  {
    key: 'collaboration_communication',
    name: 'Clear Team Sharing',
    short: 'Turn AI drafts into clear updates',
    image: '/media/photos/collaboration_communication.jpg',
    problemSolved: 'Long, robotic AI messages slow teammates down instead of helping.',
    practicalTask: 'Edit AI outputs into short, clear notes ready for teammates.',
    courseMinutes: '11 min video + practice test',
    badge: 'Clear Communicator',
  },
];

export default function CompetencyMatrixSection() {
  const [selectedKey, setSelectedKey] = useState(COMPETENCIES[0].key);
  const active = COMPETENCIES.find((c) => c.key === selectedKey) || COMPETENCIES[0];

  return (
    <section id="skills" className="reveal-section py-16 sm:py-24">
      <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16">
        <div className="max-w-3xl">
          <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
            8 Core Workplace Skills
          </div>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Every skill your team needs to work well with AI.
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Every organization starts with all 8 courses and exams ready to go. Click any skill below to see what learners practice and pass.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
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
                      : 'border-slate-200 bg-white/80 hover:border-slate-300 hover:bg-white'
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
                <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-3 text-white">
                  <div>
                    <span className="inline-block rounded-md bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm">
                      {active.short}
                    </span>
                    <h3 className="mt-1.5 text-2xl font-extrabold tracking-tight">
                      {active.name}
                    </h3>
                  </div>
                  <span className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold">
                    Pass Score: 80%+
                  </span>
                </div>
              </div>

              <div className="space-y-5 p-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="text-xs font-bold text-slate-500">
                      Why It Matters
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {active.problemSolved}
                    </p>
                  </div>

                  <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4">
                    <div className="text-xs font-bold text-blue-700">
                      What You Practice
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {active.practicalTask}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 text-xs text-slate-600">
                  <div className="flex flex-wrap gap-5">
                    <span>
                      Length: <strong className="text-slate-900">{active.courseMinutes}</strong>
                    </span>
                    <span>
                      Reward: <strong className="text-slate-900">{active.badge} Badge</strong>
                    </span>
                  </div>

                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 font-bold text-blue-600 hover:text-blue-700"
                  >
                    Open Course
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
