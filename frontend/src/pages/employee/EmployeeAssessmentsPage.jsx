import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  CheckSquare,
  Clock,
  Play,
  Square,
  XCircle,
} from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import CertificateModal from '../../components/employee/CertificateModal';
import {
  QuestionTypeBadge,
  RubricFeedbackBlock,
} from '../../components/employee/QuestionWidgets';
import { extractApiError } from '../../services/api';
import {
  fetchAttemptReview,
  fetchMyAssessments,
  startMyAssessment,
  submitMyAttempt,
} from '../../services/platform';
import EmployeeShell from './EmployeeShell';

export default function EmployeeAssessmentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [assessments, setAssessments] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'certified' | 'todo'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Exam runner state
  const [activeAssessment, setActiveAssessment] = useState(null);
  const [activeAttemptId, setActiveAttemptId] = useState('');
  const [activeQIndex, setActiveQIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [inlineError, setInlineError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Review & certificate state
  const [attemptReview, setAttemptReview] = useState(null);
  const [certificateData, setCertificateData] = useState(null);

  const loadAssessments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchMyAssessments();
      setAssessments(list || []);
      return list || [];
    } catch (err) {
      setError(extractApiError(err));
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const handleStartAssessment = useCallback(async (item) => {
    setError('');
    setSuccess('');
    setAttemptReview(null);
    setInlineError('');
    try {
      const started = await startMyAssessment(item.assessment_id);
      setActiveAssessment(item);
      setActiveAttemptId(started.attempt_id);
      setActiveQIndex(0);
      setAnswers({});
    } catch (err) {
      setError(extractApiError(err));
    }
  }, []);

  useEffect(() => {
    loadAssessments().then((list) => {
      const examId = searchParams.get('exam');
      if (examId && list.length > 0) {
        const found = list.find((a) => String(a.assessment_id) === String(examId));
        if (found) {
          setSearchParams({}, { replace: true });
          handleStartAssessment(found);
        }
      }
    });
  }, [loadAssessments, searchParams, setSearchParams, handleStartAssessment]);

  const handleOpenReview = async (attemptId) => {
    setError('');
    setInlineError('');
    setActiveAssessment(null);
    try {
      const rev = await fetchAttemptReview(attemptId);
      setAttemptReview(rev);
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleOpenCertificate = async (item) => {
    if (!item.latest_attempt_id) return;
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
  };

  const isAnswered = (q) => {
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeAssessment) return;
    const qs = activeAssessment.questions || [];
    const firstMissing = qs.findIndex((q) => !isAnswered(q));
    if (firstMissing !== -1) {
      const q = qs[firstMissing];
      const msg =
        q.question_type === 'typing'
          ? `Question #${firstMissing + 1} needs a typed answer (${q.metadata?.min_length || 20}+ characters).`
          : `Please answer Question #${firstMissing + 1} before submitting.`;
      setInlineError(msg);
      setActiveQIndex(firstMissing);
      return;
    }

    setSubmitting(true);
    setInlineError('');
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
        `"${activeAssessment.title}" graded: ${reviewRes.total_score}%!`
      );
      setActiveAssessment(null);
      setActiveAttemptId('');
      setAttemptReview(reviewRes);
      await loadAssessments();
    } catch (err) {
      setInlineError(extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const universalTests = assessments.filter(
    (a) => a.is_universal || a.title.toLowerCase().includes('diagnostic')
  );
  const universalIdSet = new Set(universalTests.map((u) => u.assessment_id));
  const skillExams = assessments.filter((a) => !universalIdSet.has(a.assessment_id));

  const filteredExams = skillExams.filter((item) => {
    if (filter === 'certified') return (item.latest_score || 0) >= 80;
    if (filter === 'todo') return (item.latest_score || 0) < 80;
    return true;
  });

  return (
    <EmployeeShell
      title="Baseline & Certification Exams"
      breadcrumbs={[
        { label: 'Overview', to: '/employee' },
        { label: 'Baseline & Exams' },
      ]}
    >
      <div className="space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

        {/* ACTIVE EXAM RUNNER */}
        {activeAssessment && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
              <div>
                <div className="text-xs font-semibold text-blue-600">
                  Pass Goal: {activeAssessment.passing_score}%
                </div>
                <h2 className="text-lg font-bold text-slate-900">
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

            <form onSubmit={handleSubmit} className="space-y-6 p-6">
              <div className="space-y-3 border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-700">
                    Question {activeQIndex + 1} of {activeAssessment.questions.length}
                  </span>
                  <span className="font-semibold text-blue-700">
                    {activeAssessment.questions.filter(isAnswered).length} /{' '}
                    {activeAssessment.questions.length} Answered
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{
                      width: `${
                        (activeAssessment.questions.filter(isAnswered).length /
                          Math.max(activeAssessment.questions.length, 1)) *
                        100
                      }%`,
                    }}
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {activeAssessment.questions.map((q, idx) => {
                    const ready = isAnswered(q);
                    const current = idx === activeQIndex;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setActiveQIndex(idx)}
                        className={`h-8 w-8 rounded-lg border text-xs font-bold transition ${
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

              {inlineError && (
                <AlertBanner
                  type="error"
                  message={inlineError}
                  onClose={() => setInlineError('')}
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
                          {q.max_score} pts
                        </span>
                      </div>

                      <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-5">
                        <p className="text-base font-semibold leading-snug text-slate-900">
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
                              setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                            }
                            placeholder={placeholder || 'Type your answer clearly here...'}
                            className="w-full rounded-xl border border-slate-300 bg-white p-4 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                          />
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span>Checked for safety rules, clear structure, and accuracy.</span>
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
                            Select all matching answers ({Array.isArray(answers[q.id]) ? answers[q.id].length : 0} selected):
                          </div>
                          {q.options.map((opt, idx) => {
                            const arr = Array.isArray(answers[q.id]) ? answers[q.id] : [];
                            const checked = arr.includes(idx);
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() =>
                                  setAnswers((prev) => {
                                    const cur = Array.isArray(prev[q.id]) ? prev[q.id] : [];
                                    const next = cur.includes(idx)
                                      ? cur.filter((i) => i !== idx)
                                      : [...cur, idx];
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
                                  setAnswers((prev) => ({ ...prev, [q.id]: idx }))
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
                    Next Question →
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {submitting ? 'Grading Answers...' : 'Submit Exam'}
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        {/* EXAM REVIEW SCREEN */}
        {attemptReview && !activeAssessment && (
          <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Attempt #{attemptReview.attempt_number} · Answer Review
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  {attemptReview.assessment_title}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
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
                      ? 'Certified (80%+ Pass)'
                      : attemptReview.passed
                      ? `Passed (${attemptReview.passing_score}% goal)`
                      : `Below ${attemptReview.passing_score}% Goal`}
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
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-white hover:bg-amber-600"
                  >
                    <Award className="h-4 w-4" />
                    View Certificate
                  </button>
                )}
                <Link
                  to="/employee/courses"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Open Video Courses →
                </Link>
                <button
                  type="button"
                  onClick={() => setAttemptReview(null)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Back to Exams
                </button>
              </div>
            </div>

            {attemptReview.ai_analysis && (
              <div className="space-y-4 rounded-xl border border-blue-200 bg-blue-50/40 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      Skill-Gap Diagnosis &amp; Study Plan
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {attemptReview.ai_analysis.provider === 'groq'
                        ? 'Analyzed by Velmiq AI Coach (Groq)'
                        : 'Analyzed by Velmiq Competency Engine'}
                    </div>
                  </div>
                </div>

                {attemptReview.ai_analysis.overall_summary && (
                  <p className="text-xs leading-relaxed text-slate-700">
                    {attemptReview.ai_analysis.overall_summary}
                  </p>
                )}

                {attemptReview.ai_analysis.skill_gaps?.length > 0 && (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {attemptReview.ai_analysis.skill_gaps.map((gap) => {
                      const matchedExam = gap.recommended_assessment_id
                        ? assessments.find(
                            (a) =>
                              String(a.assessment_id) === String(gap.recommended_assessment_id)
                          )
                        : null;
                      return (
                        <div
                          key={gap.competency_key}
                          className="flex flex-col justify-between gap-2.5 rounded-xl border border-amber-200 bg-white p-4"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900">
                                {gap.competency_label || gap.competency_key}
                              </span>
                              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                {gap.score}% · {gap.priority || 'GAP'}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-600">{gap.gap_reason}</p>
                            {gap.study_plan && (
                              <p className="mt-1 text-xs font-medium text-slate-800">
                                {gap.study_plan}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {gap.recommended_module_id && (
                              <Link
                                to={`/employee/courses?skill=${gap.competency_key}`}
                                className="rounded-lg bg-blue-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700"
                              >
                                Open Course →
                              </Link>
                            )}
                            {matchedExam && (
                              <button
                                type="button"
                                onClick={() => handleStartAssessment(matchedExam)}
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                Start Cert Exam
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {attemptReview.ai_analysis.next_steps?.length > 0 && (
                  <ul className="space-y-1 text-xs text-slate-700">
                    {attemptReview.ai_analysis.next_steps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="space-y-4">
              {attemptReview.question_reviews.map((qr, idx) => (
                <div
                  key={qr.question_id}
                  className={`space-y-2.5 rounded-xl border p-4 ${
                    qr.is_correct
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-rose-200 bg-rose-50/40'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-700">
                        Q{idx + 1} · {qr.competency_label}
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
                          Passed ({qr.score_awarded}/{qr.max_score})
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4" />
                          Missed ({qr.score_awarded}/{qr.max_score})
                        </>
                      )}
                    </span>
                  </div>

                  <div className="text-sm font-semibold text-slate-900">{qr.prompt_text}</div>

                  {qr.question_type === 'typing' ? (
                    <div className="space-y-2 text-xs">
                      <div className="rounded-lg border border-slate-200 bg-white p-3 text-slate-800">
                        <span className="font-semibold text-slate-600">Your Answer: </span>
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
                        <span className="font-semibold">Selected: </span>
                        {(qr.selected_indices || []).map((i) => qr.options[i]).join(' | ') || '—'}
                      </div>
                      <div className="text-emerald-800">
                        <span className="font-semibold">Correct Choices: </span>
                        {(qr.correct_indices || []).map((i) => qr.options[i]).join(' | ')}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1 text-xs text-slate-700">
                      <div>
                        <span className="font-semibold">Your Choice:</span>{' '}
                        {qr.selected_option_index !== null
                          ? qr.options[qr.selected_option_index]
                          : '—'}
                      </div>
                      {!qr.is_correct && (
                        <div className="text-emerald-800">
                          <span className="font-semibold">Correct Choice:</span>{' '}
                          {qr.options[qr.correct_option_index]}
                        </div>
                      )}
                    </div>
                  )}

                  {qr.explanation && (
                    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-700">
                      <span className="font-semibold text-slate-900">Why: </span>
                      {qr.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* EXAM CATALOG VIEW */}
        {!activeAssessment && !attemptReview && (
          loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              Loading exams...
            </div>
          ) : (
            <div className="space-y-6">
              {/* Step 1 Universal Entry Diagnostic Tests */}
              {universalTests.map((univItem) => (
                <div
                  key={univItem.assessment_id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    <div className="bg-slate-100 lg:col-span-4">
                      <img
                        src={
                          univItem.cover_image_url ||
                          '/media/photos/baseline_diagnostic.jpg'
                        }
                        alt={univItem.title}
                        className="h-56 w-full object-cover lg:h-full"
                      />
                    </div>
                    <div className="flex flex-col justify-between space-y-5 p-6 lg:col-span-8">
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-0.5 text-xs font-semibold text-blue-700">
                            Step 1 · Universal Skill Diagnostic
                          </span>
                          {univItem.attempts_count > 0 && (
                            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-xs font-bold text-emerald-700">
                              Latest Score: {univItem.latest_score}%
                            </span>
                          )}
                        </div>
                        <h2 className="text-xl font-bold text-slate-900">
                          {univItem.title}
                        </h2>
                        <p className="text-sm text-slate-600">
                          {univItem.description ||
                            `Diagnostic check (~${univItem.estimated_minutes || 15} minutes) to measure strengths, detect skill gaps, and build your personalized course plan.`}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                        <button
                          type="button"
                          onClick={() => handleStartAssessment(univItem)}
                          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                        >
                          <Play className="h-3.5 w-3.5" />
                          {univItem.attempts_count > 0
                            ? 'Retake Diagnostic'
                            : 'Start Diagnostic Test'}
                        </button>
                        {univItem.latest_attempt_id && (
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenReview(univItem.latest_attempt_id)
                            }
                            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            View AI Gap Report &amp; Answers
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Skill Certification Exams */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Certification Exams (Pass at 80%+)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Earn printable certificates and gold badges for every skill exam scored 80% or higher.
                    </p>
                  </div>

                  <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1">
                    {[
                      { id: 'all', label: `All (${skillExams.length})` },
                      {
                        id: 'certified',
                        label: `Certified (${skillExams.filter((e) => (e.latest_score || 0) >= 80).length})`,
                      },
                      {
                        id: 'todo',
                        label: `To Pass (${skillExams.filter((e) => (e.latest_score || 0) < 80).length})`,
                      },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setFilter(t.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          filter === t.id
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filteredExams.map((item) => {
                    const certified = (item.latest_score || 0) >= 80;
                    return (
                      <div
                        key={item.assignment_id}
                        className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm ${
                          certified ? 'border-emerald-200' : 'border-slate-200'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-base font-bold text-slate-900 leading-snug">
                              {item.title}
                            </h3>
                            <span
                              className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                                certified
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : item.attempts_count > 0
                                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                                  : 'border-slate-200 bg-slate-100 text-slate-600'
                              }`}
                            >
                              {item.attempts_count > 0 ? `${item.latest_score}%` : 'Not Taken'}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1">
                              {item.question_count} Questions
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1">
                              <Clock className="h-3 w-3" /> ~{item.estimated_minutes || 12}m
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2.5 py-1 font-medium text-blue-700">
                              Pass: {item.passing_score}%
                            </span>
                          </div>
                        </div>

                        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                          <button
                            type="button"
                            onClick={() => handleStartAssessment(item)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            <Play className="h-3.5 w-3.5" />
                            {item.attempts_count > 0 ? 'Retake Exam' : 'Start Exam'}
                          </button>

                          {certified && item.latest_attempt_id && (
                            <button
                              type="button"
                              onClick={() => handleOpenCertificate(item)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-600"
                            >
                              <Award className="h-3.5 w-3.5" />
                              Certificate
                            </button>
                          )}

                          {item.latest_attempt_id && (
                            <button
                              type="button"
                              onClick={() => handleOpenReview(item.latest_attempt_id)}
                              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              Review
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )
        )}

        <CertificateModal
          certificate={certificateData}
          onClose={() => setCertificateData(null)}
        />
      </div>
    </EmployeeShell>
  );
}
