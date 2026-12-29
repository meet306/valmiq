import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Copy,
  Download,
  FileText,
  Keyboard,
  Lightbulb,
  ListChecks,
  Play,
  PlayCircle,
  Square,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import VideoLessonPlayer from '../../components/VideoLessonPlayer';
import {
  QuestionTypeBadge,
  RubricFeedbackBlock,
  findMatchingCertExam,
} from '../../components/employee/QuestionWidgets';
import { COURSE_CURRICULUM_EXTRAS } from '../../data/courseCurriculumData';
import { extractApiError } from '../../services/api';
import {
  completeMyModuleLesson,
  downloadMaterialBlob,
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

  // Active Course Studio state
  const [activeModule, setActiveModule] = useState(null);
  // Step keys: 'video' | 'reading' | 'lab' | 'checklist' | 'quiz'
  const [activeStep, setActiveStep] = useState('video');

  // Interactive Lab & Checklist UI state (per open course)
  const [casePickedIdx, setCasePickedIdx] = useState(null);
  const [caseChecked, setCaseChecked] = useState(false);
  const [labCompletedMap, setLabCompletedMap] = useState({});
  const [checkedChecklistItems, setCheckedChecklistItems] = useState({});
  const [copiedTemplate, setCopiedTemplate] = useState(false);

  // Quiz state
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
      setCasePickedIdx(null);
      setCaseChecked(false);
      setCheckedChecklistItems({});
      setCopiedTemplate(false);

      if (mod.status === 'ASSIGNED') {
        try {
          await startMyModule(mod.assignment_id);
          await loadData();
        } catch {
          // Non-fatal telemetry failure
        }
      }
      setActiveModule(mod);

      const doneIds = mod.completed_lesson_ids || [];
      const key = mod.competency_key;
      if (!doneIds.includes(`${key}_video`)) {
        setActiveStep('video');
      } else if (!doneIds.includes(`${key}_playbook`)) {
        setActiveStep('reading');
      } else if (!doneIds.includes(`${key}_checklist`)) {
        setActiveStep('checklist');
      } else {
        setActiveStep('quiz');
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

  const markBackendLessonDone = async (lessonId, nextStepKey) => {
    if (!activeModule) return;
    const doneIds = activeModule.completed_lesson_ids || [];
    if (doneIds.includes(lessonId)) {
      setActiveStep(nextStepKey);
      return;
    }

    setSavingAction(true);
    setError('');
    try {
      await completeMyModuleLesson(activeModule.assignment_id, lessonId);
      const refreshed = await loadData();
      const updatedMod = refreshed?.modList?.find(
        (m) => m.assignment_id === activeModule.assignment_id
      );
      if (updatedMod) setActiveModule(updatedMod);
      setSuccess('Step completed (+15 XP)! Continuing to next section.');
      setActiveStep(nextStepKey);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSavingAction(false);
    }
  };

  const handleCopyTemplate = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTemplate(true);
      setTimeout(() => setCopiedTemplate(false), 2000);
    } catch {
      setCopiedTemplate(false);
    }
  };

  const handleDownloadMaterial = async (mat) => {
    try {
      const blob = await downloadMaterialBlob(mat.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = mat.file_name || 'study-material';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractApiError(err));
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
        `Please complete all ${qs.length} questions (check minimum length on typed answers) before submitting.`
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
          `Scored ${res.score}% (need 60%+ to pass). Review the hints below and try again.`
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

  // Render active course curriculum details
  const renderCourseStudio = () => {
    const key = activeModule.competency_key;
    const extras = COURSE_CURRICULUM_EXTRAS[key] || {};
    const lessons = activeModule.lessons || [];
    const doneIds = activeModule.completed_lesson_ids || [];

    const videoLesson =
      lessons.find((l) => l.type === 'video' || l.id.endsWith('_video')) || lessons[0];
    const playbookLesson =
      lessons.find((l) => l.id.endsWith('_playbook')) || lessons[1];
    const checklistLesson =
      lessons.find((l) => l.id.endsWith('_checklist')) || lessons[2];

    const videoDone = videoLesson ? doneIds.includes(videoLesson.id) : false;
    const readingDone = playbookLesson ? doneIds.includes(playbookLesson.id) : false;
    const labDone = Boolean(labCompletedMap[activeModule.assignment_id]) || activeModule.status === 'COMPLETED';
    const checklistDone = checklistLesson ? doneIds.includes(checklistLesson.id) : false;
    const quizDone = activeModule.status === 'COMPLETED';

    const syllabusSections = [
      {
        group: 'Section 1 · Watch',
        items: [
          {
            id: 'video',
            num: '1',
            title: 'Video Briefing',
            meta: '~10 min · YouTube',
            icon: PlayCircle,
            done: videoDone,
          },
        ],
      },
      {
        group: 'Section 2 · Read & Practice',
        items: [
          {
            id: 'reading',
            num: '2',
            title: 'Deep-Dive Reading Guide',
            meta: '~5 min · Core Rules',
            icon: BookOpen,
            done: readingDone,
          },
          {
            id: 'lab',
            num: '3',
            title: 'Examples & Case Study',
            meta: '~4 min · Interactive',
            icon: Lightbulb,
            done: labDone,
          },
        ],
      },
      {
        group: 'Section 3 · Apply & Test',
        items: [
          {
            id: 'checklist',
            num: '4',
            title: 'Checklist & Template',
            meta: '~3 min · Action Sheet',
            icon: ListChecks,
            done: checklistDone,
          },
          {
            id: 'quiz',
            num: '5',
            title: `Skill Mastery Test (${activeModule.quiz_questions?.length || 4} Qs)`,
            meta:
              activeModule.quiz_score !== null && activeModule.quiz_score !== undefined
                ? `Best Score: ${activeModule.quiz_score}%`
                : 'Pass 60%+ · Typing & MCQ',
            icon: Zap,
            done: quizDone,
          },
        ],
      },
    ];

    const checklistArr =
      extras.checklistItems || activeModule.key_points || playbookLesson?.key_points || [];

    return (
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Clean Studio Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-bold uppercase text-blue-700">
                {key.replace(/_/g, ' ')}
              </span>
              <span className="font-medium text-slate-500">
                +{activeModule.xp_reward} XP Reward
              </span>
            </div>
            <h2 className="mt-1 truncate text-xl font-bold text-slate-900">
              {activeModule.title}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <div className="text-xs font-bold text-slate-800">
                {Math.round(activeModule.progress_percent || 0)}% Complete
              </div>
              <div className="mt-1 h-1.5 w-32 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${activeModule.progress_percent || 0}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveModule(null)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All Courses
            </button>
          </div>
        </div>

        {/* 2-Column Studio Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Course Curriculum Sidebar */}
          <aside className="border-b border-slate-200 bg-slate-50/70 p-4 lg:col-span-4 lg:border-b-0 lg:border-r xl:col-span-3 space-y-5">
            {syllabusSections.map((section) => (
              <div key={section.group} className="space-y-1.5">
                <div className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {section.group}
                </div>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeStep === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveStep(item.id)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                        active
                          ? 'border-blue-600 bg-white shadow-sm ring-1 ring-blue-100'
                          : 'border-transparent hover:bg-white/80'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${
                          item.done
                            ? 'bg-emerald-100 text-emerald-700'
                            : active
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {item.done ? <Check className="h-3.5 w-3.5" /> : item.num}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                          <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate">{item.title}</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">{item.meta}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}
          </aside>

          {/* Right Active Learning Panel */}
          <div className="p-5 sm:p-7 lg:col-span-8 xl:col-span-9">
            {/* STEP 1: VIDEO BRIEFING */}
            {activeStep === 'video' && (
              <div className="animate-fade-up space-y-5">
                <div className="border-b border-slate-100 pb-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    Lesson 1 · Video Briefing
                  </div>
                  <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                    {videoLesson?.title || activeModule.title}
                  </h3>
                </div>

                <VideoLessonPlayer
                  lesson={videoLesson}
                  videoUrl={videoLesson?.video_url || activeModule.video_url}
                  highlights={extras.videoHighlights || videoLesson?.key_points || []}
                  isCompleted={videoDone}
                  saving={savingAction}
                  onCompleteLesson={() =>
                    videoLesson
                      ? markBackendLessonDone(videoLesson.id, 'reading')
                      : setActiveStep('reading')
                  }
                />
              </div>
            )}

            {/* STEP 2: DEEP-DIVE READING GUIDE */}
            {activeStep === 'reading' && (
              <div className="animate-fade-up space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                      Lesson 2 · Core Reading Guide (~5 min)
                    </div>
                    <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                      Essential Rules &amp; How It Works at Work
                    </h3>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                    3 Short Sections
                  </span>
                </div>

                <div className="space-y-4">
                  {(extras.readingSections || []).map((sec) => (
                    <div
                      key={sec.heading}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-5"
                    >
                      <h4 className="text-sm font-bold text-slate-900">{sec.heading}</h4>
                      <p className="mt-2 text-sm leading-relaxed text-slate-700">{sec.body}</p>
                    </div>
                  ))}
                  {!extras.readingSections?.length &&
                    lessons
                      .filter((l) => l.type !== 'video')
                      .map((les) => (
                        <div
                          key={les.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/60 p-5 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-bold text-slate-900">{les.title}</h4>
                            {les.duration_minutes && (
                              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 border border-slate-200">
                                ~{les.duration_minutes} min
                              </span>
                            )}
                          </div>
                          {les.summary && (
                            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                              {les.summary}
                            </p>
                          )}
                          {les.key_points?.length > 0 && (
                            <ul className="mt-2 space-y-1 text-xs text-slate-700">
                              {les.key_points.map((pt, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                                  <span>{pt}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                </div>

                {activeModule.materials?.length > 0 && (
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Downloadable Study Materials ({activeModule.materials.length})
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {activeModule.materials.map((mat) => (
                        <button
                          key={mat.id}
                          type="button"
                          onClick={() => handleDownloadMaterial(mat)}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left transition hover:border-blue-300 hover:bg-blue-50/40"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <FileText className="h-4 w-4 shrink-0 text-blue-600" />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-slate-900">
                                {mat.title}
                              </div>
                              <div className="truncate text-[11px] text-slate-500">
                                {mat.file_name}
                              </div>
                            </div>
                          </div>
                          <Download className="h-4 w-4 shrink-0 text-slate-500" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {playbookLesson?.summary && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-5">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
                      <FileText className="h-4 w-4" />
                      Quick Summary Card
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-800">
                      {playbookLesson.summary}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setActiveStep('video')}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    ← Back to Video
                  </button>
                  <button
                    type="button"
                    disabled={savingAction}
                    onClick={() =>
                      playbookLesson
                        ? markBackendLessonDone(playbookLesson.id, 'lab')
                        : setActiveStep('lab')
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
                  >
                    {readingDone
                      ? 'Next: Examples & Case Study →'
                      : 'Finish Reading & Continue (+15 XP) →'}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: BAD VS GOOD EXAMPLES + INTERACTIVE CASE STUDY */}
            {activeStep === 'lab' && (
              <div className="animate-fade-up space-y-6">
                <div className="border-b border-slate-100 pb-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    Lesson 3 · Real Examples &amp; Mini Case Study (~4 min)
                  </div>
                  <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                    Compare Mistakes vs. Best Practice
                  </h3>
                </div>

                {/* Bad vs Good Comparisons */}
                <div className="space-y-4">
                  {!(extras.comparisons || []).length && !extras.caseStudy && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-2">
                      <div className="text-sm font-bold text-slate-900">
                        Applied Workplace Review
                      </div>
                      <p className="text-xs leading-relaxed text-slate-700">
                        {activeModule.description ||
                          'Review the course video and reading notes, apply key rules to your daily tasks, and advance to the checklist and mastery test.'}
                      </p>
                    </div>
                  )}
                  {(extras.comparisons || []).map((cmp) => (
                    <div
                      key={cmp.label}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
                    >
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Example: {cmp.label}
                      </div>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 space-y-2">
                          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700">
                            <XCircle className="h-4 w-4" />
                            Risky Mistake
                          </div>
                          <div className="rounded-lg border border-rose-200 bg-white p-3 font-mono text-xs text-slate-800">
                            {cmp.bad}
                          </div>
                          <p className="text-xs text-rose-900">{cmp.whyBad}</p>
                        </div>

                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
                          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                            <CheckCircle2 className="h-4 w-4" />
                            Safe Best Practice
                          </div>
                          <div className="rounded-lg border border-emerald-200 bg-white p-3 font-mono text-xs text-slate-800">
                            {cmp.good}
                          </div>
                          <p className="text-xs text-emerald-900">{cmp.whyGood}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Mini Case Study Quick Comprehension Check */}
                {extras.caseStudy && (
                  <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5 space-y-4">
                    <div>
                      <span className="inline-block rounded-md bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-800">
                        Case Study Quick Check
                      </span>
                      <h4 className="mt-1.5 text-base font-bold text-slate-900">
                        {extras.caseStudy.title}
                      </h4>
                      <p className="mt-1 text-sm leading-relaxed text-slate-700">
                        {extras.caseStudy.situation}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-bold text-slate-900">
                        {extras.caseStudy.question}
                      </div>
                      {extras.caseStudy.options.map((opt, idx) => {
                        const picked = casePickedIdx === idx;
                        const isRight = idx === extras.caseStudy.correctIndex;
                        let style = 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800';
                        if (caseChecked) {
                          if (isRight) style = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                          else if (picked) style = 'border-rose-400 bg-rose-50 text-rose-900';
                        } else if (picked) {
                          style = 'border-blue-600 bg-blue-50 text-slate-900 ring-1 ring-blue-600';
                        }
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setCasePickedIdx(idx);
                              setCaseChecked(true);
                              setLabCompletedMap((prev) => ({
                                ...prev,
                                [activeModule.assignment_id]: true,
                              }));
                            }}
                            className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left text-xs font-medium transition ${style}`}
                          >
                            <span>{opt}</span>
                            {caseChecked && isRight && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {caseChecked && (
                      <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-700">
                        <strong className="text-slate-900">Takeaway: </strong>
                        {extras.caseStudy.explanation}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setActiveStep('reading')}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    ← Back to Reading
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLabCompletedMap((prev) => ({
                        ...prev,
                        [activeModule.assignment_id]: true,
                      }));
                      setActiveStep('checklist');
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Next: Checklist &amp; Template →
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: CHECKLIST & COPY-READY TEMPLATE */}
            {activeStep === 'checklist' && (
              <div className="animate-fade-up space-y-6">
                <div className="border-b border-slate-100 pb-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                    Lesson 4 · Action Checklist &amp; Reference Template (~3 min)
                  </div>
                  <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                    Pre-Flight Checklist Before Real Work
                  </h3>
                </div>

                {/* Interactive Self-Checklist */}
                <div className="space-y-2.5">
                  {checklistArr.length === 0 && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
                      Confirm you have watched all video briefings, read the attached study materials, and are ready for the Skill Mastery Test.
                    </div>
                  )}
                  {checklistArr.map((itemText, idx) => {
                    const ckKey = `${activeModule.assignment_id}_${idx}`;
                    const checked = Boolean(checkedChecklistItems[ckKey]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setCheckedChecklistItems((prev) => ({
                            ...prev,
                            [ckKey]: !prev[ckKey],
                          }))
                        }
                        className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left text-sm transition ${
                          checked
                            ? 'border-emerald-300 bg-emerald-50/60 text-slate-900'
                            : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-white'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <Square className="h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <span className="font-medium">{itemText}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Copyable Workplace Template */}
                {extras.templateCode && (
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-900 text-slate-100">
                    <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5 text-xs">
                      <span className="font-semibold text-slate-300">
                        {extras.templateTitle || 'Copy-Ready Template'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyTemplate(extras.templateCode)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1 font-semibold text-white hover:bg-slate-700"
                      >
                        {copiedTemplate ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Template
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="whitespace-pre-wrap p-4 font-mono text-xs leading-relaxed text-slate-200">
                      {extras.templateCode}
                    </pre>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setActiveStep('lab')}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    ← Back to Case Study
                  </button>
                  <button
                    type="button"
                    disabled={savingAction}
                    onClick={() =>
                      checklistLesson
                        ? markBackendLessonDone(checklistLesson.id, 'quiz')
                        : setActiveStep('quiz')
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
                  >
                    {checklistDone
                      ? 'Proceed to Skill Mastery Test →'
                      : 'Complete Checklist & Take Skill Test (+15 XP) →'}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 5: FINAL SKILL MASTERY TEST */}
            {activeStep === 'quiz' && (
              <form ref={quizTopRef} onSubmit={handleSubmitQuiz} className="animate-fade-up space-y-6">
                <div className="border-b border-slate-100 pb-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    Final Step · Skill Mastery Test (Pass at 60%+)
                  </div>
                  <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                    Show What You Learned
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Pass this practical check (including hands-on typing and scenario choices) to finish the course and earn +{activeModule.xp_reward} XP.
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
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-white p-3.5 text-xs">
                          <div>
                            <div className="font-bold text-slate-900">
                              Ready for Certificate: {certExam.title}
                            </div>
                            <div className="text-slate-600">
                              Score 80%+ on the Certification Exam to unlock your printable PDF certificate.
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
                            Take Certification Exam →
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

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveStep('checklist')}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    ← Back to Checklist
                  </button>
                  <button
                    type="submit"
                    disabled={savingAction}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {savingAction ? 'Grading Test...' : 'Submit Skill Mastery Test'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  };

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

        {activeModule ? (
          renderCourseStudio()
        ) : loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading courses...
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {gapCount > 0
                    ? `${gapCount} Priority Gap Course(s) First`
                    : `${completedCount} of ${enrichedModules.length} Courses Completed`}
                </h2>
                <p className="text-xs text-slate-500">
                  Each course includes a video briefing, reading guide, Bad vs. Good comparison lab, case study check, template, and practical mastery test.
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
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = '/media/photos/baseline_diagnostic.jpg';
                        }}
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
                          <PlayCircle className="h-3.5 w-3.5 text-blue-600" /> Video + Reading
                        </span>
                        {mod.materials?.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                            <FileText className="h-3.5 w-3.5 text-emerald-600" /> {mod.materials.length} File(s)
                          </span>
                        )}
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
