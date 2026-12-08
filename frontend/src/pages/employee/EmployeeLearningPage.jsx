import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Image as ImageIcon,
  Layers,
  Play,
  Sparkles,
  Video,
  XCircle,
  Zap,
} from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import StatusBadge from '../../components/StatusBadge';
import VideoLessonPlayer from '../../components/VideoLessonPlayer';
import { extractApiError } from '../../services/api';
import {
  completeMyModule,
  completeMyModuleLesson,
  fetchAttemptReview,
  fetchMyAssessments,
  fetchMyModules,
  startMyAssessment,
  startMyModule,
  submitMyAttempt,
  submitMyModuleQuiz,
} from '../../services/platform';
import EmployeeShell from './EmployeeShell';

const LEVEL_BADGE = {
  FOUNDATION: 'bg-emerald-100 text-emerald-800',
  INTERMEDIATE: 'bg-blue-100 text-blue-800',
  ADVANCED: 'bg-purple-100 text-purple-800',
};

export default function EmployeeLearningPage() {
  const [tab, setTab] = useState('modules');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [assessments, setAssessments] = useState([]);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Course Studio (selected training module)
  const [activeModule, setActiveModule] = useState(null);
  const [activeLessonId, setActiveLessonId] = useState('');
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [quizInlineError, setQuizInlineError] = useState('');
  const [savingModuleAction, setSavingModuleAction] = useState(false);
  const quizTopRef = useRef(null);

  // Assessment Studio (taking or reviewing an assessment)
  const [activeAssessment, setActiveAssessment] = useState(null);
  const [activeAttemptId, setActiveAttemptId] = useState('');
  const [activeQIndex, setActiveQIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [assessInlineError, setAssessInlineError] = useState('');
  const [submittingAssess, setSubmittingAssess] = useState(false);
  const [attemptReview, setAttemptReview] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [assessList, modList] = await Promise.all([
        fetchMyAssessments(),
        fetchMyModules(),
      ]);
      setAssessments(assessList || []);
      setModules(modList || []);
      return { assessList, modList };
    } catch (err) {
      setError(extractApiError(err));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // --- Module Course Studio Handlers ---
  const openModuleStudio = async (mod) => {
    setError('');
    setSuccess('');
    setQuizResult(null);
    setQuizInlineError('');
    setQuizAnswers({});
    let targetMod = mod;
    if (mod.status === 'ASSIGNED') {
      try {
        await startMyModule(mod.assignment_id);
        const refreshed = await loadData();
        const updated = refreshed?.modList?.find(
          (m) => m.assignment_id === mod.assignment_id
        );
        if (updated) targetMod = updated;
      } catch (err) {
        setError(extractApiError(err));
      }
    }
    setActiveModule(targetMod);
    const firstLesson = targetMod.lessons?.[0]?.id;
    setActiveLessonId(firstLesson || (targetMod.quiz_questions?.length ? '__quiz__' : '__overview__'));
  };

  const handleCompleteLesson = async (lessonId) => {
    if (!activeModule) return;
    setSavingModuleAction(true);
    setError('');
    try {
      const res = await completeMyModuleLesson(activeModule.assignment_id, lessonId);
      const lessons = activeModule.lessons || [];
      const curIdx = lessons.findIndex((l) => l.id === lessonId);

      const refreshed = await loadData();
      const updated = refreshed?.modList?.find(
        (m) => m.assignment_id === activeModule.assignment_id
      );
      if (updated) setActiveModule(updated);

      if (curIdx >= 0 && curIdx + 1 < lessons.length) {
        setActiveLessonId(lessons[curIdx + 1].id);
      } else if (activeModule.quiz_questions?.length > 0) {
        setActiveLessonId('__quiz__');
      }
      setSuccess(`Lesson completed! Module progress: ${res.progress_percent}%`);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSavingModuleAction(false);
    }
  };

  const handleSubmitModuleQuiz = async (e) => {
    e.preventDefault();
    if (!activeModule) return;
    const questions = activeModule.quiz_questions || [];
    const missingNumbers = [];
    const payloadAnswers = questions.map((q, idx) => {
      const raw = quizAnswers[q.id];
      const parsed = raw === undefined || raw === null || raw === '' ? Number.NaN : Number(raw);
      if (Number.isNaN(parsed)) {
        missingNumbers.push(idx + 1);
      }
      return {
        question_id: q.id,
        selected_index: parsed,
      };
    });

    if (missingNumbers.length > 0) {
      const msg = `Please answer question(s) #${missingNumbers.join(', ')} before submitting.`;
      setQuizInlineError(msg);
      setError(msg);
      return;
    }

    setSavingModuleAction(true);
    setQuizInlineError('');
    setError('');
    setSuccess('');
    try {
      const res = await submitMyModuleQuiz(activeModule.assignment_id, {
        answers: payloadAnswers,
      });
      setQuizResult(res);
      if (res.passed) {
        setSuccess(
          `Quiz passed (${res.score}%)! Module "${activeModule.title}" completed (+${activeModule.xp_reward} XP).`
        );
      } else {
        const failMsg = `Quiz score ${res.score}% (need 60%+ to pass). Review the explanations and try again!`;
        setQuizInlineError(failMsg);
        setError(failMsg);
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
      const msg = extractApiError(err);
      setQuizInlineError(msg);
      setError(msg);
    } finally {
      setSavingModuleAction(false);
    }
  };

  const handleDirectModuleComplete = async (mod) => {
    setSavingModuleAction(true);
    setError('');
    try {
      await completeMyModule(mod.assignment_id);
      setSuccess(`Completed "${mod.title}" (+${mod.xp_reward} XP).`);
      const refreshed = await loadData();
      const updated = refreshed?.modList?.find(
        (m) => m.assignment_id === mod.assignment_id
      );
      if (updated) setActiveModule(updated);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSavingModuleAction(false);
    }
  };

  // --- Assessment Studio Handlers ---
  const handleStartAssessment = async (item) => {
    setError('');
    setSuccess('');
    setAttemptReview(null);
    setAssessInlineError('');
    try {
      const started = await startMyAssessment(item.assessment_id);
      setActiveAssessment(item);
      setActiveAttemptId(started.attempt_id);
      setActiveQIndex(0);
      setAnswers({});
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleOpenLastReview = async (attemptId) => {
    setError('');
    try {
      const rev = await fetchAttemptReview(attemptId);
      setAttemptReview(rev);
      setActiveAssessment(null);
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleSubmitAssessment = async (e) => {
    e.preventDefault();
    if (!activeAssessment || !activeAttemptId) return;
    setError('');
    setAssessInlineError('');
    const missingNums = [];
    const payloadAnswers = activeAssessment.questions.map((q, idx) => {
      const raw = answers[q.id];
      const parsed = raw === undefined || raw === null || raw === '' ? Number.NaN : Number(raw);
      if (Number.isNaN(parsed)) {
        missingNums.push(idx + 1);
      }
      return {
        question_id: q.id,
        selected_option_index: parsed,
      };
    });
    if (missingNums.length > 0) {
      const msg = `Please answer question(s) #${missingNums.join(', ')} before submitting.`;
      setAssessInlineError(msg);
      setError(msg);
      return;
    }

    setSubmittingAssess(true);
    try {
      const reviewRes = await submitMyAttempt(activeAttemptId, {
        answers: payloadAnswers,
      });
      setSuccess(
        `Assessment "${activeAssessment.title}" graded: ${reviewRes.total_score}%!`
      );
      setActiveAssessment(null);
      setActiveAttemptId('');
      setAttemptReview(reviewRes);
      await loadData();
    } catch (err) {
      const msg = extractApiError(err);
      setAssessInlineError(msg);
      setError(msg);
    } finally {
      setSubmittingAssess(false);
    }
  };

  const completedModCount = modules.filter((m) => m.status === 'COMPLETED').length;
  const completedAssessCount = assessments.filter((a) => a.attempts_count > 0).length;

  const filteredModules = modules.filter((m) => {
    if (statusFilter === 'TODO') return m.status !== 'COMPLETED';
    if (statusFilter === 'COMPLETED') return m.status === 'COMPLETED';
    return true;
  });

  const filteredAssessments = assessments.filter((a) => {
    if (statusFilter === 'TODO') return a.attempts_count === 0;
    if (statusFilter === 'COMPLETED') return a.attempts_count > 0;
    return true;
  });

  const nextRecommendedMod =
    modules.find((m) => m.status === 'IN_PROGRESS') ||
    modules.find((m) => m.status !== 'COMPLETED') ||
    null;
  const nextRecommendedAssess =
    assessments.find((a) => a.attempts_count === 0) || null;

  return (
    <EmployeeShell
      title="Learning Hub & Course Studio"
      breadcrumbs={[
        { label: 'Overview', to: '/employee' },
        { label: 'Learning Hub' },
      ]}
    >
      <div className="space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

        {/* ACTIVE ASSESSMENT EXAM STUDIO */}
        {activeAssessment && (
          <div className="overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-slate-900 to-blue-900 px-6 py-4 text-white">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                  Calibrated Assessment • Pass: {activeAssessment.passing_score}%
                </div>
                <h2 className="text-lg font-bold">{activeAssessment.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveAssessment(null);
                  setActiveAttemptId('');
                }}
                className="rounded-md bg-white/15 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/25"
              >
                Exit Exam
              </button>
            </div>

            <form onSubmit={handleSubmitAssessment} className="p-6 space-y-6">
              {/* Clickable Question Navigator */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex flex-wrap gap-1.5">
                  {activeAssessment.questions.map((q, idx) => {
                    const answered = answers[q.id] !== undefined;
                    const current = idx === activeQIndex;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setActiveQIndex(idx)}
                        className={`h-8 w-8 rounded-lg text-xs font-bold transition ${
                          current
                            ? 'bg-blue-600 text-white ring-2 ring-blue-200'
                            : answered
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
                <div className="text-xs font-medium text-slate-500">
                  Answered {Object.keys(answers).length} / {activeAssessment.questions.length}
                </div>
              </div>

              {(() => {
                const q = activeAssessment.questions[activeQIndex];
                if (!q) return null;
                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        {q.competency_label || q.competency_key.replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs text-slate-500">
                        Question {activeQIndex + 1} of {activeAssessment.questions.length}
                      </span>
                    </div>

                    {q.image_url && (
                      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                        <img
                          src={q.image_url}
                          alt="Scenario architectural reference"
                          className="mx-auto max-h-56 w-auto rounded-lg object-contain"
                        />
                      </div>
                    )}

                    <div className="text-base font-semibold leading-relaxed text-slate-900">
                      {q.prompt_text}
                    </div>

                    <div className="space-y-2.5">
                      {q.options.map((opt, optIdx) => {
                        const selected = answers[q.id] === optIdx;
                        return (
                          <label
                            key={optIdx}
                            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm transition ${
                              selected
                                ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-100'
                                : 'border-slate-200 bg-white hover:border-blue-300'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`q_${q.id}`}
                              checked={selected}
                              onChange={() =>
                                setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                              }
                              className="mt-0.5 h-4 w-4 text-blue-600"
                            />
                            <span className="text-slate-800">{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              <div className="space-y-4">
                {assessInlineError && (
                  <AlertBanner
                    type="error"
                    message={assessInlineError}
                    onClose={() => setAssessInlineError('')}
                  />
                )}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={activeQIndex === 0}
                      onClick={() => setActiveQIndex((i) => Math.max(0, i - 1))}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={activeQIndex >= activeAssessment.questions.length - 1}
                      onClick={() =>
                        setActiveQIndex((i) =>
                          Math.min(activeAssessment.questions.length - 1, i + 1)
                        )
                      }
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Next Question
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={submittingAssess}
                    className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {submittingAssess ? 'Grading Assessment...' : 'Submit Assessment'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* DETAILED POST-ASSESSMENT REVIEW & RATIONALE */}
        {attemptReview && !activeAssessment && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
            <div
              className={`px-6 py-5 text-white ${
                attemptReview.passed
                  ? 'bg-gradient-to-r from-emerald-700 to-teal-700'
                  : 'bg-gradient-to-r from-amber-600 to-orange-600'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-white/85">
                    Attempt #{attemptReview.attempt_number} •{' '}
                    {attemptReview.passed ? 'Passed Benchmark' : 'Additional Study Recommended'}
                  </div>
                  <h2 className="text-xl font-bold">{attemptReview.assessment_title}</h2>
                </div>
                <div className="flex items-center gap-4">
                  <div className="rounded-xl bg-white/15 px-4 py-2 text-center">
                    <div className="text-2xl font-extrabold">{attemptReview.total_score}%</div>
                    <div className="text-[10px] uppercase tracking-wider">Final Score</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttemptReview(null)}
                    className="rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/30"
                  >
                    Close Review
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="text-sm font-semibold text-slate-900">
                Question-by-Question Answer Explanations
              </div>
              {attemptReview.question_reviews?.map((qr, idx) => (
                <div
                  key={qr.question_id}
                  className={`rounded-xl border p-4 space-y-2 ${
                    qr.is_correct
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-rose-200 bg-rose-50/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      Q{idx + 1} • {qr.competency_label}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        qr.is_correct ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {qr.is_correct ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" /> Correct ({qr.score_awarded}/{qr.max_score})
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4" /> Missed (0/{qr.max_score})
                        </>
                      )}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900">{qr.prompt_text}</div>
                  <div className="text-xs text-slate-700 space-y-1">
                    <div>
                      <span className="font-semibold">Your Answer:</span>{' '}
                      {qr.selected_option_index !== null
                        ? qr.options[qr.selected_option_index]
                        : '—'}
                    </div>
                    {!qr.is_correct && (
                      <div className="text-emerald-800">
                        <span className="font-semibold">Correct Answer:</span>{' '}
                        {qr.options[qr.correct_option_index]}
                      </div>
                    )}
                  </div>
                  {qr.explanation && (
                    <div className="rounded-lg bg-white/80 p-3 text-xs text-slate-700 border border-slate-200">
                      <span className="font-semibold text-slate-900">Explanation: </span>
                      {qr.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* COURSE STUDIO WORKSPACE (ACTIVE TRAINING MODULE) */}
        {activeModule && !activeAssessment && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
            {/* Course Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-blue-300">
                  <span className="font-semibold uppercase tracking-wider">
                    {activeModule.competency_key.replace(/_/g, ' ')}
                  </span>
                  <span>•</span>
                  <span>{activeModule.level}</span>
                  <span>•</span>
                  <span>+{activeModule.xp_reward} XP</span>
                </div>
                <h2 className="truncate text-lg font-bold">{activeModule.title}</h2>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right text-xs">
                  <div className="font-semibold text-emerald-300">
                    {Math.round(activeModule.progress_percent || 0)}% Complete
                  </div>
                  <div className="text-slate-400">{activeModule.status}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModule(null)}
                  className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
                >
                  Back to Catalog
                </button>
              </div>
            </div>

            {/* 4-Step Visual Progress Stepper */}
            <div className="border-b border-slate-200 bg-slate-50/80 px-6 py-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {(activeModule.lessons || []).map((lesson, idx) => {
                  const isDone = (activeModule.completed_lesson_ids || []).includes(lesson.id);
                  const isCurrent = activeLessonId === lesson.id;
                  const shortLabel =
                    lesson.type === 'video'
                      ? 'Watch Video'
                      : lesson.type === 'visual'
                      ? 'Visual Blueprint'
                      : 'Playbook';
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => setActiveLessonId(lesson.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold transition ${
                        isCurrent
                          ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                          : isDone
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {isDone && !isCurrent ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <span className="text-[11px] opacity-80">{idx + 1}.</span>
                      )}
                      <span>{shortLabel}</span>
                    </button>
                  );
                })}
                {activeModule.quiz_questions?.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveLessonId('__quiz__')}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold transition ${
                      activeLessonId === '__quiz__'
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                        : activeModule.quiz_passed
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {activeModule.quiz_passed && activeLessonId !== '__quiz__' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <span className="text-[11px] opacity-80">
                        {(activeModule.lessons?.length || 0) + 1}.
                      </span>
                    )}
                    <span>Pass Quiz</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4">
              {/* Left Syllabus Sidebar */}
              <div className="border-b border-slate-200 bg-slate-50 p-4 lg:border-b-0 lg:border-r space-y-2">
                <div className="px-2 pb-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Course Syllabus
                </div>
                {(activeModule.lessons || []).map((lesson, idx) => {
                  const done = (activeModule.completed_lesson_ids || []).includes(
                    lesson.id
                  );
                  const selected = activeLessonId === lesson.id;
                  const TypeIcon =
                    lesson.type === 'video'
                      ? Video
                      : lesson.type === 'visual'
                      ? ImageIcon
                      : FileText;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => setActiveLessonId(lesson.id)}
                      className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left text-xs transition ${
                        selected
                          ? 'border-blue-500 bg-blue-50 text-blue-950 shadow-sm'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="mt-0.5">
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <TypeIcon className="h-4 w-4 text-blue-600" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold leading-snug">
                          {idx + 1}. {lesson.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 capitalize">
                          {lesson.type} • {lesson.duration_minutes || 8} min
                        </div>
                      </div>
                    </button>
                  );
                })}

                {activeModule.quiz_questions?.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setActiveLessonId('__quiz__')}
                    className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left text-xs transition ${
                      activeLessonId === '__quiz__'
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-950 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <ClipboardCheck className="mt-0.5 h-4 w-4 text-indigo-600" />
                    <div className="flex-1">
                      <div className="font-semibold">Module Mastery Quiz</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {activeModule.quiz_questions.length} questions • Pass 60%+
                        {activeModule.quiz_score !== null &&
                          activeModule.quiz_score !== undefined &&
                          ` • Best: ${activeModule.quiz_score}%`}
                      </div>
                    </div>
                  </button>
                ) : (
                  activeModule.status !== 'COMPLETED' && (
                    <button
                      type="button"
                      disabled={savingModuleAction}
                      onClick={() => handleDirectModuleComplete(activeModule)}
                      className="mt-2 w-full rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Mark Module Completed
                    </button>
                  )
                )}
              </div>

              {/* Right Active Lesson / Quiz Viewport */}
              <div className="p-6 lg:col-span-3 space-y-6">
                {activeLessonId === '__quiz__' ? (
                  <div ref={quizTopRef} className="space-y-5">
                    <div className="border-b border-slate-100 pb-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        <Zap className="h-3.5 w-3.5" /> Knowledge Check
                      </span>
                      <h3 className="mt-1.5 text-lg font-bold text-slate-900">
                        Module Mastery Quiz
                      </h3>
                      <p className="text-xs text-slate-500">
                        Score 60% or higher to complete this module and unlock your +{activeModule.xp_reward} XP reward.
                      </p>
                    </div>

                    {quizResult && (
                      <div
                        className={`rounded-xl border p-4 text-sm ${
                          quizResult.passed
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                            : 'border-amber-300 bg-amber-50 text-amber-900'
                        }`}
                      >
                        <div className="font-bold">
                          Result: {quizResult.correct_count} / {quizResult.total_count} (
                          {quizResult.score}%) —{' '}
                          {quizResult.passed ? 'Module Completed!' : 'Try Again'}
                        </div>
                        <div className="mt-3 space-y-2">
                          {quizResult.reviews.map((rv, idx) => (
                            <div
                              key={rv.question_id}
                              className="rounded-lg border border-white/60 bg-white/80 p-3 text-xs text-slate-800"
                            >
                              <div className="flex items-center justify-between font-semibold">
                                <span>
                                  {idx + 1}. {rv.prompt}
                                </span>
                                <span
                                  className={
                                    rv.is_correct ? 'text-emerald-700' : 'text-rose-700'
                                  }
                                >
                                  {rv.is_correct ? 'Correct' : 'Incorrect'}
                                </span>
                              </div>
                              {rv.explanation && (
                                <p className="mt-1 text-slate-600">{rv.explanation}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <form onSubmit={handleSubmitModuleQuiz} className="space-y-4">
                      {activeModule.quiz_questions.map((q, idx) => (
                        <div
                          key={q.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2.5"
                        >
                          <div className="text-sm font-semibold text-slate-900">
                            {idx + 1}. {q.prompt}
                          </div>
                          <div className="space-y-1.5">
                            {q.options.map((opt, optIdx) => (
                              <label
                                key={optIdx}
                                className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-800 hover:border-indigo-400"
                              >
                                <input
                                  type="radio"
                                  name={`mod_q_${q.id}`}
                                  checked={quizAnswers[q.id] === optIdx}
                                  onChange={() => {
                                    setQuizInlineError('');
                                    setQuizAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: optIdx,
                                    }));
                                  }}
                                  className="h-4 w-4 text-indigo-600"
                                />
                                <span>{opt}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      ))}

                      {quizInlineError && (
                        <AlertBanner
                          type="error"
                          message={quizInlineError}
                          onClose={() => setQuizInlineError('')}
                        />
                      )}

                      {quizResult && (
                        <div
                          className={`rounded-xl border p-4 text-sm font-semibold ${
                            quizResult.passed
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                              : 'border-amber-300 bg-amber-50 text-amber-900'
                          }`}
                        >
                          Quiz Score: {quizResult.correct_count} / {quizResult.total_count} (
                          {quizResult.score}%) —{' '}
                          {quizResult.passed
                            ? `Passed! Module completed (+${activeModule.xp_reward} XP).`
                            : 'Need 60%+ to pass. Update your answers and resubmit!'}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs font-medium text-slate-500">
                          Answered{' '}
                          {
                            activeModule.quiz_questions.filter(
                              (q) =>
                                quizAnswers[q.id] !== undefined &&
                                quizAnswers[q.id] !== null &&
                                quizAnswers[q.id] !== ''
                            ).length
                          }{' '}
                          / {activeModule.quiz_questions.length} questions
                        </span>
                        <button
                          type="submit"
                          disabled={savingModuleAction}
                          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          {savingModuleAction ? 'Grading Quiz...' : 'Submit Mastery Quiz'}
                        </button>
                      </div>
                    </form>
                  </div>
                ) : (
                  (() => {
                    const lesson =
                      (activeModule.lessons || []).find(
                        (l) => l.id === activeLessonId
                      ) || null;
                    if (!lesson) {
                      return (
                        <div className="space-y-4">
                          <h3 className="text-lg font-bold text-slate-900">
                            {activeModule.title}
                          </h3>
                          <p className="text-sm text-slate-600">
                            {activeModule.description || 'Complete this module to earn XP.'}
                          </p>
                          {activeModule.status !== 'COMPLETED' && (
                            <button
                              type="button"
                              disabled={savingModuleAction}
                              onClick={() => handleDirectModuleComplete(activeModule)}
                              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                            >
                              Mark Module Completed (+{activeModule.xp_reward} XP)
                            </button>
                          )}
                        </div>
                      );
                    }

                    const isDone = (activeModule.completed_lesson_ids || []).includes(
                      lesson.id
                    );

                    return (
                      <div className="space-y-5">
                        <div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold uppercase text-blue-700">
                            {lesson.type} Lesson • {lesson.duration_minutes || 8} min
                          </span>
                          <h3 className="mt-1.5 text-xl font-bold text-slate-900">
                            {lesson.title}
                          </h3>
                        </div>

                        {lesson.type === 'video' ? (
                          <VideoLessonPlayer
                            lesson={lesson}
                            videoUrl={activeModule.video_url}
                            isCompleted={isDone}
                            onCompleteLesson={() => handleCompleteLesson(lesson.id)}
                          />
                        ) : (
                          <>
                            {lesson.image_url && (
                              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3">
                                <img
                                  src={lesson.image_url}
                                  alt={lesson.image_caption || lesson.title}
                                  className="mx-auto max-h-96 w-full rounded-lg object-contain"
                                />
                                {lesson.image_caption && (
                                  <div className="mt-2 text-center text-xs font-medium text-slate-500">
                                    {lesson.image_caption}
                                  </div>
                                )}
                              </div>
                            )}

                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm leading-relaxed text-slate-800 whitespace-pre-line">
                              {lesson.summary}
                            </div>

                            <div className="flex justify-end">
                              <button
                                type="button"
                                disabled={savingModuleAction}
                                onClick={() => handleCompleteLesson(lesson.id)}
                                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold ${
                                  isDone
                                    ? 'border border-emerald-300 bg-emerald-50 text-emerald-700'
                                    : 'bg-blue-600 text-white hover:bg-blue-700'
                                }`}
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                {isDone
                                  ? 'Lesson Completed'
                                  : 'Complete Lesson & Continue (+15 XP)'}
                              </button>
                            </div>
                          </>
                        )}

                        {lesson.key_points?.length > 0 && (
                          <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4">
                            <div className="text-xs font-bold uppercase tracking-wider text-blue-800">
                              Key Takeaways
                            </div>
                            <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                              {lesson.key_points.map((pt, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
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
        )}

        {/* CATALOG VIEW WHEN NO MODULE OR EXAM IS OPEN */}
        {!activeModule && !activeAssessment && !attemptReview && (
          <>
            {/* Learner-Friendly Intro + Quick Next Step Card */}
            <div className="overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 p-6 text-white shadow-sm">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl space-y-2">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-200">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    Step-by-step AI Learning
                  </div>
                  <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                    Learn practical AI skills, then test what you know
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                    <strong className="text-white">Courses</strong> teach you real AI habits in 10–15 minutes with a video, diagram, and short quiz.{' '}
                    <strong className="text-white">Skill Assessments</strong> measure your official readiness score and unlock personalized training.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5 shrink-0">
                  {nextRecommendedMod ? (
                    <button
                      type="button"
                      onClick={() => openModuleStudio(nextRecommendedMod)}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-500 px-4 py-2.5 text-xs font-bold text-white shadow hover:bg-blue-400 transition"
                    >
                      <Play className="h-3.5 w-3.5" />
                      {nextRecommendedMod.status === 'IN_PROGRESS' ? 'Resume:' : 'Start:'}{' '}
                      <span className="max-w-[180px] truncate">{nextRecommendedMod.title}</span>
                    </button>
                  ) : nextRecommendedAssess ? (
                    <button
                      type="button"
                      onClick={() => handleStartAssessment(nextRecommendedAssess)}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-xs font-bold text-white shadow hover:bg-indigo-400 transition"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      Take Assessment
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/20 px-4 py-2.5 text-xs font-semibold text-emerald-200">
                      <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                      All courses &amp; tests completed!
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Navigation Tabs + Status Filter */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTab('modules')}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                    tab === 'modules'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <BookOpen className="h-4 w-4" />
                  Courses ({completedModCount}/{modules.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('assessments')}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                    tab === 'assessments'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <ClipboardCheck className="h-4 w-4" />
                  Skill Assessments ({completedAssessCount}/{assessments.length})
                </button>
              </div>

              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                {[
                  { key: 'ALL', label: 'All' },
                  { key: 'TODO', label: 'To Do' },
                  { key: 'COMPLETED', label: 'Completed' },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setStatusFilter(f.key)}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      statusFilter === f.key
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                Loading your personalized learning curriculum...
              </div>
            ) : tab === 'modules' ? (
              filteredModules.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                  {modules.length === 0
                    ? 'No courses have been assigned to you yet.'
                    : 'No courses match this filter. Try selecting "All".'}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {filteredModules.map((mod) => (
                    <div
                      key={mod.assignment_id}
                      className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-blue-300 hover:shadow-md"
                    >
                      <div>
                        <div className="relative aspect-[16/9] overflow-hidden bg-slate-900">
                          {mod.thumbnail_url ? (
                            <img
                              src={mod.thumbnail_url}
                              alt={mod.title}
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center bg-gradient-to-br from-slate-800 to-blue-900 text-white">
                              <Layers className="h-10 w-10 opacity-70" />
                            </div>
                          )}
                          <div className="absolute left-3 top-3 flex items-center gap-1.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                LEVEL_BADGE[mod.level] || LEVEL_BADGE.INTERMEDIATE
                              }`}
                            >
                              {mod.level || 'INTERMEDIATE'}
                            </span>
                          </div>
                          <div className="absolute right-3 top-3 rounded-full bg-slate-900/80 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                            +{mod.xp_reward} XP
                          </div>
                        </div>

                        <div className="p-5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                              {mod.competency_key.replace(/_/g, ' ')}
                            </span>
                            <StatusBadge
                              status={mod.status === 'COMPLETED' ? 'ACTIVE' : 'PENDING'}
                              label={
                                mod.status === 'COMPLETED'
                                  ? 'Done'
                                  : mod.status === 'IN_PROGRESS'
                                  ? 'In Progress'
                                  : 'New'
                              }
                            />
                          </div>
                          <h3 className="text-base font-bold text-slate-900 leading-snug">
                            {mod.title}
                          </h3>
                          {mod.description && (
                            <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
                              {mod.description}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" /> ~{mod.estimated_minutes} min
                            </span>
                            {mod.lessons?.length > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <Video className="h-3.5 w-3.5 text-blue-600" />{' '}
                                {mod.lessons.length} lessons
                              </span>
                            )}
                            {mod.quiz_questions?.length > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <ClipboardCheck className="h-3.5 w-3.5 text-indigo-600" />{' '}
                                {mod.quiz_questions.length}-Q Quiz
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 space-y-2.5">
                        <div>
                          <div className="flex justify-between text-[11px] font-medium text-slate-600">
                            <span>Your Progress</span>
                            <span>{Math.round(mod.progress_percent || 0)}%</span>
                          </div>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                            <div
                              className={`h-full rounded-full ${
                                mod.status === 'COMPLETED'
                                  ? 'bg-emerald-500'
                                  : 'bg-blue-600'
                              }`}
                              style={{ width: `${mod.progress_percent || 0}%` }}
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openModuleStudio(mod)}
                          className={`flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                            mod.status === 'COMPLETED'
                              ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                              : 'bg-blue-600 text-white hover:bg-blue-700'
                          }`}
                        >
                          <Play className="h-3.5 w-3.5" />
                          {mod.status === 'COMPLETED'
                            ? 'Review Course'
                            : mod.status === 'IN_PROGRESS'
                            ? 'Continue Course'
                            : 'Start Course'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : filteredAssessments.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                {assessments.length === 0
                  ? 'No assessments have been assigned to you yet.'
                  : 'No assessments match this filter. Try selecting "All".'}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {filteredAssessments.map((item) => (
                  <div
                    key={item.assignment_id}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-indigo-300 hover:shadow-md"
                  >
                    <div>
                      {item.cover_image_url && (
                        <img
                          src={item.cover_image_url}
                          alt={item.title}
                          className="h-44 w-full object-cover"
                        />
                      )}
                      <div className="p-5 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                              {item.category || 'ASSESSMENT'} •{' '}
                              {item.difficulty || 'STANDARD'}
                            </div>
                            <h3 className="mt-1 text-lg font-bold text-slate-900">
                              {item.title}
                            </h3>
                          </div>
                          <StatusBadge
                            status={item.attempts_count > 0 ? 'ACTIVE' : 'PENDING'}
                            label={item.attempts_count > 0 ? 'Completed' : 'To Do'}
                          />
                        </div>
                        {item.description && (
                          <p className="text-xs leading-relaxed text-slate-600">
                            {item.description}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1">
                            {item.question_count} Questions
                          </span>
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1">
                            ~{item.estimated_minutes || 15} min
                          </span>
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1">
                            Pass: {item.passing_score}%
                          </span>
                          {item.latest_score !== null && (
                            <span className="rounded-lg bg-emerald-100 px-2.5 py-1 font-bold text-emerald-800">
                              Your Score: {item.latest_score}%
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleStartAssessment(item)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition"
                      >
                        <Play className="h-3.5 w-3.5" />
                        {item.attempts_count > 0 ? 'Retake Assessment' : 'Start Assessment'}
                      </button>
                      {item.latest_attempt_id && (
                        <button
                          type="button"
                          onClick={() => handleOpenLastReview(item.latest_attempt_id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                        >
                          <Award className="h-3.5 w-3.5 text-indigo-600" />
                          Review Answers
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </EmployeeShell>
  );
}
