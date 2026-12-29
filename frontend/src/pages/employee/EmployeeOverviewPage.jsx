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
  Trophy,
} from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import {
  fetchMyAnalytics,
  fetchMyAssessments,
  fetchMyModules,
} from '../../services/platform';
import EmployeeShell from './EmployeeShell';

export default function EmployeeOverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [modules, setModules] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showHistory, setShowHistory] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [analyticsRes, modList, assessList] = await Promise.all([
        fetchMyAnalytics({}),
        fetchMyModules(),
        fetchMyAssessments(),
      ]);
      setData(analyticsRes);
      setModules(modList || []);
      setAssessments(assessList || []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const assessDone = (data?.submitted_assessments_count || 0) > 0;
  const modDoneCount = data?.module_progress?.completed_count || 0;
  const modByComp = Object.fromEntries((modules || []).map((m) => [m.competency_key, m]));
  const competencies = data?.competencies || [];

  const skillStates = competencies.map((c) => {
    const mod = modByComp[c.key];
    const courseDone = mod?.status === 'COMPLETED';
    const scoreStrong = c.assessed && (c.score || 0) >= 80;
    const isGap = c.assessed && (c.score || 0) < 80 && !courseDone;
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
  const totalSkillsCount = skillStates.length || 0;
  const allMastered = totalSkillsCount > 0 && masteredCount === totalSkillsCount;
  const totalModulesCount = (modules || []).length;
  const pendingUniversal = (assessments || []).find(
    (a) => a.is_universal && (a.attempts_count || 0) === 0
  );
  const aiAnalysis = data?.latest_ai_analysis || null;
  const recommendations = (data?.recommendations || []).filter(
    (r) => r.status !== 'DISMISSED'
  );

  const certCount = (assessments || []).filter((a) => (a.latest_score || 0) >= 80).length;
  const gam = data?.gamification || {};
  const unlockedBadges = (gam.badge_catalog || []).filter((b) => b.unlocked);

  let nextStep = {
    pill: 'Step 1 of 3 · Universal Skill Check',
    title: pendingUniversal
      ? `Start with ${pendingUniversal.title}`
      : 'Take your assigned baseline check first',
    desc: 'Complete this diagnostic so Velmiq can analyze your answers, detect any skill gaps, and build a targeted course & exam plan.',
    cta: 'Start Universal Test',
    to: '/employee/assessments',
  };
  if (assessDone && gapSkills.length > 0) {
    nextStep = {
      pill: `Step 2 of 3 · ${gapSkills.length} Skill Gap(s) Found`,
      title: `Next up: ${gapSkills[0].label}`,
      desc: `You scored ${gapSkills[0].score}% on this skill. Study the assigned video & files and pass its practice test before certification.`,
      cta: 'Open Recommended Course',
      to: `/employee/courses?skill=${gapSkills[0].key}`,
    };
  } else if (assessDone && !allMastered) {
    nextStep = {
      pill: `Step 2 of 3 · ${masteredCount} of ${totalSkillsCount} Skills Ready`,
      title: 'Finish your remaining courses',
      desc: `Complete each remaining lesson, study guide, and mastery check to build readiness across all ${totalSkillsCount} workplace skills.`,
      cta: 'Continue Courses',
      to: '/employee/courses',
    };
  } else if (allMastered) {
    nextStep = {
      pill: `All ${totalSkillsCount} Skills Complete`,
      title: `Great job — all ${totalSkillsCount} skills mastered`,
      desc: 'Test your speed in the Skill Arena, download your certificates, or check your rank on the team leaderboard.',
      cta: 'View Certificates',
      to: '/employee/certificates',
    };
  }

  const headerRight = data ? (
    <Link
      to="/employee/arena"
      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
    >
      <Flame className="h-3.5 w-3.5 text-amber-500" />
      <span>{gam.xp_total || 0} XP</span>
      <span className="text-slate-300">|</span>
      <span>{gam.current_streak_days || 0}d streak</span>
    </Link>
  ) : null;

  return (
    <EmployeeShell title="Overview" headerRight={headerRight}>
      <div className="space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading your workspace...
          </div>
        ) : (
          data && (
            <>
              {/* Top Next-Step Focus Card */}
              <div className="rounded-2xl border border-slate-200 border-l-4 border-l-blue-600 bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="max-w-2xl space-y-2.5">
                    <span className="inline-block rounded-full border border-blue-200 bg-blue-50 px-3 py-0.5 text-xs font-semibold text-blue-700">
                      {nextStep.pill}
                    </span>
                    <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                      Hi {user?.full_name?.split(' ')[0] || 'there'}, {nextStep.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-slate-600">
                      {nextStep.desc}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <Link
                      to={nextStep.to}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                    >
                      {nextStep.cta}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/employee/arena"
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <Trophy className="h-4 w-4 text-amber-500" />
                      Skill Arena
                    </Link>
                  </div>
                </div>
              </div>

              {/* 4 Clean Key Metrics */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="text-xs font-medium text-slate-500">Velmiq Score</div>
                  <div className="mt-1.5 text-3xl font-extrabold tabular-nums text-slate-900">
                    {data.velmiq_score !== null ? `${data.velmiq_score}%` : '—'}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {data.assessment_status === 'ASSESSED'
                      ? `${data.submitted_assessments_count} exam(s) taken`
                      : 'Take Baseline first'}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="text-xs font-medium text-slate-500">Skills Ready</div>
                  <div className="mt-1.5 text-3xl font-extrabold tabular-nums text-slate-900">
                    {masteredCount}/{totalSkillsCount}
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{
                        width: `${totalSkillsCount ? (masteredCount / totalSkillsCount) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="text-xs font-medium text-slate-500">Certificates (80%+)</div>
                  <div className="mt-1.5 text-3xl font-extrabold tabular-nums text-blue-600">
                    {certCount}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {unlockedBadges.length}/{gam.badge_catalog?.length || 10} badges earned
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="text-xs font-medium text-slate-500">Practice XP</div>
                  <div className="mt-1.5 text-3xl font-extrabold tabular-nums text-slate-900">
                    {gam.xp_total || 0}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Level {gam.level || 1} · {gam.current_streak_days || 0}d streak
                  </div>
                </div>
              </div>

              {/* 3-Step Journey Cards */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Link
                  to="/employee/assessments"
                  className={`group rounded-2xl border p-5 transition hover:shadow-sm ${
                    assessDone
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-blue-300 bg-blue-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold ${
                        assessDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-blue-600 text-white'
                      }`}
                    >
                      {assessDone ? <CheckCircle2 className="h-4 w-4" /> : '1'}
                    </span>
                    <ClipboardCheck className="h-4 w-4 text-slate-400 group-hover:text-blue-600" />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-slate-900">
                    Step 1 · Baseline &amp; Exams
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Take the baseline check and 80%+ certification exams.
                  </p>
                  <div className="mt-3 text-xs font-semibold text-blue-700">
                    {assessDone ? `Completed (${data.velmiq_score}%) →` : 'Open Exam Center →'}
                  </div>
                </Link>

                <Link
                  to="/employee/courses"
                  className={`group rounded-2xl border p-5 transition hover:shadow-sm ${
                    allMastered
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : assessDone
                      ? 'border-blue-300 bg-blue-50/40'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold ${
                        allMastered
                          ? 'bg-emerald-600 text-white'
                          : assessDone
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {allMastered ? <CheckCircle2 className="h-4 w-4" /> : '2'}
                    </span>
                    <BookOpen className="h-4 w-4 text-slate-400 group-hover:text-blue-600" />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-slate-900">
                    Step 2 · Video Courses
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Watch short YouTube lessons and pass hands-on skill tests.
                  </p>
                  <div className="mt-3 text-xs font-semibold text-blue-700">
                    {gapSkills.length > 0
                      ? `${gapSkills.length} priority gap course(s) →`
                      : `${modDoneCount}/${totalModulesCount} courses completed →`}
                  </div>
                </Link>

                <Link
                  to="/employee/certificates"
                  className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-xs font-bold text-amber-800">
                      3
                    </span>
                    <Award className="h-4 w-4 text-slate-400 group-hover:text-amber-600" />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-slate-900">
                    Step 3 · Certificates &amp; Badges
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Print earned 80%+ certificates and view achievement badges.
                  </p>
                  <div className="mt-3 text-xs font-semibold text-blue-700">
                    {certCount} certificate(s) · {unlockedBadges.length} badge(s) →
                  </div>
                </Link>
              </div>

              {/* Personalized Skill-Gap Coach & Recommendations */}
              {(aiAnalysis || recommendations.length > 0) && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Personalized Skill-Gap &amp; Study Plan
                      </h3>
                      <p className="text-xs text-slate-500">
                        {aiAnalysis?.provider === 'groq'
                          ? 'Generated from your latest assessment using Velmiq AI Coach (Groq).'
                          : 'Generated directly from your latest competency rubric scores.'}
                      </p>
                    </div>
                    <Link
                      to="/employee/assessments"
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      View Test Review →
                    </Link>
                  </div>

                  {aiAnalysis?.overall_summary && (
                    <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/50 p-4 text-sm text-slate-800">
                      {aiAnalysis.overall_summary}
                    </div>
                  )}

                  {aiAnalysis?.skill_gaps?.length > 0 ? (
                    <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                      {aiAnalysis.skill_gaps.map((gap) => (
                        <div
                          key={gap.competency_key}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/30 p-4"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold text-slate-900">
                                {gap.competency_label || gap.competency_key}
                              </span>
                              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                                {gap.score}% · {gap.priority || 'GAP'}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs text-slate-700">{gap.gap_reason}</p>
                            {gap.study_plan && (
                              <p className="mt-1 text-xs font-medium text-slate-800">
                                Next: {gap.study_plan}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {gap.recommended_module_id && (
                              <Link
                                to={`/employee/courses?skill=${gap.competency_key}`}
                                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                              >
                                Open Course →
                              </Link>
                            )}
                            {gap.recommended_assessment_id && (
                              <Link
                                to="/employee/assessments"
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                Certification Exam
                              </Link>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    recommendations.length > 0 && (
                      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                        {recommendations.slice(0, 4).map((rec) => (
                          <div
                            key={rec.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900">
                                {rec.competency_label}
                              </div>
                              <div className="mt-0.5 text-xs text-slate-600">{rec.reason}</div>
                            </div>
                            <Link
                              to={`/employee/courses?skill=${rec.competency_key}`}
                              className="shrink-0 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                            >
                              Study →
                            </Link>
                          </div>
                        ))}
                      </div>
                    )
                  )}
                </div>
              )}

              {/* Clean Full-Width Dynamic Skill Progress Grid */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Your {totalSkillsCount} Workplace Skills
                    </h3>
                    <p className="text-xs text-slate-500">
                      Complete the course + test or score 80%+ on the certification exam to master each skill.
                    </p>
                  </div>
                  <Link
                    to="/employee/courses"
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Open All Courses →
                  </Link>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {skillStates.map((comp) => {
                    const pill = comp.mastered
                      ? { label: 'Ready', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                      : comp.isGap
                      ? { label: `Gap · ${comp.score}%`, cls: 'bg-amber-50 text-amber-800 border-amber-200' }
                      : { label: 'Not Tested', cls: 'bg-slate-100 text-slate-600 border-slate-200' };

                    const barPct =
                      comp.courseDone && (!comp.assessed || (comp.score || 0) < 80)
                        ? 100
                        : comp.assessed
                        ? comp.score
                        : 0;

                    return (
                      <div
                        key={comp.key}
                        className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/40 p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900 leading-snug">
                            {comp.label}
                          </span>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${pill.cls}`}
                          >
                            {pill.label}
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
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
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span>
                              {comp.assessed ? `Score: ${comp.score}%` : 'Pending test'}
                            </span>
                            <Link
                              to={`/employee/courses?skill=${comp.key}`}
                              className="font-semibold text-blue-600 hover:underline"
                            >
                              {comp.isGap ? 'Fix Gap →' : comp.courseDone ? 'Review →' : 'Open →'}
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Collapsible Recent Activity */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <button
                  type="button"
                  onClick={() => setShowHistory((prev) => !prev)}
                  className="flex w-full items-center justify-between px-6 py-4 text-left transition hover:bg-slate-50"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      Recent Scores &amp; Activity
                    </div>
                    <div className="text-xs text-slate-500">
                      See past exam scores and recent learning steps
                    </div>
                  </div>
                  {showHistory ? (
                    <ChevronUp className="h-4 w-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  )}
                </button>

                {showHistory && (
                  <div className="grid grid-cols-1 gap-6 border-t border-slate-200 p-6 lg:grid-cols-2">
                    <div>
                      <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                        Submitted Exams
                      </h4>
                      {(data.assessment_attempts || []).length === 0 ? (
                        <p className="text-xs text-slate-500">No exams taken yet.</p>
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
                      <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                        Activity Timeline
                      </h4>
                      {(data.activities || []).length === 0 ? (
                        <p className="text-xs text-slate-500">No activity recorded yet.</p>
                      ) : (
                        <div className="max-h-60 space-y-2 overflow-y-auto">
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
