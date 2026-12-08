import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  Clock,
  FileText,
  Keyboard,
  Play,
  PlayCircle,
  Printer,
  Square,
  Target,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import VideoLessonPlayer from '../../components/VideoLessonPlayer';
import { extractApiError } from '../../services/api';
import {
  completeMyModuleLesson,
  fetchAttemptReview,
  fetchMyAnalytics,
  fetchMyAssessments,
  fetchMyModules,
  startMyAssessment,
  startMyModule,
  submitMyAttempt,
  submitMyModuleQuiz,
} from '../../services/platform';
import EmployeeShell from './EmployeeShell';

const SKILL_TO_CERT_CATEGORY = {
  prompt_engineering: 'TECHNICAL',
  privacy_security: 'SECURITY_GOVERNANCE',
  critical_verification: 'VERIFICATION',
  workflow_automation: 'APPLIED_AUTOMATION',
  data_literacy: 'ANALYTICS',
  ai_ethics_safety: 'GOVERNANCE',
  domain_application: 'DOMAIN_APPLIED',
  collaboration_communication: 'DOMAIN_APPLIED',
};

function findMatchingCertExam(competencyKey, assessments) {
  const targetCat = SKILL_TO_CERT_CATEGORY[competencyKey];
  if (targetCat) {
    const match = (assessments || []).find((a) => a.category === targetCat);
    if (match) return match;
  }
  return (assessments || [])[0] || null;
}

const LEVEL_BADGE = {
  FOUNDATION: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  INTERMEDIATE: 'bg-blue-50 text-blue-700 border-blue-200',
  ADVANCED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

function QuestionTypeBadge({ type }) {
  if (type === 'typing') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
        <Keyboard className="h-3 w-3" />
        Typing Challenge
      </span>
    );
  }
  if (type === 'multi_select') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
        <CheckSquare className="h-3 w-3" />
        Select Multiple
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
      <ClipboardCheck className="h-3 w-3" />
      Scenario Choice
    </span>
  );
}

function RubricFeedbackBlock({ feedback, sampleAnswer }) {
  if (!feedback && !sampleAnswer) return null;
  return (
    <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 text-xs">
      {feedback?.forbidden_hits?.length > 0 && (
        <div className="space-y-1 text-rose-700">
          {feedback.forbidden_hits.map((hit, i) => (
            <div key={i} className="flex items-center gap-1.5 font-semibold">
              <XCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{hit}</span>
            </div>
          ))}
        </div>
      )}
      {feedback?.matched_criteria?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {feedback.matched_criteria.map((c, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-medium text-emerald-700"
            >
              <CheckCircle2 className="h-3 w-3" /> {c}
            </span>
          ))}
        </div>
      )}
      {feedback?.missing_criteria?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {feedback.missing_criteria.map((c, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 font-medium text-amber-800"
            >
              <AlertTriangle className="h-3 w-3" /> Missing: {c}
            </span>
          ))}
        </div>
      )}
      {sampleAnswer && (
        <div className="rounded border border-slate-100 bg-slate-50 p-2.5 text-slate-700">
          <span className="font-semibold text-slate-900">Strong Reference Answer: </span>
          {sampleAnswer}
        </div>
      )}
    </div>
  );
}

export default function EmployeeLearningPage() {
  const [tab, setTab] = useState('courses');
  const [analytics, setAnalytics] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Course Studio (YouTube Video + Playbook + Interactive Skill Test)
  const [activeModule, setActiveModule] = useState(null);
  const [activeLessonId, setActiveLessonId] = useState('');
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [quizInlineError, setQuizInlineError] = useState('');
  const [savingModuleAction, setSavingModuleAction] = useState(false);
  const quizTopRef = useRef(null);

  // Assessment Studio (Baseline Diagnostic & Skill Exams)
  const [activeAssessment, setActiveAssessment] = useState(null);
  const [activeAttemptId, setActiveAttemptId] = useState('');
  const [activeQIndex, setActiveQIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [assessInlineError, setAssessInlineError] = useState('');
  const [submittingAssess, setSubmittingAssess] = useState(false);
  const [attemptReview, setAttemptReview] = useState(null);
  const [certificateData, setCertificateData] = useState(null);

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

  useEffect(() => {
    loadData();
  }, [loadData]);

  // --- Course Studio Handlers ---
  const openModuleStudio = async (mod, initialPane = null) => {
    setError('');
    setSuccess('');
    setQuizResult(null);
    setQuizInlineError('');
    setQuizAnswers({});
    setActiveAssessment(null);
    setAttemptReview(null);

    if (mod.status === 'ASSIGNED') {
      try {
        await startMyModule(mod.assignment_id);
        await loadData();
      } catch {
        // Ignore non-fatal start telemetry failure
      }
    }
    setActiveModule(mod);
    if (initialPane) {
      setActiveLessonId(initialPane);
    } else if (mod.lessons?.length > 0) {
      const nextLesson =
        mod.lessons.find((l) => !(mod.completed_lesson_ids || []).includes(l.id)) ||
        mod.lessons[0];
      setActiveLessonId(nextLesson.id);
    } else {
      setActiveLessonId('__quiz__');
    }
  };

  const handleCompleteLesson = async (lessonId) => {
    if (!activeModule) return;
    setSavingModuleAction(true);
    setError('');
    try {
      const updatedRes = await completeMyModuleLesson(activeModule.assignment_id, lessonId);
      const refreshed = await loadData();
      const updatedMod = refreshed?.modList?.find(
        (m) => m.assignment_id === activeModule.assignment_id
      );
      if (updatedMod) {
        setActiveModule(updatedMod);
      }
      setSuccess('Lesson completed (+15 XP)! Moving to the next step.');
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
      setSavingModuleAction(false);
    }
  };

  const isModuleQuizQuestionAnswered = (q) => {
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

  const handleSubmitModuleQuiz = async (e) => {
    e.preventDefault();
    if (!activeModule) return;
    const qs = activeModule.quiz_questions || [];
    const unanswered = qs.filter((q) => !isModuleQuizQuestionAnswered(q));
    if (unanswered.length > 0) {
      const msg = `Please complete all ${qs.length} challenges (ensure typed answers meet minimum length) before submitting (${qs.length - unanswered.length}/${qs.length} ready).`;
      setQuizInlineError(msg);
      quizTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    setSavingModuleAction(true);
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
        const failMsg = `Skill Test scored ${res.score}% (need 60%+ to pass). Review the feedback below and retry.`;
        setQuizInlineError(failMsg);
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
    setAssessInlineError('');
    setActiveAssessment(null);
    setActiveModule(null);
    try {
      const rev = await fetchAttemptReview(attemptId);
      setAttemptReview(rev);
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const isAssessmentQuestionAnswered = (q) => {
    const val = answers[q.id];
    const qType = q.question_type || 'mcq';
    if (qType === 'typing') {
      const minLen = q.metadata?.min_length || 20;
      return typeof val === 'string' && val.trim().length >= minLen;
    }
    if (qType === 'multi_select') {
      return Array.isArray(val) && val.length > 0;
    }
    return typeof val === 'number';
  };

  const handleSubmitAssessment = async (e) => {
    e.preventDefault();
    if (!activeAssessment) return;
    const qs = activeAssessment.questions || [];
    const firstMissingIdx = qs.findIndex((q) => !isAssessmentQuestionAnswered(q));
    if (firstMissingIdx !== -1) {
      const missingQ = qs[firstMissingIdx];
      const hint =
        missingQ.question_type === 'typing'
          ? `Challenge #${firstMissingIdx + 1} requires a typed response (at least ${missingQ.metadata?.min_length || 20} characters).`
          : `Please answer Challenge #${firstMissingIdx + 1} before submitting.`;
      setAssessInlineError(hint);
      setError(hint);
      setActiveQIndex(firstMissingIdx);
      return;
    }

    setSubmittingAssess(true);
    setAssessInlineError('');
    try {
      const payloadAnswers = qs.map((q) => {
        const val = answers[q.id];
        const qType = q.question_type || 'mcq';
        if (qType === 'typing') {
          return { question_id: q.id, text_answer: String(val).trim() };
        }
        if (qType === 'multi_select') {
          return { question_id: q.id, selected_indices: val };
        }
        return { question_id: q.id, selected_option_index: Number(val) };
      });

      const reviewRes = await submitMyAttempt(activeAttemptId, { answers: payloadAnswers });
      setSuccess(
        `Assessment "${activeAssessment.title}" graded: ${reviewRes.total_score}%! Your personalized skill gaps have been updated.`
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

  // --- Computed Guided Learner Flow ---
  const baselineAssessment =
    assessments.find((a) =>
      a.title.toLowerCase().includes('diagnostic')
    ) || assessments[0] || null;

  const hasCompletedBaseline =
    (analytics?.submitted_assessments_count || 0) > 0 ||
    assessments.some((a) => a.attempts_count > 0);

  const compScoreMap = Object.fromEntries(
    (analytics?.competencies || []).map((c) => [c.key, c])
  );

  // Enrich & sort modules: identified gaps (< 80% and not yet completed) first!
  const enrichedModules = modules
    .map((m) => {
      const compInfo = compScoreMap[m.competency_key];
      const baselineScore = compInfo?.assessed ? compInfo.score : null;
      const isCompleted = m.status === 'COMPLETED';
      const isGap =
        baselineScore !== null && baselineScore < 80 && !isCompleted;
      const isMastered = isCompleted || (baselineScore !== null && baselineScore >= 80);
      const certExam = findMatchingCertExam(m.competency_key, assessments);
      const certEarned = (certExam?.latest_score || 0) >= 80;
      return {
        ...m,
        baselineScore,
        isGap,
        isMastered,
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

  const gapCourses = enrichedModules.filter((m) => m.isGap);
  const masteredCount = enrichedModules.filter((m) => m.isMastered).length;
  const completedModCount = modules.filter((m) => m.status === 'COMPLETED').length;

  return (
    <EmployeeShell
      title="Learning Hub & Skill Path"
      breadcrumbs={[
        { label: 'Overview', to: '/employee' },
        { label: 'Learning Hub' },
      ]}
    >
      <div className="space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

        {/* ACTIVE ASSESSMENT STUDIO (BASELINE DIAGNOSTIC / SKILL EXAM) */}
        {activeAssessment && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-blue-700">
                  <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5">
                    {activeAssessment.category || 'DIAGNOSTIC'}
                  </span>
                  <span className="text-slate-500">
                    Pass Target: {activeAssessment.passing_score}%
                  </span>
                </div>
                <h2 className="mt-1 text-lg font-bold text-slate-900">
                  {activeAssessment.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveAssessment(null);
                  setActiveAttemptId('');
                }}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Save &amp; Exit
              </button>
            </div>

            <form onSubmit={handleSubmitAssessment} className="p-6 space-y-6">
              {/* Gamified Navigator & Streak Bar */}
              <div className="space-y-3 border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-700">
                    Challenge {activeQIndex + 1} of {activeAssessment.questions.length}
                  </span>
                  <span className="font-semibold text-blue-700">
                    {activeAssessment.questions.filter(isAssessmentQuestionAnswered).length} /{' '}
                    {activeAssessment.questions.length} Completed
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{
                      width: `${
                        (activeAssessment.questions.filter(isAssessmentQuestionAnswered).length /
                          Math.max(activeAssessment.questions.length, 1)) *
                        100
                      }%`,
                    }}
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {activeAssessment.questions.map((q, idx) => {
                    const ready = isAssessmentQuestionAnswered(q);
                    const current = idx === activeQIndex;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setActiveQIndex(idx)}
                        className={`h-8 w-8 rounded-lg text-xs font-bold border transition ${
                          current
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : ready
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              {assessInlineError && (
                <AlertBanner
                  type="error"
                  message={assessInlineError}
                  onClose={() => setAssessInlineError('')}
                />
              )}

              {activeAssessment.questions[activeQIndex] &&
                (() => {
                  const q = activeAssessment.questions[activeQIndex];
                  const qType = q.question_type || 'mcq';
                  const snippet = q.metadata?.snippet;
                  const placeholder = q.metadata?.placeholder;
                  const minLen = q.metadata?.min_length || 20;

                  return (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                            {q.competency_label}
                          </span>
                          <QuestionTypeBadge type={qType} />
                        </div>
                        <span className="text-xs font-medium text-slate-500">
                          +{q.max_score} pts
                        </span>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3">
                        <p className="text-base font-semibold text-slate-900 leading-snug">
                          {q.prompt_text}
                        </p>
                        {snippet && (
                          <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-4 font-mono text-xs leading-relaxed text-slate-800">
                            {snippet}
                          </pre>
                        )}
                      </div>

                      {qType === 'typing' ? (
                        <div className="space-y-2">
                          <textarea
                            rows={5}
                            value={typeof answers[q.id] === 'string' ? answers[q.id] : ''}
                            onChange={(e) =>
                              setAnswers((prev) => ({
                                ...prev,
                                [q.id]: e.target.value,
                              }))
                            }
                            placeholder={
                              placeholder || 'Type your response clearly here...'
                            }
                            className="w-full rounded-xl border border-slate-300 bg-white p-4 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                          />
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span>
                              Evaluated on key concepts, safety constraints &amp; missing-data rules.
                            </span>
                            <span
                              className={`font-semibold ${
                                (answers[q.id]?.trim()?.length || 0) >= minLen
                                  ? 'text-emerald-600'
                                  : 'text-amber-700'
                              }`}
                            >
                              {answers[q.id]?.trim()?.length || 0} / {minLen} min chars
                            </span>
                          </div>
                        </div>
                      ) : qType === 'multi_select' ? (
                        <div className="space-y-2.5">
                          <div className="text-xs font-semibold text-slate-600">
                            Select all matching options ({Array.isArray(answers[q.id]) ? answers[q.id].length : 0} selected):
                          </div>
                          {q.options.map((opt, idx) => {
                            const currentArr = Array.isArray(answers[q.id])
                              ? answers[q.id]
                              : [];
                            const checked = currentArr.includes(idx);
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() =>
                                  setAnswers((prev) => {
                                    const arr = Array.isArray(prev[q.id]) ? prev[q.id] : [];
                                    const next = arr.includes(idx)
                                      ? arr.filter((i) => i !== idx)
                                      : [...arr, idx];
                                    return { ...prev, [q.id]: next };
                                  })
                                }
                                className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm transition ${
                                  checked
                                    ? 'border-blue-600 bg-blue-50/70 font-medium text-slate-900'
                                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                {checked ? (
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
                        <div className="space-y-2.5">
                          {q.options.map((opt, idx) => {
                            const picked = answers[q.id] === idx;
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() =>
                                  setAnswers((prev) => ({
                                    ...prev,
                                    [q.id]: idx,
                                  }))
                                }
                                className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm transition ${
                                  picked
                                    ? 'border-blue-600 bg-blue-50/70 font-medium text-slate-900 ring-1 ring-blue-600'
                                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                <span
                                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                                    picked
                                      ? 'border-blue-600 bg-blue-600 text-white'
                                      : 'border-slate-300 text-slate-500'
                                  }`}
                                >
                                  {String.fromCharCode(65 + idx)}
                                </span>
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={activeQIndex === 0}
                  onClick={() => setActiveQIndex((i) => Math.max(0, i - 1))}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Previous
                </button>
                <div className="flex gap-2">
                  {activeQIndex + 1 < activeAssessment.questions.length ? (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveQIndex((i) =>
                          Math.min(activeAssessment.questions.length - 1, i + 1)
                        )
                      }
                      className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Next Challenge →
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={submittingAssess}
                      className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {submittingAssess ? 'Grading & Building Gap Plan...' : 'Submit & View Skill Gaps'}
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        )}

        {/* POST-EXAM DETAILED REVIEW + GAP SUMMARY */}
        {attemptReview && !activeAssessment && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Attempt #{attemptReview.attempt_number} • Detailed Rubric Review
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  {attemptReview.assessment_title}
                </h2>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-3xl font-extrabold text-slate-900">
                    {attemptReview.total_score}%
                  </div>
                  <div
                    className={`text-xs font-bold ${
                      attemptReview.passed ? 'text-emerald-600' : 'text-amber-700'
                    }`}
                  >
                    {attemptReview.certificate_earned
                      ? 'Certified (80%+ Pass) • Achievement Unlocked'
                      : attemptReview.passed
                      ? `Passed (${attemptReview.passing_score}% target)`
                      : `Skill Gaps Detected (< ${attemptReview.passing_score}% target)`}
                  </div>
                </div>
                {attemptReview.certificate_earned && (
                  <button
                    type="button"
                    onClick={() =>
                      setCertificateData({
                        title: attemptReview.assessment_title,
                        score: attemptReview.total_score,
                        recipient: attemptReview.recipient_name,
                        organization: attemptReview.organization_name,
                        certificateId: attemptReview.certificate_id,
                        issuedAt: attemptReview.submitted_at,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-white hover:bg-amber-600 shadow-sm"
                  >
                    <Award className="h-4 w-4" />
                    View Certificate
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAttemptReview(null);
                    setTab('courses');
                  }}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Go to My Gap Courses →
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {attemptReview.question_reviews.map((qr, idx) => (
                <div
                  key={qr.question_id}
                  className={`rounded-xl border p-4 space-y-2.5 ${
                    qr.is_correct
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-rose-200 bg-rose-50/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-700">
                        Challenge {idx + 1} • {qr.competency_label}
                      </span>
                      <QuestionTypeBadge type={qr.question_type} />
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        qr.is_correct ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {qr.is_correct ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Verified ({qr.score_awarded}/{qr.max_score})
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4" />
                          Needs Review ({qr.score_awarded}/{qr.max_score})
                        </>
                      )}
                    </span>
                  </div>

                  <div className="text-sm font-semibold text-slate-900">{qr.prompt_text}</div>

                  {qr.question_type === 'typing' ? (
                    <div className="space-y-2 text-xs">
                      <div className="rounded-lg border border-slate-200 bg-white p-3 text-slate-800">
                        <span className="font-semibold text-slate-600">Your Typed Response: </span>
                        {qr.text_answer || '—'}
                      </div>
                      <RubricFeedbackBlock
                        feedback={qr.feedback}
                        sampleAnswer={qr.sample_answer}
                      />
                    </div>
                  ) : qr.question_type === 'multi_select' ? (
                    <div className="space-y-1.5 text-xs text-slate-700">
                      <div>
                        <span className="font-semibold">Your Selections: </span>
                        {(qr.selected_indices || []).map((i) => qr.options[i]).join(' | ') || '—'}
                      </div>
                      <div className="text-emerald-800">
                        <span className="font-semibold">Expected Answers: </span>
                        {(qr.correct_indices || []).map((i) => qr.options[i]).join(' | ')}
                      </div>
                      <RubricFeedbackBlock feedback={qr.feedback} />
                    </div>
                  ) : (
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
                  )}

                  {qr.explanation && (
                    <div className="rounded-lg bg-white p-3 text-xs text-slate-700 border border-slate-200">
                      <span className="font-semibold text-slate-900">Why: </span>
                      {qr.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* COURSE STUDIO WORKSPACE (REAL YOUTUBE VIDEO -> SKILL MASTERY TEST) */}
        {activeModule && !activeAssessment && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-blue-700 font-semibold">
                  <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 uppercase">
                    {activeModule.competency_key.replace(/_/g, ' ')}
                  </span>
                  <span className="text-slate-500">+{activeModule.xp_reward} XP</span>
                </div>
                <h2 className="mt-1 truncate text-lg font-bold text-slate-900">
                  {activeModule.title}
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right text-xs">
                  <div className="font-bold text-emerald-700">
                    {Math.round(activeModule.progress_percent || 0)}% Complete
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModule(null)}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Back to Roadmap
                </button>
              </div>
            </div>

            {/* Clean Course Stepper */}
            <div className="border-b border-slate-200 bg-slate-50 px-6 py-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {(activeModule.lessons || []).map((lesson, idx) => {
                  const isDone = (activeModule.completed_lesson_ids || []).includes(lesson.id);
                  const isCurrent = activeLessonId === lesson.id;
                  const shortLabel =
                    lesson.type === 'video'
                      ? 'Watch Video'
                      : idx === 1
                      ? 'Key Patterns'
                      : 'Checklist';
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => setActiveLessonId(lesson.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold transition ${
                        isCurrent
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : isDone
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {isDone && !isCurrent ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <span>{idx + 1}.</span>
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
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : activeModule.status === 'COMPLETED'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {activeModule.status === 'COMPLETED' && activeLessonId !== '__quiz__' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <span>{(activeModule.lessons?.length || 0) + 1}.</span>
                    )}
                    <span>Skill Mastery Test</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4">
              {/* Syllabus */}
              <div className="border-b border-slate-200 bg-slate-50 p-4 lg:border-b-0 lg:border-r space-y-2">
                <div className="px-2 pb-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Steps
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
                          ? `Best Score: ${activeModule.quiz_score}%`
                          : 'Typing + Scenarios • Pass to complete skill'}
                      </div>
                    </div>
                  </button>
                )}
              </div>

              {/* Main Stage */}
              <div className="lg:col-span-3 p-6">
                {activeLessonId === '__quiz__' ? (
                  <form
                    ref={quizTopRef}
                    onSubmit={handleSubmitModuleQuiz}
                    className="space-y-6"
                  >
                    <div className="border-b border-slate-100 pb-4">
                      <h3 className="text-lg font-bold text-slate-900">
                        Hands-On Skill Mastery Test (60%+ to Complete Skill)
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Combines live typing tasks, multi-select flaw detection, and practical scenarios. Pass to verify this competency and earn +{activeModule.xp_reward} XP.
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
                        className={`rounded-xl border p-4 text-sm space-y-3 ${
                          quizResult.passed
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                            : 'border-amber-200 bg-amber-50 text-amber-900'
                        }`}
                      >
                        <div className="font-bold">
                          Result: {quizResult.score}% ({quizResult.correct_count}/
                          {quizResult.total_count} passed) —{' '}
                          {quizResult.passed ? 'Course Completed!' : 'Review feedback & try again'}
                        </div>
                        {quizResult.passed && (() => {
                          const certExam = findMatchingCertExam(
                            activeModule.competency_key,
                            assessments
                          );
                          if (!certExam) return null;
                          const alreadyCertified = (certExam.latest_score || 0) >= 80;
                          return (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-white p-3 text-xs">
                              <div>
                                <div className="font-bold text-slate-900">
                                  Next Certification: {certExam.title}
                                </div>
                                <div className="text-slate-600">
                                  {alreadyCertified
                                    ? `Certified with ${certExam.latest_score}%!`
                                    : 'Score 80%+ on this exam to earn your Official Certificate & Achievement Badge.'}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveModule(null);
                                  handleStartAssessment(certExam);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
                              >
                                <Trophy className="h-3.5 w-3.5" />
                                {alreadyCertified ? 'Retake Cert Exam' : 'Take Certification (80% Pass) →'}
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
                            className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-500">
                                Challenge {qIdx + 1} of {activeModule.quiz_questions.length}
                              </span>
                              <QuestionTypeBadge type={qType} />
                            </div>
                            <div className="text-sm font-semibold text-slate-900">
                              {q.prompt}
                            </div>

                            {q.snippet && (
                              <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3.5 font-mono text-xs leading-relaxed text-slate-800">
                                {q.snippet}
                              </pre>
                            )}

                            {qType === 'typing' ? (
                              <div className="space-y-1.5">
                                <textarea
                                  rows={4}
                                  value={
                                    typeof quizAnswers[q.id] === 'string'
                                      ? quizAnswers[q.id]
                                      : ''
                                  }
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
                                  {quizAnswers[q.id]?.trim()?.length || 0} / {q.min_length || 20}{' '}
                                  min chars
                                </div>
                              </div>
                            ) : qType === 'multi_select' ? (
                              <div className="space-y-2">
                                {q.options.map((opt, optIdx) => {
                                  const arr = Array.isArray(quizAnswers[q.id])
                                    ? quizAnswers[q.id]
                                    : [];
                                  const picked = arr.includes(optIdx);
                                  return (
                                    <button
                                      key={optIdx}
                                      type="button"
                                      onClick={() =>
                                        setQuizAnswers((prev) => {
                                          const cur = Array.isArray(prev[q.id])
                                            ? prev[q.id]
                                            : [];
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
                                    className={`rounded-lg p-3 text-xs ${
                                      reviewItem.is_correct
                                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                                        : 'bg-rose-50 border border-rose-200 text-rose-900'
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

                    <div className="flex items-center justify-end gap-3 pt-2">
                      <button
                        type="submit"
                        disabled={savingModuleAction}
                        className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        {savingModuleAction ? 'Grading Test...' : 'Submit Skill Mastery Test'}
                      </button>
                    </div>
                  </form>
                ) : (
                  (() => {
                    const lesson = (activeModule.lessons || []).find(
                      (l) => l.id === activeLessonId
                    );
                    if (!lesson) return null;
                    const isDone = (activeModule.completed_lesson_ids || []).includes(
                      lesson.id
                    );
                    return (
                      <div className="space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                              {lesson.type === 'video' ? 'Real Video Briefing' : 'Applied Guide'} •{' '}
                              {lesson.duration_minutes} min
                            </div>
                            <h3 className="text-lg font-bold text-slate-900">
                              {lesson.title}
                            </h3>
                          </div>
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
                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm leading-relaxed text-slate-800 whitespace-pre-line font-sans">
                              {lesson.summary}
                            </div>

                            <div className="flex justify-end">
                              <button
                                type="button"
                                disabled={savingModuleAction}
                                onClick={() => handleCompleteLesson(lesson.id)}
                                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold ${
                                  isDone
                                    ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'bg-blue-600 text-white hover:bg-blue-700'
                                }`}
                              >
                                <CheckCircle2 className="h-4 w-4" />
                                {isDone
                                  ? 'Completed'
                                  : 'Complete & Continue to Next Step (+15 XP)'}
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
        )}

        {/* GUIDED CATALOG VIEW */}
        {!activeModule && !activeAssessment && !attemptReview && (
          loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Loading your skill path...
            </div>
          ) : !hasCompletedBaseline && baselineAssessment ? (
            /* STEP 1 HERO: FIRST-TIME LEARNER TAKES BASELINE DIAGNOSTIC FIRST */
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-5 bg-slate-50">
                  <img
                    src={baselineAssessment.cover_image_url || '/media/photos/baseline_diagnostic.jpg'}
                    alt={baselineAssessment.title}
                    className="h-64 w-full object-cover lg:h-full"
                  />
                </div>
                <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
                  <div className="space-y-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                      <Target className="h-3.5 w-3.5" />
                      Step 1 • Baseline Assessment
                    </span>
                    <h2 className="text-2xl font-bold text-slate-900">
                      AI Readiness Diagnostic
                    </h2>
                    <p className="text-sm leading-relaxed text-slate-600">
                      Measures all 8 AI skills first so Velmiq unlocks the exact video courses you need.
                    </p>

                    <div className="flex flex-wrap gap-2 pt-1 text-xs font-medium text-slate-700">
                      <span className="rounded-lg bg-slate-100 px-3 py-1.5">
                        {baselineAssessment.question_count} Challenges
                      </span>
                      <span className="rounded-lg bg-slate-100 px-3 py-1.5">
                        ~{baselineAssessment.estimated_minutes || 18} min
                      </span>
                      <span className="rounded-lg bg-slate-100 px-3 py-1.5">
                        Typing &amp; Scenarios
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-5">
                    <button
                      type="button"
                      onClick={() => handleStartAssessment(baselineAssessment)}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm transition"
                    >
                      <Play className="h-4 w-4" />
                      Start Baseline Diagnostic
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* STEP 2/3 ROADMAP AFTER BASELINE */
            <>
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                      My Skill Plan
                    </div>
                    <h2 className="mt-0.5 text-xl font-bold text-slate-900">
                      {gapCourses.length > 0
                        ? `${gapCourses.length} Gap Course(s) Recommended`
                        : `${masteredCount} of 8 Skills Mastered`}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Watch each video lesson and pass its practical skill test.
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center">
                    <div className="text-xl font-extrabold text-slate-900">
                      {masteredCount}/8
                    </div>
                    <div className="text-[11px] font-medium text-slate-500">
                      Mastered
                    </div>
                  </div>
                </div>

                {/* Tab Bar */}
                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setTab('courses')}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                      tab === 'courses'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <BookOpen className="h-4 w-4" />
                    Skill Courses ({completedModCount}/{modules.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('assessments')}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                      tab === 'assessments'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    Skill Exams ({assessments.length})
                  </button>
                </div>
              </div>

              {tab === 'courses' ? (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {enrichedModules.map((mod) => (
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
                                Gap • {mod.baselineScore}%
                              </span>
                            ) : mod.status === 'COMPLETED' ? (
                              <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 shadow-sm">
                                Mastered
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

                        <div className="p-5 space-y-2">
                          <h3 className="text-base font-bold text-slate-900 leading-snug">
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

                      <div className="border-t border-slate-100 bg-slate-50 px-5 py-3.5 space-y-2.5">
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
                            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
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
                            <button
                              type="button"
                              onClick={() => handleStartAssessment(mod.certExam)}
                              className={`inline-flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                                mod.certEarned
                                  ? 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
                              }`}
                            >
                              <Trophy className="h-3.5 w-3.5" />
                              {mod.certEarned ? 'Certified' : 'Get Cert (80%)'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {assessments.map((item) => (
                    <div
                      key={item.assignment_id}
                      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                    >
                      <div className="p-5 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base font-bold text-slate-900">
                            {item.title}
                          </h3>
                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              item.attempts_count > 0
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-slate-200 bg-slate-100 text-slate-600'
                            }`}
                          >
                            {item.attempts_count > 0 ? `${item.latest_score}%` : 'To Do'}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1">
                            {item.question_count} Challenges
                          </span>
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1">
                            ~{item.estimated_minutes || 15} min
                          </span>
                        </div>
                      </div>

                    <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
                        <button
                          type="button"
                          onClick={() => handleStartAssessment(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                          <Play className="h-3.5 w-3.5" />
                          {item.attempts_count > 0 ? 'Retake' : 'Start Exam (80% Pass)'}
                        </button>
                        {(item.latest_score || 0) >= 80 && item.latest_attempt_id && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const rev = await fetchAttemptReview(item.latest_attempt_id);
                                setCertificateData({
                                  title: rev.assessment_title,
                                  score: rev.total_score,
                                  recipient: rev.recipient_name,
                                  organization: rev.organization_name,
                                  certificateId:
                                    rev.certificate_id ||
                                    `VLM-${String(item.latest_attempt_id).slice(0, 8).toUpperCase()}`,
                                  issuedAt: rev.submitted_at,
                                });
                              } catch (err) {
                                setError(extractApiError(err));
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-white hover:bg-amber-600"
                          >
                            <Award className="h-3.5 w-3.5" />
                            Certificate
                          </button>
                        )}
                        {item.latest_attempt_id && (
                          <button
                            type="button"
                            onClick={() => handleOpenLastReview(item.latest_attempt_id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Review Answers
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )
        )}

        {/* OFFICIAL PRINTABLE CERTIFICATE MODAL (80%+ PASS) */}
        {certificateData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
            <div className="w-full max-w-2xl rounded-2xl border-4 border-amber-300 bg-white p-8 shadow-2xl space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 border border-amber-200 text-amber-600">
                    <Award className="h-7 w-7" />
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-widest text-amber-700">
                      Velmiq Certified Achievement
                    </div>
                    <h2 className="text-xl font-extrabold text-slate-900">
                      Certificate of AI Competency
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCertificateData(null)}
                  className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>

              <div className="space-y-3 text-center py-4">
                <div className="text-xs uppercase tracking-widest text-slate-500">
                  Proudly Awarded To
                </div>
                <div className="text-3xl font-extrabold text-slate-900">
                  {certificateData.recipient}
                </div>
                <div className="text-sm font-medium text-slate-600">
                  {certificateData.organization}
                </div>
                <div className="pt-2 text-xs text-slate-500">
                  For successfully mastering &amp; passing with 80%+ proficiency:
                </div>
                <div className="text-lg font-bold text-blue-700">
                  {certificateData.title}
                </div>
                <div className="pt-2 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Verified Score: {certificateData.score}% • Velmiq Certified Badge Unlocked
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 text-xs text-slate-500">
                <div>
                  Certificate ID:{' '}
                  <span className="font-mono font-bold text-slate-800">
                    {certificateData.certificateId}
                  </span>
                </div>
                <div>
                  Issued:{' '}
                  {certificateData.issuedAt
                    ? new Date(certificateData.issuedAt).toLocaleDateString()
                    : new Date().toLocaleDateString()}
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-800"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / Save PDF
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </EmployeeShell>
  );
}
