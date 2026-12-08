import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Flame,
  Gamepad2,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import { fetchMyAnalytics, fetchMyModules } from '../../services/platform';
import EmployeeShell from './EmployeeShell';

export default function EmployeeOverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDetails, setShowDetails] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [result, modList] = await Promise.all([
        fetchMyAnalytics({}),
        fetchMyModules(),
      ]);
      setData(result);
      setModules(modList || []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const assessDone = (data?.submitted_assessments_count || 0) > 0;
  const modDoneCount = data?.module_progress?.completed_count || 0;
  const modByComp = Object.fromEntries((modules || []).map((m) => [m.competency_key, m]));
  const competencies = data?.competencies || [];

  // A skill is mastered if >=75% on assessed diagnostic OR its course + mastery test is completed.
  const skillStates = competencies.map((c) => {
    const mod = modByComp[c.key];
    const courseDone = mod?.status === 'COMPLETED';
    const scoreStrong = c.assessed && (c.score || 0) >= 75;
    const isGap = c.assessed && (c.score || 0) < 75 && !courseDone;
    return {
      ...c,
      mod,
      courseDone,
      mastered: scoreStrong || courseDone,
      isGap,
    };
  });

  const gapSkills = skillStates.filter((s) => s.isGap);
  const masteredCount = skillStates.filter((s) => s.mastered).length;
  const allMastered = skillStates.length === 8 && masteredCount === 8;

  const gam = data?.gamification || {};
  const unlockedBadges = (gam.badge_catalog || []).filter((b) => b.unlocked);

  let nextStep = {
    stepLabel: 'Step 1 of 3 • Baseline Diagnostic',
    title: 'Take Your 15–20 Min Baseline AI Test',
    desc: 'Complete 16 real-world challenges (prompt writing, hallucination hunting, log sanitization & scenarios). Velmiq measures your gaps across all 8 skills and builds your personal course plan.',
    cta: 'Start Baseline Test',
    to: '/employee/learning',
  };
  if (assessDone && gapSkills.length > 0) {
    nextStep = {
      stepLabel: `Step 2 of 3 • ${gapSkills.length} Skill Gap(s) Found`,
      title: `Close Your Top Gap: ${gapSkills[0].label}`,
      desc: `You scored ${gapSkills[0].score}% here. Watch the real video lesson and pass the hands-on skill test to master ${gapSkills[0].label}.`,
      cta: 'Open My Gap Plan',
      to: '/employee/learning',
    };
  } else if (assessDone && !allMastered) {
    nextStep = {
      stepLabel: `Step 2 of 3 • ${masteredCount} of 8 Skills Mastered`,
      title: 'Finish Remaining Skill Courses & Tests',
      desc: 'Watch each video lesson and pass its practical skill test (including typing exercises) to unlock all 8 competency badges.',
      cta: 'Continue Learning Hub',
      to: '/employee/learning',
    };
  } else if (allMastered) {
    nextStep = {
      stepLabel: 'Step 3 of 3 • All 8 Skills Mastered',
      title: 'You Completed All 8 AI Skills!',
      desc: 'Keep sharpening your edge with 2-minute challenges in Skill Arena or earn advanced certifications.',
      cta: 'Visit Skill Arena',
      to: '/employee/arena',
    };
  }

  return (
    <EmployeeShell title="Home">
      <div className="space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading your learning workspace...
          </div>
        ) : (
          data && (
            <>
              {/* Clean Crisp Next-Step Workspace Card */}
              <div className="rounded-2xl border border-slate-200 border-l-4 border-l-blue-600 bg-white p-6 shadow-sm">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
                  <div className="lg:col-span-8 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full bg-blue-50 px-3 py-1 font-semibold text-blue-700 border border-blue-200">
                        {nextStep.stepLabel}
                      </span>
                      <span className="text-slate-500">
                        {user?.organization?.name || 'Velmiq'}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                        Hi {user?.full_name?.split(' ')[0] || 'there'} — {nextStep.title}
                      </h2>
                      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
                        {nextStep.desc}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <Link
                        to={nextStep.to}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition shadow-sm"
                      >
                        {nextStep.cta}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link
                        to="/employee/arena"
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                      >
                        <Trophy className="h-4 w-4 text-amber-500" />
                        Skill Arena ({gam.xp_total || 0} XP)
                      </Link>
                    </div>
                  </div>

                  {/* Clean Stat Cards */}
                  <div className="lg:col-span-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div className="text-xs font-medium text-slate-500">Velmiq Score</div>
                      <div className="mt-1 text-3xl font-extrabold text-slate-900">
                        {data.velmiq_score !== null ? `${data.velmiq_score}%` : '—'}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-500">
                        {data.assessment_status === 'ASSESSED'
                          ? `${data.submitted_assessments_count} exam(s) completed`
                          : 'Take Baseline to score'}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                        <span>Skills Mastered</span>
                        <Target className="h-4 w-4 text-emerald-600" />
                      </div>
                      <div className="mt-1 text-3xl font-extrabold text-slate-900">
                        {masteredCount}/8
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                        <Flame className="h-3.5 w-3.5 text-amber-500" />
                        {gam.current_streak_days || 0}d streak • {unlockedBadges.length} badges
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Guided 3-Step Flow */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                  <h3 className="text-base font-bold text-slate-900">
                    Your 3-Step AI Mastery Path
                  </h3>
                  <span className="text-xs font-medium text-slate-500">
                    Baseline first → Close gaps with video + test → Master all 8 skills
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Link
                    to="/employee/learning"
                    className={`rounded-xl border p-4 transition hover:shadow-sm ${
                      assessDone
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : 'border-blue-300 bg-blue-50/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                          assessDone
                            ? 'bg-emerald-600 text-white'
                            : 'bg-blue-600 text-white'
                        }`}
                      >
                        {assessDone ? <CheckCircle2 className="h-4 w-4" /> : '1'}
                      </span>
                      <ClipboardCheck className="h-5 w-5 text-slate-400" />
                    </div>
                    <div className="mt-3 text-sm font-bold text-slate-900">
                      Baseline Diagnostic (15–20m)
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      Mix of typing challenges, flaw detection &amp; real scenarios to locate your exact gaps.
                    </p>
                    <div className="mt-3 text-xs font-semibold text-blue-700">
                      {assessDone ? `Completed (${data.velmiq_score}%) →` : 'Start Step 1 →'}
                    </div>
                  </Link>

                  <Link
                    to="/employee/learning"
                    className={`rounded-xl border p-4 transition hover:shadow-sm ${
                      allMastered
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : assessDone
                        ? 'border-blue-300 bg-blue-50/40'
                        : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                          allMastered
                            ? 'bg-emerald-600 text-white'
                            : assessDone
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {allMastered ? <CheckCircle2 className="h-4 w-4" /> : '2'}
                      </span>
                      <BookOpen className="h-5 w-5 text-slate-400" />
                    </div>
                    <div className="mt-3 text-sm font-bold text-slate-900">
                      Watch Videos &amp; Pass Skill Tests
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      Watch the assigned YouTube briefing for each gap and pass its practical skill check.
                    </p>
                    <div className="mt-3 text-xs font-semibold text-blue-700">
                      {gapSkills.length > 0
                        ? `${gapSkills.length} gap course(s) prioritized →`
                        : `${modDoneCount}/8 courses done →`}
                    </div>
                  </Link>

                  <Link
                    to="/employee/arena"
                    className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-200 hover:shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-800">
                        3
                      </span>
                      <Gamepad2 className="h-5 w-5 text-slate-400" />
                    </div>
                    <div className="mt-3 text-sm font-bold text-slate-900">
                      Practice &amp; Collect All Badges
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      Master all 8 competencies to earn badges and practice real scenarios in Skill Arena.
                    </p>
                    <div className="mt-3 text-xs font-semibold text-blue-700">
                      {unlockedBadges.length}/{gam.badge_catalog?.length || 10} badges unlocked →
                    </div>
                  </Link>
                </div>
              </div>

              {/* 8 Competency Mastery Grid */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        All 8 AI Competencies ({masteredCount}/8 Mastered)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Score 75%+ on assessment or complete a skill&apos;s video + mastery test to turn it green.
                      </p>
                    </div>
                    <Link
                      to="/employee/learning"
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      Go to Learning Hub →
                    </Link>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {skillStates.map((comp) => {
                      const pill = comp.mastered
                        ? { label: 'Mastered', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                        : comp.isGap
                        ? { label: `Gap (${comp.score}%)`, cls: 'bg-amber-50 text-amber-800 border-amber-200' }
                        : { label: 'Not Tested Yet', cls: 'bg-slate-100 text-slate-600 border-slate-200' };

                      const barPct = comp.courseDone && (!comp.assessed || (comp.score || 0) < 75)
                        ? 80
                        : comp.assessed
                        ? comp.score
                        : 0;

                      return (
                        <div
                          key={comp.key}
                          className="rounded-xl border border-slate-200 p-4 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {comp.label}
                            </span>
                            <span
                              className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${pill.cls}`}
                            >
                              {pill.label}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span>
                              Baseline: {comp.assessed ? `${comp.score}%` : 'Pending'}
                            </span>
                            <span className="font-medium text-slate-700">
                              {comp.courseDone ? 'Course + Test Passed' : comp.mod?.status === 'IN_PROGRESS' ? 'In Progress' : ''}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full transition-all ${
                                comp.mastered
                                  ? 'bg-emerald-500'
                                  : comp.isGap
                                  ? 'bg-amber-500'
                                  : 'bg-slate-300'
                              }`}
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right Column: Priority Focus + Recent Badges */}
                <div className="lg:col-span-4 space-y-6">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                      <TrendingUp className="h-4 w-4 text-blue-600" />
                      <h3 className="text-sm font-bold text-slate-900">Priority Gaps</h3>
                    </div>
                    {!assessDone ? (
                      <p className="mt-3 text-xs leading-relaxed text-slate-600">
                        Complete the 15-minute Baseline Test first—Velmiq will automatically pinpoint which courses you need.
                      </p>
                    ) : gapSkills.length === 0 ? (
                      <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs font-medium text-emerald-800">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        No open gaps! Every skill is on track or mastered.
                      </div>
                    ) : (
                      <div className="mt-3 space-y-2.5">
                        {gapSkills.slice(0, 4).map((g) => (
                          <div
                            key={g.key}
                            className="rounded-lg border border-amber-200 bg-amber-50/60 p-3"
                          >
                            <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                              <span>{g.label}</span>
                              <span className="text-amber-700">{g.score}%</span>
                            </div>
                            <Link
                              to="/employee/learning"
                              className="mt-1.5 inline-block text-xs font-semibold text-blue-600 hover:underline"
                            >
                              Watch Video &amp; Take Test →
                            </Link>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <Award className="h-4 w-4 text-amber-500" />
                        <h3 className="text-sm font-bold text-slate-900">Your Badges</h3>
                      </div>
                      <Link
                        to="/employee/arena"
                        className="text-xs font-semibold text-blue-600 hover:underline"
                      >
                        View all →
                      </Link>
                    </div>
                    {unlockedBadges.length === 0 ? (
                      <p className="mt-3 text-xs text-slate-500">
                        Take the Baseline Diagnostic or pass a course quiz to unlock your first badge.
                      </p>
                    ) : (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {unlockedBadges.slice(0, 6).map((b) => (
                          <span
                            key={b.badge_key}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-amber-600" />
                            {b.badge_name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Collapsible Activity & Attempt Details */}
              <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowDetails((prev) => !prev)}
                  className="flex w-full items-center justify-between px-6 py-4 text-left hover:bg-slate-50 transition"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      Assessment History &amp; Activity Log
                    </div>
                    <div className="text-xs text-slate-500">
                      View submitted exam scores and recent learning events
                    </div>
                  </div>
                  {showDetails ? (
                    <ChevronUp className="h-4 w-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  )}
                </button>

                {showDetails && (
                  <div className="border-t border-slate-200 p-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                        Assessment Attempts
                      </h4>
                      {(data.assessment_attempts || []).length === 0 ? (
                        <p className="text-xs text-slate-500">No assessments submitted yet.</p>
                      ) : (
                        <div className="space-y-2">
                          {data.assessment_attempts.map((a) => (
                            <div
                              key={a.id}
                              className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-xs"
                            >
                              <div>
                                <div className="font-semibold text-slate-900">
                                  {a.assessment_title}
                                </div>
                                <div className="text-slate-500">Attempt #{a.attempt_number}</div>
                              </div>
                              <span className="rounded-md bg-blue-50 px-2.5 py-1 font-bold text-blue-700">
                                {a.total_score}%
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                        Recent Activity
                      </h4>
                      {(data.activities || []).length === 0 ? (
                        <p className="text-xs text-slate-500">No recorded activities yet.</p>
                      ) : (
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {data.activities.slice(0, 10).map((act) => (
                            <div
                              key={act.id}
                              className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs"
                            >
                              <span className="text-slate-800">{act.title}</span>
                              <span className="shrink-0 text-slate-400">
                                {new Date(act.occurred_at).toLocaleDateString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          )
        )}
      </div>
    </EmployeeShell>
  );
}
