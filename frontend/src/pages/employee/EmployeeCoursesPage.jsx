import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  CheckSquare,
  Clock,
  FileText,
  Keyboard,
  Play,
  PlayCircle,
  Square,
  Trophy,
  Zap,
} from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import VideoLessonPlayer from '../../components/VideoLessonPlayer';
import {
  QuestionTypeBadge,
  RubricFeedbackBlock,
  findMatchingCertExam,
} from '../../components/employee/QuestionWidgets';
import { extractApiError } from '../../services/api';
import {
  completeMyModuleLesson,
  fetchMyAnalytics,
  fetchMyAssessments,
  fetchMyModules,
  startMyModule,
  submitMyModuleQuiz,
} from '../../services/platform';
import EmployeeShell from './EmployeeShell';

const LEVEL_BADGE = {
  FOUNDATION: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  INTERMEDIATE: 'bg-blue-50 text-blue-700 border-blue-200',
  ADVANCED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

export default function EmployeeCoursesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState('all'); // 'all' | 'gaps' | 'completed'
  const [analytics, setAnalytics] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Course Studio State
  const [activeModule, setActiveModule] = useState(null);
  const [activeLessonId, setActiveLessonId] = useState('');
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [quizInlineError, setQuizInlineError] = useState('');
  const [savingAction, setSavingAction] = useState(false);
  const quizTopRef = useRef(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [assessList, modList, analyticsData] = await Promise.all([
        fetchMyAssessments(),
        fetchMyModules(),
        fetchMyAnalytics({}),
      ]);
      setAssessments(assessList || []);
      setModules(modList || []);
      setAnalytics(analyticsData || null);
      return { assessList, modList, analyticsData };
    } catch (err) {
      setError(extractApiError(err));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const openModuleStudio = useCallback(
    async (mod) => {
      setError('');
      setSuccess('');
      setQuizResult(null);
      setQuizInlineError('');
      setQuizAnswers({});

      if (mod.status === 'ASSIGNED') {
        try {
          await startMyModule(mod.assignment_id);
          await loadData();
        } catch {
          // Non-fatal telemetry failure
        }
      }
      setActiveModule(mod);
      if (mod.lessons?.length > 0) {
        const nextLesson =
          mod.lessons.find((l) => !(mod.completed_lesson_ids || []).includes(l.id)) ||
          mod.lessons[0];
        setActiveLessonId(nextLesson.id);
      } else {
        setActiveLessonId('__quiz__');
      }
    },
    [loadData]
  );

  useEffect(() => {
    loadData().then((res) => {
      const skillParam = searchParams.get('skill');
      if (skillParam && res?.modList?.length) {
        const match = res.modList.find((m) => m.competency_key === skillParam);
        if (match) {
          setSearchParams({}, { replace: true });
          openModuleStudio(match);
        }
      }
    });
  }, [loadData, searchParams, setSearchParams, openModuleStudio]);

  const handleCompleteLesson = async (lessonId) => {
    if (!activeModule) return;
    setSavingAction(true);
    setError('');
    try {
      const updatedRes = await completeMyModuleLesson(activeModule.assignment_id, lessonId);
      const refreshed = await loadData();
      const updatedMod = refreshed?.modList?.find(
        (m) => m.assignment_id === activeModule.assignment_id
      );
      if (updatedMod) setActiveModule(updatedMod);

      setSuccess('Step completed (+15 XP)! Moving to the next step.');
      const lessons = activeModule.lessons || [];
      const curIdx = lessons.findIndex((l) => l.id === lessonId);
      if (curIdx >= 0 && curIdx + 1 < lessons.length) {
        setActiveLessonId(lessons[curIdx + 1].id);
      } else if (activeModule.quiz_questions?.length > 0) {
        setActiveLessonId('__quiz__');
      } else if (updatedRes.status === 'COMPLETED') {
        setSuccess(`Completed "${activeModule.title}" (+${activeModule.xp_reward} XP)!`);
      }
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSavingAction(false);
    }
  };

  const isQuizQAnswered = (q) => {
    const val = quizAnswers[q.id];
    const qType = q.type || 'mcq';
    if (qType === 'typing') {
      return typeof val === 'string' && val.trim().length >= (q.min_length || 20);
    }
    if (qType === 'multi_select') {
      return Array.isArray(val) && val.length > 0;
    }
    return typeof val === 'number';
  };

  const handleSubmitQuiz = async (e) => {
    e.preventDefault();
    if (!activeModule) return;
    const qs = activeModule.quiz_questions || [];
    const unanswered = qs.filter((q) => !isQuizQAnswered(q));
    if (unanswered.length > 0) {
      setQuizInlineError(
        `Please complete all ${qs.length} questions (check minimum length for typed answers) before submitting.`
      );
      quizTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    setSavingAction(true);
    setQuizInlineError('');
    setError('');
    setSuccess('');
    try {
      const payloadAnswers = qs.map((q) => {
        const val = quizAnswers[q.id];
        const qType = q.type || 'mcq';
        if (qType === 'typing') {
          return { question_id: q.id, text_answer: String(val).trim() };
        }
        if (qType === 'multi_select') {
          return { question_id: q.id, selected_indices: val };
        }
        return { question_id: q.id, selected_index: Number(val) };
      });

      const res = await submitMyModuleQuiz(activeModule.assignment_id, {
        answers: payloadAnswers,
      });
      setQuizResult(res);
      if (res.passed) {
        setSuccess(
          `Skill Test passed (${res.score}%)! "${activeModule.title}" completed (+${activeModule.xp_reward} XP).`
        );
      } else {
        setQuizInlineError(
          `Scored ${res.score}% (need 60%+ to pass). Review feedback below and try again.`
        );
      }
      const refreshed = await loadData();
      const updated = refreshed?.modList?.find(
        (m) => m.assignment_id === activeModule.assignment_id
      );
      if (updated) setActiveModule(updated);
      setTimeout(() => {
        quizTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } catch (err) {
      setQuizInlineError(extractApiError(err));
    } finally {
      setSavingAction(false);
    }
  };

  const compScoreMap = Object.fromEntries(
    (analytics?.competencies || []).map((c) => [c.key, c])
  );

  const enrichedModules = modules
    .map((m) => {
      const compInfo = compScoreMap[m.competency_key];
      const baselineScore = compInfo?.assessed ? compInfo.score : null;
      const isCompleted = m.status === 'COMPLETED';
      const isGap = baselineScore !== null && baselineScore < 80 && !isCompleted;
      const certExam = findMatchingCertExam(m.competency_key, assessments);
      const certEarned = (certExam?.latest_score || 0) >= 80;
      return {
        ...m,
        baselineScore,
        isGap,
        certExam,
        certEarned,
      };
    })
    .sort((a, b) => {
      if (a.isGap !== b.isGap) return a.isGap ? -1 : 1;
      if (a.status === 'IN_PROGRESS' && b.status !== 'IN_PROGRESS') return -1;
      if (b.status === 'IN_PROGRESS' && a.status !== 'IN_PROGRESS') return 1;
      return 0;
    });

  const gapCount = enrichedModules.filter((m) => m.isGap).length;
  const completedCount = enrichedModules.filter((m) => m.status === 'COMPLETED').length;

  const visibleModules = enrichedModules.filter((m) => {
    if (filter === 'gaps') return m.isGap;
    if (filter === 'completed') return m.status === 'COMPLETED';
    return true;
  });

  return (
    <EmployeeShell
      title="Video Courses & Skill Tests"
      breadcrumbs={[
        { label: 'Overview', to: '/employee' },
        { label: 'Video Courses' },
      ]}
    >
      <div className="space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

        {/* SPLIT-SCREEN VIDEO COURSE PLAYER */}
        {activeModule ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-blue-700">
                  <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 uppercase">
                    {activeModule.competency_key.replace(/_/g, ' ')}
                  </span>
                  <span className="text-slate-500">+{activeModule.xp_reward} XP</span>
                </div>
                <h2 className="mt-1 truncate text-lg font-bold text-slate-900">
                  {activeModule.title}
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-emerald-700">
                  {Math.round(activeModule.progress_percent || 0)}% Complete
                </span>
                <button
                  type="button"
                  onClick={() => setActiveModule(null)}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  All Courses
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4">
              {/* Left Step Syllabus */}
              <div className="space-y-2 border-b border-slate-200 bg-slate-50 p-4 lg:border-b-0 lg:border-r">
                <div className="px-2 pb-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Course Steps
                </div>
                {(activeModule.lessons || []).map((lesson, idx) => {
                  const done = (activeModule.completed_lesson_ids || []).includes(lesson.id);
                  const selected = activeLessonId === lesson.id;
                  const TypeIcon = lesson.type === 'video' ? PlayCircle : FileText;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => setActiveLessonId(lesson.id)}
                      className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left text-xs transition ${
                        selected
                          ? 'border-blue-600 bg-white shadow-sm'
                          : 'border-transparent hover:bg-white'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <TypeIcon className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      )}
                      <div>
                        <div className="font-semibold text-slate-900">
                          {idx + 1}. {lesson.title}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          ~{lesson.duration_minutes} min
                        </div>
                      </div>
                    </button>
                  );
                })}

                {activeModule.quiz_questions?.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveLessonId('__quiz__')}
                    className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left text-xs transition ${
                      activeLessonId === '__quiz__'
                        ? 'border-indigo-600 bg-white shadow-sm'
                        : 'border-transparent hover:bg-white'
                    }`}
                  >
                    <Zap className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                    <div>
                      <div className="font-semibold text-slate-900">
                        Skill Mastery Test ({activeModule.quiz_questions.length} Qs)
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {activeModule.quiz_score !== null && activeModule.quiz_score !== undefined
                          ? `Best: ${activeModule.quiz_score}%`
                          : 'Typing + Scenarios'}
                      </div>
                    </div>
                  </button>
                )}
              </div>

              {/* Main Stage */}
              <div className="p-6 lg:col-span-3">
                {activeLessonId === '__quiz__' ? (
                  <form ref={quizTopRef} onSubmit={handleSubmitQuiz} className="space-y-6">
                    <div className="border-b border-slate-100 pb-4">
                      <h3 className="text-lg font-bold text-slate-900">
                        Skill Mastery Test (Pass at 60%+)
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Pass this practical test to complete the course and earn +{activeModule.xp_reward} XP.
                      </p>
                    </div>

                    {quizInlineError && (
                      <AlertBanner
                        type="error"
                        message={quizInlineError}
                        onClose={() => setQuizInlineError('')}
                      />
                    )}

                    {quizResult && (
                      <div
                        className={`space-y-3 rounded-xl border p-4 text-sm ${
                          quizResult.passed
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                            : 'border-amber-200 bg-amber-50 text-amber-900'
                        }`}
                      >
                        <div className="font-bold">
                          Result: {quizResult.score}% ({quizResult.correct_count}/
                          {quizResult.total_count} passed) —{' '}
                          {quizResult.passed ? 'Course Completed!' : 'Review below and try again'}
                        </div>
                        {quizResult.passed && (() => {
                          const certExam = findMatchingCertExam(
                            activeModule.competency_key,
                            assessments
                          );
                          if (!certExam) return null;
                          return (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-white p-3 text-xs">
                              <div>
                                <div className="font-bold text-slate-900">
                                  Next Step: {certExam.title}
                                </div>
                                <div className="text-slate-600">
                                  Score 80%+ on the exam to unlock your verified certificate.
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(`/employee/assessments?exam=${certExam.assessment_id}`)
                                }
                                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
                              >
                                <Trophy className="h-3.5 w-3.5" />
                                Go to Certification Exam →
                              </button>
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    <div className="space-y-5">
                      {(activeModule.quiz_questions || []).map((q, qIdx) => {
                        const qType = q.type || 'mcq';
                        const reviewItem = quizResult?.reviews?.find(
                          (r) => r.question_id === q.id
                        );
                        return (
                          <div
                            key={q.id}
                            className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-500">
                                Question {qIdx + 1} of {activeModule.quiz_questions.length}
                              </span>
                              <QuestionTypeBadge type={qType} />
                            </div>
                            <div className="text-sm font-semibold text-slate-900">{q.prompt}</div>

                            {q.snippet && (
                              <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3.5 font-mono text-xs leading-relaxed text-slate-800">
                                {q.snippet}
                              </pre>
                            )}

                            {qType === 'typing' ? (
                              <div className="space-y-1.5">
                                <textarea
                                  rows={4}
                                  value={typeof quizAnswers[q.id] === 'string' ? quizAnswers[q.id] : ''}
                                  onChange={(e) =>
                                    setQuizAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: e.target.value,
                                    }))
                                  }
                                  placeholder={q.placeholder || 'Type your answer here...'}
                                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                                />
                                <div className="text-right text-[11px] font-medium text-slate-500">
                                  {quizAnswers[q.id]?.trim()?.length || 0} / {q.min_length || 20} min chars
                                </div>
                              </div>
                            ) : qType === 'multi_select' ? (
                              <div className="space-y-2">
                                {q.options.map((opt, optIdx) => {
                                  const arr = Array.isArray(quizAnswers[q.id]) ? quizAnswers[q.id] : [];
                                  const picked = arr.includes(optIdx);
                                  return (
                                    <button
                                      key={optIdx}
                                      type="button"
                                      onClick={() =>
                                        setQuizAnswers((prev) => {
                                          const cur = Array.isArray(prev[q.id]) ? prev[q.id] : [];
                                          const next = cur.includes(optIdx)
                                            ? cur.filter((x) => x !== optIdx)
                                            : [...cur, optIdx];
                                          return { ...prev, [q.id]: next };
                                        })
                                      }
                                      className={`flex w-full items-start gap-2.5 rounded-lg border p-3 text-left text-xs transition ${
                                        picked
                                          ? 'border-blue-600 bg-blue-50 font-semibold text-blue-950'
                                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                                      }`}
                                    >
                                      {picked ? (
                                        <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                                      ) : (
                                        <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                                      )}
                                      <span>{opt}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="space-y-2">
                                {q.options.map((opt, optIdx) => {
                                  const picked = quizAnswers[q.id] === optIdx;
                                  return (
                                    <button
                                      key={optIdx}
                                      type="button"
                                      onClick={() =>
                                        setQuizAnswers((prev) => ({
                                          ...prev,
                                          [q.id]: optIdx,
                                        }))
                                      }
                                      className={`flex w-full items-start gap-2.5 rounded-lg border p-3 text-left text-xs transition ${
                                        picked
                                          ? 'border-blue-600 bg-blue-50 font-semibold text-blue-950'
                                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                                      }`}
                                    >
                                      <span className="font-bold">
                                        {String.fromCharCode(65 + optIdx)}.
                                      </span>
                                      <span>{opt}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {reviewItem && (
                              <div className="space-y-2 pt-1">
                                <RubricFeedbackBlock
                                  feedback={reviewItem.feedback}
                                  sampleAnswer={reviewItem.sample_answer}
                                />
                                {reviewItem.explanation && (
                                  <div
                                    className={`rounded-lg border p-3 text-xs ${
                                      reviewItem.is_correct
                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                                        : 'border-rose-200 bg-rose-50 text-rose-900'
                                    }`}
                                  >
                                    <span className="font-bold">
                                      {reviewItem.is_correct ? 'Passed: ' : 'Why: '}
                                    </span>
                                    {reviewItem.explanation}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        disabled={savingAction}
                        className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        {savingAction ? 'Grading Test...' : 'Submit Skill Test'}
                      </button>
                    </div>
                  </form>
                ) : (
                  (() => {
                    const lesson = (activeModule.lessons || []).find(
                      (l) => l.id === activeLessonId
                    );
                    if (!lesson) return null;
                    const isDone = (activeModule.completed_lesson_ids || []).includes(lesson.id);
                    return (
                      <div className="space-y-5">
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                            {lesson.type === 'video' ? 'Video Lesson' : 'Practical Guide'} · ~
                            {lesson.duration_minutes} min
                          </div>
                          <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                            {lesson.title}
                          </h3>
                        </div>

                        {lesson.type === 'video' ? (
                          <VideoLessonPlayer
                            lesson={lesson}
                            videoUrl={lesson.video_url || activeModule.video_url}
                            isCompleted={isDone}
                            onCompleteLesson={() => handleCompleteLesson(lesson.id)}
                          />
                        ) : (
                          <>
                            <div className="whitespace-pre-line rounded-xl border border-slate-200 bg-slate-50 p-5 font-sans text-sm leading-relaxed text-slate-800">
                              {lesson.summary}
                            </div>

                            <div className="flex justify-end">
                              <button
                                type="button"
                                disabled={savingAction}
                                onClick={() => handleCompleteLesson(lesson.id)}
                                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold ${
                                  isDone
                                    ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'bg-blue-600 text-white hover:bg-blue-700'
                                }`}
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                {isDone ? 'Completed' : 'Mark Done & Next Step (+15 XP)'}
                              </button>
                            </div>
                          </>
                        )}

                        {lesson.key_points?.length > 0 && (
                          <div className="rounded-xl border border-slate-200 bg-white p-4">
                            <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
                              Key Takeaways
                            </div>
                            <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                              {lesson.key_points.map((pt, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                                  <span>{pt}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    );
                  })()
                )}
              </div>
            </div>
          </div>
        ) : loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading courses...
          </div>
        ) : (
          /* COURSE CATALOG VIEW */
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {gapCount > 0
                    ? `${gapCount} Priority Gap Course(s) First`
                    : `${completedCount} of ${enrichedModules.length} Courses Completed`}
                </h2>
                <p className="text-xs text-slate-500">
                  Watch the video briefing, review key steps, and pass the skill test to mark each skill ready.
                </p>
              </div>

              <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
                {[
                  { id: 'all', label: `All (${enrichedModules.length})` },
                  { id: 'gaps', label: `Priority Gaps (${gapCount})` },
                  { id: 'completed', label: `Completed (${completedCount})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFilter(t.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      filter === t.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {visibleModules.map((mod) => (
                <div
                  key={mod.assignment_id}
                  className={`group flex flex-col justify-between overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:shadow-md ${
                    mod.isGap ? 'border-amber-300 ring-1 ring-amber-200' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <div className="relative aspect-[16/9] overflow-hidden bg-slate-100">
                      <img
                        src={mod.thumbnail_url || `/media/photos/${mod.competency_key}.jpg`}
                        alt={mod.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <div className="absolute left-3 top-3">
                        {mod.isGap ? (
                          <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 shadow-sm">
                            Priority Gap · {mod.baselineScore}%
                          </span>
                        ) : mod.status === 'COMPLETED' ? (
                          <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 shadow-sm">
                            Completed
                          </span>
                        ) : (
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase shadow-sm ${
                              LEVEL_BADGE[mod.level] || LEVEL_BADGE.INTERMEDIATE
                            }`}
                          >
                            {mod.level || 'INTERMEDIATE'}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2 p-5">
                      <h3 className="text-base font-bold leading-snug text-slate-900">
                        {mod.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> ~{mod.estimated_minutes}m
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <PlayCircle className="h-3.5 w-3.5 text-blue-600" /> Video
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Keyboard className="h-3.5 w-3.5 text-indigo-600" /> Skill Test
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5 border-t border-slate-100 bg-slate-50 px-5 py-3.5">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full ${
                          mod.status === 'COMPLETED' ? 'bg-emerald-500' : 'bg-blue-600'
                        }`}
                        style={{ width: `${mod.progress_percent || 0}%` }}
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openModuleStudio(mod)}
                        className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                          mod.isGap
                            ? 'bg-amber-600 text-white hover:bg-amber-700'
                            : mod.status === 'COMPLETED'
                            ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                      >
                        <Play className="h-3.5 w-3.5" />
                        {mod.status === 'COMPLETED'
                          ? 'Review Course'
                          : mod.isGap
                          ? 'Fix Gap →'
                          : 'Start Course'}
                      </button>

                      {mod.status === 'COMPLETED' && mod.certExam && (
                        <Link
                          to={`/employee/assessments?exam=${mod.certExam.assessment_id}`}
                          className={`inline-flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                            mod.certEarned
                              ? 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                              : 'bg-emerald-600 text-white hover:bg-emerald-700'
                          }`}
                        >
                          <Trophy className="h-3.5 w-3.5" />
                          {mod.certEarned ? 'Certified' : 'Get Cert (80%+)'}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </EmployeeShell>
  );
}
