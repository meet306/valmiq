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
  Compass,
  Flame,
  Gamepad2,
  Sparkles,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import { fetchMyAnalytics, updateRecommendationStatus } from '../../services/platform';
import EmployeeShell from './EmployeeShell';

function getSkillStatusPill(comp) {
  if (!comp.assessed) {
    return { label: 'Not Tested Yet', cls: 'bg-slate-100 text-slate-600' };
  }
  if (comp.score >= 75) {
    return { label: 'Strong', cls: 'bg-emerald-100 text-emerald-700' };
  }
  if (comp.score >= 70) {
    return { label: 'On Track', cls: 'bg-blue-100 text-blue-700' };
  }
  return { label: 'Needs Practice', cls: 'bg-amber-100 text-amber-800' };
}

export default function EmployeeOverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showDetails, setShowDetails] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await fetchMyAnalytics({});
      setData(result);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleRecommendationAction = async (recId, nextStatus) => {
    try {
      await updateRecommendationStatus(recId, nextStatus);
      await loadAnalytics();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const assessDone = (data?.submitted_assessments_count || 0) > 0;
  const modDoneCount = data?.module_progress?.completed_count || 0;
  const modAssignedCount = data?.module_progress?.assigned_count || 0;
  const gameDone = (data?.game_summary?.total_attempts || 0) > 0;
  const gam = data?.gamification || {};
  const unlockedBadges = (gam.badge_catalog || []).filter((b) => b.unlocked);

  // Determine the clearest next step for a first-time or active learner.
  let nextAction = {
    title: 'Take your first AI Skill Assessment',
    desc: 'Answer 16 short real-world scenarios (~15 min) to measure your baseline across all 8 AI skills.',
    cta: 'Start Assessment',
    to: '/employee/learning',
  };
  if (assessDone && modDoneCount < modAssignedCount) {
    nextAction = {
      title: `Continue your Training Courses (${modDoneCount}/${modAssignedCount} done)`,
      desc: 'Watch video briefings, inspect visual diagrams, and pass short module quizzes to earn XP.',
      cta: 'Open Learning Hub',
      to: '/employee/learning',
    };
  } else if (assessDone && !gameDone) {
    nextAction = {
      title: 'Try a 2-Minute Practice Drill in Skill Arena',
      desc: 'Sharpen your instincts in interactive mini-games, boost your streak, and unlock new badges.',
      cta: 'Enter Skill Arena',
      to: '/employee/arena',
    };
  } else if (assessDone) {
    nextAction = {
      title: 'Keep building your AI Mastery Streak',
      desc: 'Retake assessments to track improvement or climb the employee leaderboard in Skill Arena.',
      cta: 'Play Skill Arena',
      to: '/employee/arena',
    };
  }

  return (
    <EmployeeShell title="Home">
      <div className="space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading your learning space...
          </div>
        ) : (
          data && (
            <>
              {/* Hero Welcome + Score Ring + Next Action */}
              <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-900 p-6 sm:p-8 text-white shadow-lg">
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
                  <div className="lg:col-span-8 space-y-4">
                    <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-blue-200">
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                      {user?.organization?.name || 'Velmiq'} Learning Workspace
                    </div>
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                        Hi {user?.full_name?.split(' ')[0] || 'there'}, here&apos;s what to do next
                      </h2>
                      <p className="mt-1.5 max-w-2xl text-sm text-blue-100/90">
                        {nextAction.desc}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <Link
                        to={nextAction.to}
                        className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-blue-400 transition"
                      >
                        {nextAction.cta}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link
                        to="/employee/arena"
                        className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/20 transition"
                      >
                        <Trophy className="h-4 w-4 text-amber-300" />
                        Skill Arena ({gam.xp_total || 0} XP)
                      </Link>
                    </div>
                  </div>

                  {/* Clean Right Summary Pill Cards */}
                  <div className="lg:col-span-4 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                      <div className="text-xs font-medium text-blue-200">Velmiq Score</div>
                      <div className="mt-1 text-3xl font-extrabold">
                        {data.velmiq_score !== null ? `${data.velmiq_score}%` : 'New'}
                      </div>
                      <div className="mt-1 text-[11px] text-blue-100/80">
                        {data.velmiq_score !== null
                          ? `${data.assessed_competencies_count} of 8 skills tested`
                          : 'Take 1st exam to score'}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                      <div className="flex items-center justify-between text-xs font-medium text-blue-200">
                        <span>Level {gam.level || 1}</span>
                        <Flame className="h-4 w-4 text-amber-400" />
                      </div>
                      <div className="mt-1 text-2xl font-extrabold">
                        {gam.xp_total || 0} <span className="text-sm font-semibold">XP</span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                        <div
                          className="h-full rounded-full bg-emerald-400"
                          style={{ width: `${gam.level_progress_percent || 0}%` }}
                        />
                      </div>
                      <div className="mt-1 text-[11px] text-blue-100/80">
                        {gam.current_streak_days || 0}-day streak
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Guided 3-Step Roadmap — Crystal Clear for First-Time Visitors */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                  <div className="flex items-center gap-2">
                    <Compass className="h-5 w-5 text-blue-600" />
                    <h3 className="text-base font-bold text-slate-900">
                      How Velmiq Works (Your 3-Step Path)
                    </h3>
                  </div>
                  <span className="text-xs text-slate-500">
                    Follow each step in order
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Link
                    to="/employee/learning"
                    className={`group rounded-xl border p-4 transition ${
                      assessDone
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : 'border-blue-200 bg-blue-50/40 hover:border-blue-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                        1
                      </span>
                      {assessDone ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <ClipboardCheck className="h-5 w-5 text-blue-600" />
                      )}
                    </div>
                    <div className="mt-3 font-bold text-slate-900">
                      Check Your AI Score
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      Open <strong>Learning Hub → Assessments</strong> to measure your strengths and skill gaps across 8 AI areas.
                    </p>
                    <div className="mt-3 text-xs font-semibold text-blue-700 group-hover:underline">
                      {assessDone
                        ? `${data.submitted_assessments_count} completed • View or Retake →`
                        : 'Start first assessment →'}
                    </div>
                  </Link>

                  <Link
                    to="/employee/learning"
                    className={`group rounded-xl border p-4 transition ${
                      modDoneCount > 0
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : 'border-slate-200 bg-slate-50/50 hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                        2
                      </span>
                      {modDoneCount > 0 ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <BookOpen className="h-5 w-5 text-indigo-600" />
                      )}
                    </div>
                    <div className="mt-3 font-bold text-slate-900">
                      Learn with Videos &amp; Quizzes
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      Watch short video briefings, explore architecture diagrams, and pass the 4-question mastery quiz.
                    </p>
                    <div className="mt-3 text-xs font-semibold text-indigo-700 group-hover:underline">
                      {modDoneCount} of {modAssignedCount} courses completed →
                    </div>
                  </Link>

                  <Link
                    to="/employee/arena"
                    className={`group rounded-xl border p-4 transition ${
                      gameDone
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : 'border-slate-200 bg-slate-50/50 hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">
                        3
                      </span>
                      {gameDone ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <Gamepad2 className="h-5 w-5 text-amber-600" />
                      )}
                    </div>
                    <div className="mt-3 font-bold text-slate-900">
                      Practice in Skill Arena
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      Play quick scenario drills, unlock achievement badges, and climb your team&apos;s XP leaderboard.
                    </p>
                    <div className="mt-3 text-xs font-semibold text-amber-700 group-hover:underline">
                      {unlockedBadges.length} badges unlocked • Play drills →
                    </div>
                  </Link>
                </div>
              </div>

              {/* Clean 8 AI Skills Overview + Suggested Next Courses */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm lg:col-span-8">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Your 8 AI Skills
                      </h3>
                      <p className="text-xs text-slate-500">
                        Updated automatically whenever you submit an assessment
                      </p>
                    </div>
                    <Link
                      to="/employee/learning"
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                      Improve skills →
                    </Link>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {data.competencies.map((comp) => {
                      const pill = getSkillStatusPill(comp);
                      return (
                        <div
                          key={comp.key}
                          className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {comp.label}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${pill.cls}`}
                            >
                              {comp.assessed ? `${comp.score}%` : pill.label}
                            </span>
                          </div>
                          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                            <div
                              className={`h-full rounded-full transition-all ${
                                !comp.assessed
                                  ? 'bg-slate-300'
                                  : comp.score >= 75
                                  ? 'bg-emerald-500'
                                  : comp.score >= 70
                                  ? 'bg-blue-600'
                                  : 'bg-amber-500'
                              }`}
                              style={{ width: `${comp.assessed ? comp.score : 0}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right Column: Recommendations + Badges */}
                <div className="space-y-6 lg:col-span-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="text-base font-bold text-slate-900">
                      Focus Recommendations
                    </h3>
                    {data.recommendations.length === 0 ? (
                      <p className="mt-2 text-xs leading-relaxed text-slate-500">
                        {assessDone
                          ? 'Great job! All your tested skills meet the 70% target.'
                          : 'Complete your first assessment to get personalized course recommendations.'}
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2.5">
                        {data.recommendations.slice(0, 3).map((rec) => (
                          <div
                            key={rec.id}
                            className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-xs"
                          >
                            <div className="font-bold text-slate-900">
                              {rec.competency_label}
                            </div>
                            <p className="mt-0.5 text-slate-600">{rec.reason}</p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              <Link
                                to="/employee/learning"
                                className="rounded-md bg-slate-900 px-2.5 py-1 font-semibold text-white hover:bg-blue-600"
                              >
                                Open Course
                              </Link>
                              {rec.status === 'OPEN' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRecommendationAction(rec.id, 'DISMISSED')
                                  }
                                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-slate-600 hover:bg-slate-50"
                                >
                                  Dismiss
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Award className="h-4 w-4 text-amber-500" />
                        <h3 className="text-base font-bold text-slate-900">
                          Recent Badges
                        </h3>
                      </div>
                      <Link
                        to="/employee/arena"
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                      >
                        See all {gam.badge_catalog?.length || 10} →
                      </Link>
                    </div>
                    {unlockedBadges.length === 0 ? (
                      <p className="mt-2 text-xs text-slate-500">
                        Finish a lesson, quiz, or Skill Arena drill to unlock your first badge!
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2">
                        {unlockedBadges.slice(0, 3).map((b) => (
                          <div
                            key={b.badge_key}
                            className="rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs"
                          >
                            <div className="font-bold text-slate-900">
                              {b.badge_name}
                            </div>
                            <div className="text-slate-600">{b.description}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Optional Collapsible Detailed History (Clean by Default!) */}
              <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowDetails((v) => !v)}
                  className="flex w-full items-center justify-between px-6 py-4 text-left hover:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-slate-500" />
                    <span className="text-sm font-semibold text-slate-900">
                      Assessment History, Score Formula &amp; Activity Log
                    </span>
                  </div>
                  {showDetails ? (
                    <ChevronUp className="h-4 w-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  )}
                </button>

                {showDetails && (
                  <div className="border-t border-slate-200 p-6 space-y-6">
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 mb-3">
                          Past Assessments
                        </h4>
                        {data.assessment_history.length === 0 ? (
                          <p className="text-xs text-slate-500">
                            No assessments submitted yet.
                          </p>
                        ) : (
                          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 text-xs">
                            {data.assessment_history.map((item) => (
                              <div
                                key={item.attempt_id}
                                className="flex items-center justify-between px-4 py-2.5"
                              >
                                <div>
                                  <div className="font-semibold text-slate-900">
                                    {item.assessment_title} (#{item.attempt_number})
                                  </div>
                                  <div className="text-slate-500">
                                    {new Date(item.submitted_at).toLocaleString()}
                                  </div>
                                </div>
                                <span className="font-bold text-blue-700">
                                  {item.total_score}%
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <h4 className="text-sm font-bold text-slate-900 mb-3">
                          Recent Learning Activity
                        </h4>
                        {data.recent_activities.length === 0 ? (
                          <p className="text-xs text-slate-500">
                            No activities recorded yet.
                          </p>
                        ) : (
                          <div className="max-h-56 divide-y divide-slate-200 overflow-y-auto rounded-xl border border-slate-200 text-xs">
                            {data.recent_activities.slice(0, 10).map((act) => (
                              <div key={act.id} className="px-4 py-2.5">
                                <div className="font-medium text-slate-800">
                                  {act.title}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {new Date(act.occurred_at).toLocaleString()}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {data.metric_definitions && (
                      <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-xs text-slate-700 space-y-1">
                        <div className="font-bold text-slate-900">
                          How Your Score Is Calculated
                        </div>
                        {Object.entries(data.metric_definitions).map(([k, desc]) => (
                          <div key={k}>
                            <span className="font-semibold capitalize text-slate-900">
                              {k.replace(/_/g, ' ')}:
                            </span>{' '}
                            {desc}
                          </div>
                        ))}
                      </div>
                    )}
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
