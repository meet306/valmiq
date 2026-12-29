import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  FolderPlus,
  Layers,
  Plus,
  Send,
  Trash2,
  Upload,
  Users,
  Video,
} from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import {
  assignAllOrgAssessment,
  assignAllOrgModule,
  assignOrgAssessment,
  assignOrgModule,
  createOrgAssessment,
  createOrgCompetency,
  createOrgModule,
  deleteOrgAssessment,
  deleteOrgCompetency,
  deleteOrgMaterial,
  deleteOrgModule,
  downloadMaterialBlob,
  fetchCompetencies,
  fetchOrgAssessments,
  fetchOrgMaterials,
  fetchOrgModules,
  fetchUsers,
  seedOrgCurriculum,
  uploadOrgMaterial,
} from '../../services/platform';
import OrganizationShell from './OrganizationShell';

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function LearningManagementPage() {
  const { user, hasPermission } = useAuth();
  const basePath = user?.role === 'ORGANIZATION_ADMIN' ? '/org' : '/subadmin';
  const canManageAssess =
    user?.role === 'ORGANIZATION_ADMIN' || hasPermission('assessment.manage');
  const canAssignAssess =
    user?.role === 'ORGANIZATION_ADMIN' || hasPermission('assessment.assign');
  const canManageTrain =
    user?.role === 'ORGANIZATION_ADMIN' || hasPermission('training.manage');
  const canAssignTrain =
    user?.role === 'ORGANIZATION_ADMIN' || hasPermission('training.assign');

  const [activeTab, setActiveTab] = useState('skills');
  const [competencies, setCompetencies] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [modules, setModules] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedUserIds, setSelectedUserIds] = useState([]);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busyAction, setBusyAction] = useState('');

  // Tab 1: Custom Skill Creator
  const [skillLabel, setSkillLabel] = useState('');
  const [skillCategory, setSkillCategory] = useState('GENERAL');
  const [skillDesc, setSkillDesc] = useState('');

  // Tab 2: Rich Course Builder
  const [modTitle, setModTitle] = useState('');
  const [modComp, setModComp] = useState('prompt_engineering');
  const [modLevel, setModLevel] = useState('INTERMEDIATE');
  const [modDesc, setModDesc] = useState('');
  const [modMinutes, setModMinutes] = useState(20);
  const [modXp, setModXp] = useState(120);
  const [modAssignAll, setModAssignAll] = useState(true);

  const [lessonType, setLessonType] = useState('video');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonVideoUrl, setLessonVideoUrl] = useState('');
  const [lessonDuration, setLessonDuration] = useState(8);
  const [lessonSummary, setLessonSummary] = useState('');
  const [lessonKeyPoints, setLessonKeyPoints] = useState('');
  const [draftLessons, setDraftLessons] = useState([]);

  const [selectedMaterialIds, setSelectedMaterialIds] = useState([]);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadFile, setUploadFile] = useState(null);

  // Course Mastery Quiz Draft
  const [mQuizType, setMQuizType] = useState('mcq');
  const [mQuizPrompt, setMQuizPrompt] = useState('');
  const [mQuizOpts, setMQuizOpts] = useState(['', '', '', '']);
  const [mQuizCorrectIdx, setMQuizCorrectIdx] = useState(0);
  const [mQuizCorrectMulti, setMQuizCorrectMulti] = useState([0]);
  const [mQuizKeywords, setMQuizKeywords] = useState('');
  const [mQuizSample, setMQuizSample] = useState('');
  const [mQuizExplanation, setMQuizExplanation] = useState('');
  const [draftModuleQuiz, setDraftModuleQuiz] = useState([]);

  // Tab 3: Assessment / Universal Test Builder
  const [assessMode, setAssessMode] = useState('universal'); // 'universal' | 'certification'
  const [assessTitle, setAssessTitle] = useState('');
  const [assessDesc, setAssessDesc] = useState('');
  const [assessTargetComp, setAssessTargetComp] = useState('prompt_engineering');
  const [assessPassing, setAssessPassing] = useState(80);
  const [assessMinutes, setAssessMinutes] = useState(18);
  const [assessAssignAll, setAssessAssignAll] = useState(true);

  const [qComp, setQComp] = useState('prompt_engineering');
  const [qType, setQType] = useState('mcq');
  const [qPrompt, setQPrompt] = useState('');
  const [qOpts, setQOpts] = useState(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState(0);
  const [qCorrectMulti, setQCorrectMulti] = useState([0]);
  const [qKeywords, setQKeywords] = useState('');
  const [qForbidden, setQForbidden] = useState('');
  const [qSample, setQSample] = useState('');
  const [qExplanation, setQExplanation] = useState('');
  const [draftQuestions, setDraftQuestions] = useState([]);

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [comps, empRes, assessList, modList, matList] = await Promise.all([
        fetchCompetencies(),
        hasPermission('employee.view') || user?.role === 'ORGANIZATION_ADMIN'
          ? fetchUsers({ role: 'EMPLOYEE', status: 'ACTIVE', page_size: 100 })
          : Promise.resolve({ items: [] }),
        hasPermission('assessment.view') || canManageAssess
          ? fetchOrgAssessments()
          : Promise.resolve([]),
        hasPermission('training.view') || canManageTrain
          ? fetchOrgModules()
          : Promise.resolve([]),
        hasPermission('training.view') || canManageTrain
          ? fetchOrgMaterials()
          : Promise.resolve([]),
      ]);
      const safeComps = comps || [];
      setCompetencies(safeComps);
      if (safeComps.length > 0 && !safeComps.some((c) => c.key === modComp)) {
        setModComp(safeComps[0].key);
        setQComp(safeComps[0].key);
        setAssessTargetComp(safeComps[0].key);
      }
      setEmployees(empRes.items || []);
      setAssessments(assessList || []);
      setModules(modList || []);
      setMaterials(matList || []);
    } catch (err) {
      setError(extractApiError(err));
    }
  }, [canManageAssess, canManageTrain, hasPermission, user?.role]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateSkill = async (e) => {
    e.preventDefault();
    if (!skillLabel.trim()) {
      setError('Enter a skill name (e.g. Cloud Security, Sales Negotiation).');
      return;
    }
    setError('');
    setSuccess('');
    setBusyAction('create_skill');
    try {
      const created = await createOrgCompetency({
        label: skillLabel.trim(),
        category: skillCategory,
        description: skillDesc.trim() || null,
      });
      setSkillLabel('');
      setSkillDesc('');
      setModComp(created.key);
      setQComp(created.key);
      setAssessTargetComp(created.key);
      setSuccess(`Added custom skill "${created.label}". You can now build courses and exams for it.`);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setBusyAction('');
    }
  };

  const handleDeleteSkill = async (compKey, label) => {
    setError('');
    setSuccess('');
    try {
      await deleteOrgCompetency(compKey);
      setSuccess(`Removed custom skill "${label}".`);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleUploadMaterial = async (e) => {
    e.preventDefault();
    if (!uploadFile) {
      setError('Select a PDF, text, Word, PowerPoint, or CSV file first.');
      return;
    }
    if (uploadFile.size > 8 * 1024 * 1024) {
      setError('Please upload files up to 8 MB in size.');
      return;
    }
    setError('');
    setSuccess('');
    setBusyAction('upload_file');
    try {
      const base64 = await fileToBase64(uploadFile);
      const res = await uploadOrgMaterial({
        title: uploadTitle.trim() || uploadFile.name,
        file_name: uploadFile.name,
        content_type: uploadFile.type || 'application/octet-stream',
        content_base64: base64,
      });
      setSelectedMaterialIds((prev) => [...prev, res.id]);
      setUploadTitle('');
      setUploadFile(null);
      setSuccess(`Uploaded "${res.file_name}" and linked it to your draft course.`);
      await loadAll();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setBusyAction('');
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

  const addDraftLesson = () => {
    if (!lessonTitle.trim()) {
      setError('Enter a lesson title.');
      return;
    }
    if (lessonType === 'video' && !lessonVideoUrl.trim()) {
      setError('Enter a YouTube or MP4 video URL for a video lesson.');
      return;
    }
    if (lessonType === 'reading' && !lessonSummary.trim()) {
      setError('Enter the reading content/notes for a text lesson.');
      return;
    }
    setError('');
    const points = lessonKeyPoints
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    setDraftLessons((prev) => [
      ...prev,
      {
        id: `lesson_${Date.now()}_${prev.length + 1}`,
        title: lessonTitle.trim(),
        type: lessonType,
        duration_minutes: Number(lessonDuration) || 8,
        video_url: lessonType === 'video' ? lessonVideoUrl.trim() : null,
        summary: lessonSummary.trim() || null,
        key_points: points.length ? points : undefined,
      },
    ]);
    setLessonTitle('');
    setLessonVideoUrl('');
    setLessonSummary('');
    setLessonKeyPoints('');
  };

  const addDraftModuleQuiz = () => {
    if (!mQuizPrompt.trim()) {
      setError('Enter a quiz question prompt.');
      return;
    }
    const id = `mq_${Date.now()}_${draftModuleQuiz.length + 1}`;
    if (mQuizType === 'typing') {
      const groups = mQuizKeywords
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((kw) => ({ label: kw, keywords: [kw.toLowerCase()] }));
      if (groups.length === 0) {
        setError('Enter at least one comma-separated required keyword for the writing check.');
        return;
      }
      setDraftModuleQuiz((prev) => [
        ...prev,
        {
          id,
          type: 'typing',
          prompt: mQuizPrompt.trim(),
          metadata: {
            rubric_groups: groups,
            forbidden_patterns: [],
            min_words: 5,
            sample_answer: mQuizSample.trim() || undefined,
          },
          explanation: mQuizExplanation.trim() || 'Reviewed against key concepts.',
        },
      ]);
    } else {
      const opts = mQuizOpts.map((o) => o.trim()).filter(Boolean);
      if (opts.length < 2) {
        setError('Enter at least two answer options.');
        return;
      }
      const validIndices = mQuizCorrectMulti.filter((idx) => idx < opts.length);
      setDraftModuleQuiz((prev) => [
        ...prev,
        {
          id,
          type: mQuizType,
          prompt: mQuizPrompt.trim(),
          options: opts,
          correct_index:
            mQuizType === 'mcq'
              ? mQuizCorrectIdx < opts.length
                ? mQuizCorrectIdx
                : 0
              : 0,
          metadata:
            mQuizType === 'multi_select'
              ? { correct_indices: validIndices.length ? validIndices : [0] }
              : undefined,
          explanation: mQuizExplanation.trim() || undefined,
        },
      ]);
    }
    setError('');
    setMQuizPrompt('');
    setMQuizOpts(['', '', '', '']);
    setMQuizCorrectIdx(0);
    setMQuizCorrectMulti([0]);
    setMQuizKeywords('');
    setMQuizSample('');
    setMQuizExplanation('');
  };

  const handleCreateModule = async (e) => {
    e.preventDefault();
    if (!modTitle.trim()) {
      setError('Enter a course title.');
      return;
    }
    setError('');
    setSuccess('');
    setBusyAction('create_module');
    try {
      const firstVideoLesson = draftLessons.find((l) => l.type === 'video' && l.video_url);
      await createOrgModule({
        title: modTitle.trim(),
        description: modDesc.trim() || null,
        competency_key: modComp,
        level: modLevel,
        video_url: firstVideoLesson?.video_url || null,
        estimated_minutes: Number(modMinutes) || 20,
        xp_reward: Number(modXp) || 100,
        lessons: draftLessons.length ? draftLessons : null,
        quiz_questions: draftModuleQuiz.length ? draftModuleQuiz : null,
        material_ids: selectedMaterialIds.length ? selectedMaterialIds : null,
        assign_to_all_employees: modAssignAll,
      });
      setModTitle('');
      setModDesc('');
      setDraftLessons([]);
      setDraftModuleQuiz([]);
      setSelectedMaterialIds([]);
      setSuccess(
        `Course "${modTitle.trim()}" created${modAssignAll ? ' and assigned to all active employees' : ''}.`
      );
      await loadAll();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setBusyAction('');
    }
  };

  const addDraftAssessQuestion = () => {
    if (!qPrompt.trim()) {
      setError('Enter the question text first.');
      return;
    }
    const targetKey = assessMode === 'certification' ? assessTargetComp : qComp;
    if (qType === 'typing') {
      const groups = qKeywords
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((kw) => ({ label: kw, keywords: [kw.toLowerCase()] }));
      if (groups.length === 0) {
        setError('Enter at least one required keyword (comma-separated) for a writing challenge.');
        return;
      }
      const forbidden = qForbidden
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      setDraftQuestions((prev) => [
        ...prev,
        {
          competency_key: targetKey,
          question_type: 'typing',
          prompt_text: qPrompt.trim(),
          options: [],
          correct_option_index: 0,
          metadata: {
            rubric_groups: groups,
            forbidden_patterns: forbidden,
            min_words: 5,
            sample_answer: qSample.trim() || undefined,
          },
          explanation: qExplanation.trim() || null,
          max_score: 10,
        },
      ]);
    } else {
      const options = qOpts.map((o) => o.trim()).filter(Boolean);
      if (options.length < 2) {
        setError('Provide at least two answer choices.');
        return;
      }
      const validMulti = qCorrectMulti.filter((idx) => idx < options.length);
      setDraftQuestions((prev) => [
        ...prev,
        {
          competency_key: targetKey,
          question_type: qType,
          prompt_text: qPrompt.trim(),
          options,
          correct_option_index:
            qType === 'mcq' ? (qCorrect < options.length ? qCorrect : 0) : 0,
          metadata:
            qType === 'multi_select'
              ? { correct_indices: validMulti.length ? validMulti : [0] }
              : null,
          explanation: qExplanation.trim() || null,
          max_score: 10,
        },
      ]);
    }
    setError('');
    setQPrompt('');
    setQOpts(['', '', '', '']);
    setQCorrect(0);
    setQCorrectMulti([0]);
    setQKeywords('');
    setQForbidden('');
    setQSample('');
    setQExplanation('');
  };

  const handleCreateAssessment = async (e) => {
    e.preventDefault();
    if (!assessTitle.trim() || draftQuestions.length === 0) {
      setError('Add a title and at least one question before saving.');
      return;
    }
    setError('');
    setSuccess('');
    setBusyAction('create_assess');
    try {
      const isUniversal = assessMode === 'universal';
      await createOrgAssessment({
        title: assessTitle.trim(),
        description: assessDesc.trim() || null,
        category: isUniversal ? 'COMPREHENSIVE' : 'CERTIFICATION',
        difficulty: isUniversal ? 'STANDARD' : 'ADVANCED',
        estimated_minutes: Number(assessMinutes) || 15,
        passing_score: Number(assessPassing) || 80,
        is_universal: isUniversal,
        target_competency_key: isUniversal ? null : assessTargetComp,
        assign_to_all_employees: isUniversal ? true : assessAssignAll,
        questions: draftQuestions,
      });
      setAssessTitle('');
      setAssessDesc('');
      setDraftQuestions([]);
      setSuccess(
        isUniversal
          ? 'Universal Diagnostic created and assigned to all employees. Groq AI will detect skill gaps after submission.'
          : 'Certification Exam created with 80%+ pass target.'
      );
      await loadAll();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setBusyAction('');
    }
  };

  const toggleUser = (uid) => {
    setSelectedUserIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const compLabel = (key) =>
    competencies.find((c) => c.key === key)?.label || key.replaceAll('_', ' ');

  return (
    <OrganizationShell
      title="Learning Management Studio"
      breadcrumbs={[
        { label: 'Overview', to: basePath },
        { label: 'LMS Studio' },
      ]}
    >
      <div className="space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

        {/* Summary KPI Bar + Starter Sync */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-slate-500">Skills Catalog</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">{competencies.length}</div>
              <div className="text-[11px] text-slate-500">
                {competencies.filter((c) => c.is_custom).length} custom added
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-slate-500">Courses</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">{modules.length}</div>
              <div className="text-[11px] text-slate-500">Video, reading &amp; files</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-slate-500">Tests &amp; Exams</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">{assessments.length}</div>
              <div className="text-[11px] text-slate-500">
                {assessments.filter((a) => a.is_universal).length} universal entry test(s)
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-slate-500">Study Files</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">{materials.length}</div>
              <div className="text-[11px] text-slate-500">PDF, notes &amp; templates</div>
            </div>
          </div>

          {canManageAssess && canManageTrain && (
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-5">
              <div>
                <div className="text-sm font-bold text-slate-900">
                  Velmiq Starter AI Curriculum
                </div>
                <p className="mt-0.5 text-xs text-slate-600">
                  Populate or refresh the 8 starter AI skill courses, 1 universal baseline diagnostic, and 7 certification exams.
                </p>
              </div>
              <button
                type="button"
                disabled={busyAction === 'seed'}
                onClick={async () => {
                  setError('');
                  setSuccess('');
                  setBusyAction('seed');
                  try {
                    const res = await seedOrgCurriculum();
                    setSuccess(res.message);
                    await loadAll();
                  } catch (err) {
                    setError(extractApiError(err));
                  } finally {
                    setBusyAction('');
                  }
                }}
                className="inline-flex w-fit items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                <Layers className="h-3.5 w-3.5" />
                {busyAction === 'seed' ? 'Syncing Starter Catalog...' : 'Sync Starter Courses & Exams'}
              </button>
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {[
            { id: 'skills', label: '1. Skills & Subjects', icon: FolderPlus },
            { id: 'courses', label: '2. Course & File Studio', icon: BookOpen },
            { id: 'tests', label: '3. Universal & Exam Builder', icon: ClipboardList },
            { id: 'library', label: '4. Library & Assignments', icon: Users },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: SKILLS & SUBJECTS */}
        {activeTab === 'skills' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {canManageTrain && (
              <form
                onSubmit={handleCreateSkill}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5"
              >
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Add Custom Skill or Subject
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Train employees on any topic — engineering, cloud, sales, security, compliance, or product skills.
                  </p>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Skill Name
                  </label>
                  <input
                    value={skillLabel}
                    onChange={(e) => setSkillLabel(e.target.value)}
                    placeholder="e.g. Cloud Security, Python Testing, Consultative Sales"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Subject Category
                  </label>
                  <select
                    value={skillCategory}
                    onChange={(e) => setSkillCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  >
                    <option value="GENERAL">General Workplace</option>
                    <option value="ENGINEERING">Software &amp; Engineering</option>
                    <option value="CLOUD">Cloud &amp; DevOps</option>
                    <option value="SECURITY">Cybersecurity &amp; Compliance</option>
                    <option value="DATA">Data &amp; Analytics</option>
                    <option value="SALES">Sales &amp; Customer Success</option>
                    <option value="LEADERSHIP">Management &amp; Operations</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    What mastery looks like
                  </label>
                  <textarea
                    rows={3}
                    value={skillDesc}
                    onChange={(e) => setSkillDesc(e.target.value)}
                    placeholder="Describe practical workplace standards for this skill..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busyAction === 'create_skill'}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  Add Skill to Organization
                </button>
              </form>
            )}

            <div
              className={`rounded-xl border border-slate-200 bg-white p-6 ${
                canManageTrain ? 'lg:col-span-7' : 'lg:col-span-12'
              }`}
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Active Skills &amp; Competencies ({competencies.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Every skill here appears automatically in tests, courses, AI gap reports, and analytics.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {competencies.map((comp) => (
                  <div
                    key={comp.key}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{comp.label}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            comp.is_custom
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {comp.is_custom ? comp.category || 'CUSTOM' : 'STARTER'}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                        {comp.description}
                      </p>
                    </div>
                    {comp.is_custom && canManageTrain && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSkill(comp.key, comp.label)}
                        title="Delete custom skill"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: COURSE & FILE STUDIO */}
        {activeTab === 'courses' && canManageTrain && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Main Course Details + Save */}
            <div className="space-y-6 lg:col-span-7">
              <form
                onSubmit={handleCreateModule}
                className="space-y-5 rounded-xl border border-slate-200 bg-white p-6"
              >
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Create Multi-Lesson Course
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Combine video lessons, reading guides, uploaded PDF/doc study files, and a skill check quiz.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Course Title
                    </label>
                    <input
                      value={modTitle}
                      onChange={(e) => setModTitle(e.target.value)}
                      placeholder="e.g. Cloud Security & IAM Hardening"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Target Skill
                    </label>
                    <select
                      value={modComp}
                      onChange={(e) => setModComp(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    >
                      {competencies.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Difficulty Level
                    </label>
                    <select
                      value={modLevel}
                      onChange={(e) => setModLevel(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    >
                      <option value="BEGINNER">Beginner</option>
                      <option value="INTERMEDIATE">Intermediate</option>
                      <option value="ADVANCED">Advanced</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Estimated Minutes
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={600}
                      value={modMinutes}
                      onChange={(e) => setModMinutes(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Completion XP Reward
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      value={modXp}
                      onChange={(e) => setModXp(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Course Summary
                    </label>
                    <textarea
                      rows={2}
                      value={modDesc}
                      onChange={(e) => setModDesc(e.target.value)}
                      placeholder="What employees will learn and practice in this course..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                {/* Attached Study Files Selector */}
                {materials.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="mb-2 text-xs font-bold text-slate-800">
                      Attach Uploaded Study Files ({selectedMaterialIds.length} selected)
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {materials.map((mat) => {
                        const checked = selectedMaterialIds.includes(mat.id);
                        return (
                          <button
                            key={mat.id}
                            type="button"
                            onClick={() =>
                              setSelectedMaterialIds((prev) =>
                                checked ? prev.filter((id) => id !== mat.id) : [...prev, mat.id]
                              )
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                              checked
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            <FileText className="h-3.5 w-3.5" />
                            {mat.title} ({mat.file_name})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Draft Lessons Preview */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-2 text-xs font-bold text-slate-800">
                    Lessons Added to Course ({draftLessons.length})
                  </div>
                  {draftLessons.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Add video or reading lessons from the panel on the right, or leave empty for a starter outline.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {draftLessons.map((les, idx) => (
                        <div
                          key={les.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {les.type === 'video' ? (
                              <Video className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                            ) : (
                              <FileText className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            )}
                            <span className="truncate font-semibold text-slate-900">
                              {idx + 1}. {les.title}
                            </span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase text-slate-600">
                              {les.type} • {les.duration_minutes}m
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setDraftLessons((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Draft Mastery Quiz Preview */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-2 text-xs font-bold text-slate-800">
                    End-of-Course Mastery Questions ({draftModuleQuiz.length})
                  </div>
                  {draftModuleQuiz.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Add multiple-choice, multi-select, or typing quiz questions on the right (defaults to 2 automatic questions if none added).
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {draftModuleQuiz.map((q, idx) => (
                        <div
                          key={q.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <div className="min-w-0 truncate">
                            <span className="font-semibold text-slate-900">
                              Q{idx + 1} ({q.type || q.question_type}):
                            </span>{' '}
                            {q.prompt}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setDraftModuleQuiz((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={modAssignAll}
                    onChange={(e) => setModAssignAll(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600"
                  />
                  Immediately assign this course to all active employees
                </label>

                <button
                  type="submit"
                  disabled={busyAction === 'create_module'}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {busyAction === 'create_module' ? 'Publishing Course...' : 'Publish Course'}
                </button>
              </form>
            </div>

            {/* Right: Upload Study File + Lesson Adder + Quiz Adder */}
            <div className="space-y-6 lg:col-span-5">
              {/* Upload Study File */}
              <form
                onSubmit={handleUploadMaterial}
                className="space-y-3 rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-center gap-2">
                  <Upload className="h-4 w-4 text-blue-600" />
                  <h4 className="text-sm font-bold text-slate-900">
                    Upload Study File (PDF, Notes, Slides, CSV)
                  </h4>
                </div>
                <input
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="Material title (optional, defaults to filename)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  type="file"
                  accept=".pdf,.txt,.md,.csv,.doc,.docx,.ppt,.pptx"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
                />
                <button
                  type="submit"
                  disabled={busyAction === 'upload_file'}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {busyAction === 'upload_file' ? 'Uploading...' : 'Upload & Attach'}
                </button>
              </form>

              {/* Add Lesson Box */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900">
                    Add Video or Text Lesson
                  </h4>
                  <div className="flex rounded-lg border border-slate-200 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setLessonType('video')}
                      className={`rounded-md px-2.5 py-1 font-semibold ${
                        lessonType === 'video' ? 'bg-blue-600 text-white' : 'text-slate-600'
                      }`}
                    >
                      Video
                    </button>
                    <button
                      type="button"
                      onClick={() => setLessonType('reading')}
                      className={`rounded-md px-2.5 py-1 font-semibold ${
                        lessonType === 'reading' ? 'bg-blue-600 text-white' : 'text-slate-600'
                      }`}
                    >
                      Text Reading
                    </button>
                  </div>
                </div>
                <input
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="Lesson title"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                {lessonType === 'video' && (
                  <input
                    value={lessonVideoUrl}
                    onChange={(e) => setLessonVideoUrl(e.target.value)}
                    placeholder="YouTube URL (https://www.youtube.com/watch?v=...) or MP4 URL"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                  />
                )}
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={lessonDuration}
                  onChange={(e) => setLessonDuration(e.target.value)}
                  placeholder="Duration (minutes)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <textarea
                  rows={3}
                  value={lessonSummary}
                  onChange={(e) => setLessonSummary(e.target.value)}
                  placeholder={
                    lessonType === 'video'
                      ? 'Short briefing summary for learners...'
                      : 'Full reading lesson text, examples, and guidelines...'
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <textarea
                  rows={2}
                  value={lessonKeyPoints}
                  onChange={(e) => setLessonKeyPoints(e.target.value)}
                  placeholder="Key takeaways (one per line)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={addDraftLesson}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Lesson to Course
                </button>
              </div>

              {/* Add Mastery Quiz Question Box */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900">Add Mastery Quiz Question</h4>
                  <select
                    value={mQuizType}
                    onChange={(e) => setMQuizType(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold"
                  >
                    <option value="mcq">Single Choice</option>
                    <option value="multi_select">Multi Select</option>
                    <option value="typing">Typing / Scenario</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  value={mQuizPrompt}
                  onChange={(e) => setMQuizPrompt(e.target.value)}
                  placeholder="Quiz question prompt..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                {mQuizType === 'typing' ? (
                  <>
                    <input
                      value={mQuizKeywords}
                      onChange={(e) => setMQuizKeywords(e.target.value)}
                      placeholder="Required concepts (comma-separated, e.g. least privilege, mfa, kms)"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <input
                      value={mQuizSample}
                      onChange={(e) => setMQuizSample(e.target.value)}
                      placeholder="Example strong answer shown in review"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </>
                ) : (
                  <div className="space-y-2">
                    {mQuizOpts.map((val, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        {mQuizType === 'mcq' ? (
                          <input
                            type="radio"
                            name="mQuizCorrect"
                            checked={mQuizCorrectIdx === idx}
                            onChange={() => setMQuizCorrectIdx(idx)}
                          />
                        ) : (
                          <input
                            type="checkbox"
                            checked={mQuizCorrectMulti.includes(idx)}
                            onChange={() =>
                              setMQuizCorrectMulti((prev) =>
                                prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
                              )
                            }
                          />
                        )}
                        <input
                          value={val}
                          onChange={(e) =>
                            setMQuizOpts((prev) =>
                              prev.map((o, i) => (i === idx ? e.target.value : o))
                            )
                          }
                          placeholder={`Option ${idx + 1}${idx >= 2 ? ' (optional)' : ''}`}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                )}
                <input
                  value={mQuizExplanation}
                  onChange={(e) => setMQuizExplanation(e.target.value)}
                  placeholder="Feedback explanation shown after submission"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={addDraftModuleQuiz}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Quiz Question
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: UNIVERSAL TEST & EXAM BUILDER */}
        {activeTab === 'tests' && canManageAssess && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleCreateAssessment}
              className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6"
            >
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Build Universal Entry Test or Certification Exam
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Universal tests are auto-assigned to every employee; Groq AI analyzes their answers, flags weak skills, and assigns courses + certification exams.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setAssessMode('universal')}
                  className={`rounded-xl border p-3 text-left transition ${
                    assessMode === 'universal'
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">Universal Entry Test</div>
                  <div className="mt-0.5 text-[11px] text-slate-600">
                    Assigned to all employees; mixes skills &amp; triggers AI gap diagnosis.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setAssessMode('certification')}
                  className={`rounded-xl border p-3 text-left transition ${
                    assessMode === 'certification'
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">Certification Exam</div>
                  <div className="mt-0.5 text-[11px] text-slate-600">
                    Focused on one skill; scoring 80%+ issues a verified certificate.
                  </div>
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Assessment Title
                  </label>
                  <input
                    value={assessTitle}
                    onChange={(e) => setAssessTitle(e.target.value)}
                    placeholder={
                      assessMode === 'universal'
                        ? 'e.g. Company-Wide Onboarding Skill Check'
                        : 'e.g. Cloud Security Specialist Certification'
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Instructions / Description
                  </label>
                  <textarea
                    rows={2}
                    value={assessDesc}
                    onChange={(e) => setAssessDesc(e.target.value)}
                    placeholder="What this test evaluates..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {assessMode === 'certification' && (
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Certificate Skill Area
                      </label>
                      <select
                        value={assessTargetComp}
                        onChange={(e) => setAssessTargetComp(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        {competencies.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Pass Target (%)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={assessPassing}
                      onChange={(e) => setAssessPassing(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Time Limit (min)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={assessMinutes}
                      onChange={(e) => setAssessMinutes(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                {assessMode === 'certification' && (
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={assessAssignAll}
                      onChange={(e) => setAssessAssignAll(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                    Assign immediately to all active employees
                  </label>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="mb-2 text-xs font-bold text-slate-800">
                  Draft Questions ({draftQuestions.length})
                </div>
                {draftQuestions.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Use the question builder on the right to add Scenario Choice, Multi-Select, or Writing challenges.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {draftQuestions.map((q, idx) => (
                      <div
                        key={idx}
                        className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-900">
                            Q{idx + 1} • {compLabel(q.competency_key)} ({q.question_type})
                          </div>
                          <div className="text-slate-600">{q.prompt_text}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftQuestions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={busyAction === 'create_assess' || draftQuestions.length === 0}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Award className="h-4 w-4" />
                {busyAction === 'create_assess'
                  ? 'Saving Assessment...'
                  : assessMode === 'universal'
                  ? 'Publish Universal Test & Assign All'
                  : 'Publish Certification Exam'}
              </button>
            </form>

            {/* Right: Assessment Question Builder */}
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-900">Add Question to Test</h4>
                <select
                  value={qType}
                  onChange={(e) => setQType(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="mcq">Single Choice (MCQ)</option>
                  <option value="multi_select">Select Multiple</option>
                  <option value="typing">Writing / Practical Prompt</option>
                </select>
              </div>

              {assessMode === 'universal' && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Skill Tested by This Question
                  </label>
                  <select
                    value={qComp}
                    onChange={(e) => setQComp(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {competencies.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Scenario / Question Prompt
                </label>
                <textarea
                  rows={3}
                  value={qPrompt}
                  onChange={(e) => setQPrompt(e.target.value)}
                  placeholder="Describe a real workplace scenario or problem..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {qType === 'typing' ? (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Required Rubric Keywords (comma-separated)
                    </label>
                    <input
                      value={qKeywords}
                      onChange={(e) => setQKeywords(e.target.value)}
                      placeholder="e.g. redact, token, rotate, kms"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Forbidden / Unsafe Patterns (optional, comma-separated)
                    </label>
                    <input
                      value={qForbidden}
                      onChange={(e) => setQForbidden(e.target.value)}
                      placeholder="e.g. sk_live_, password123"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Example Strong Answer (optional)
                    </label>
                    <textarea
                      rows={2}
                      value={qSample}
                      onChange={(e) => setQSample(e.target.value)}
                      placeholder="Shown after grading in detailed rubric review..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-700">
                    Answer Options ({qType === 'mcq' ? 'mark the right option' : 'check all right options'})
                  </div>
                  {qOpts.map((val, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      {qType === 'mcq' ? (
                        <input
                          type="radio"
                          name="qCorrectRadio"
                          checked={qCorrect === idx}
                          onChange={() => setQCorrect(idx)}
                        />
                      ) : (
                        <input
                          type="checkbox"
                          checked={qCorrectMulti.includes(idx)}
                          onChange={() =>
                            setQCorrectMulti((prev) =>
                              prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
                            )
                          }
                        />
                      )}
                      <input
                        value={val}
                        onChange={(e) =>
                          setQOpts((prev) =>
                            prev.map((o, i) => (i === idx ? e.target.value : o))
                          )
                        }
                        placeholder={`Option ${idx + 1}${idx >= 2 ? ' (optional)' : ''}`}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Explanation Shown After Grading
                </label>
                <input
                  value={qExplanation}
                  onChange={(e) => setQExplanation(e.target.value)}
                  placeholder="Why this answer is strong workplace practice..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <button
                type="button"
                onClick={addDraftAssessQuestion}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" /> Add Question ({draftQuestions.length} added)
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: LIBRARY & ASSIGNMENTS */}
        {activeTab === 'library' && (
          <div className="space-y-6">
            {(canAssignAssess || canAssignTrain) && (
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Target Specific Employees (Optional)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Select employees below for targeted assignment, or use “Assign All” on any item.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedUserIds(employees.map((e) => e.id))}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Select All ({employees.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedUserIds([])}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {employees.map((emp) => {
                    const selected = selectedUserIds.includes(emp.id);
                    return (
                      <button
                        key={emp.id}
                        type="button"
                        onClick={() => toggleUser(emp.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                          selected
                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {emp.full_name} ({emp.employee_id})
                      </button>
                    );
                  })}
                  {employees.length === 0 && (
                    <span className="text-xs text-slate-500">
                      No active employees yet — new hires auto-receive universal tests on activation.
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Courses Library */}
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-bold text-slate-900">
                  Courses Library ({modules.length})
                </h3>
                <div className="mt-3 space-y-2.5">
                  {modules.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900">{m.title}</div>
                        <div className="text-[11px] text-slate-500">
                          {compLabel(m.competency_key)} • {m.estimated_minutes}m • {m.xp_reward} XP
                          {m.materials?.length ? ` • ${m.materials.length} file(s)` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {canAssignTrain && (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await assignAllOrgModule(m.id);
                                  setSuccess(res.message);
                                } catch (err) {
                                  setError(extractApiError(err));
                                }
                              }}
                              className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700"
                            >
                              Assign All
                            </button>
                            {selectedUserIds.length > 0 && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const res = await assignOrgModule(m.id, {
                                      user_ids: selectedUserIds,
                                    });
                                    setSuccess(res.message);
                                  } catch (err) {
                                    setError(extractApiError(err));
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                <Send className="h-3 w-3" /> Selected
                              </button>
                            )}
                          </>
                        )}
                        {canManageTrain && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await deleteOrgModule(m.id);
                                setSuccess(`Deleted course "${m.title}".`);
                                await loadAll();
                              } catch (err) {
                                setError(extractApiError(err));
                              }
                            }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {modules.length === 0 && (
                    <p className="text-xs text-slate-500">No courses created yet.</p>
                  )}
                </div>
              </div>

              {/* Assessments Library */}
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-bold text-slate-900">
                  Tests &amp; Certification Exams ({assessments.length})
                </h3>
                <div className="mt-3 space-y-2.5">
                  {assessments.map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-900">{a.title}</span>
                          {a.is_universal && (
                            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                              Universal Entry Test
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {a.question_count} Qs • {a.passing_score}% Pass Goal
                          {a.target_competency_key ? ` • ${compLabel(a.target_competency_key)}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {canAssignAssess && (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await assignAllOrgAssessment(a.id);
                                  setSuccess(res.message);
                                } catch (err) {
                                  setError(extractApiError(err));
                                }
                              }}
                              className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800"
                            >
                              Assign All
                            </button>
                            {selectedUserIds.length > 0 && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const res = await assignOrgAssessment(a.id, {
                                      user_ids: selectedUserIds,
                                    });
                                    setSuccess(res.message);
                                  } catch (err) {
                                    setError(extractApiError(err));
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                <Send className="h-3 w-3" /> Selected
                              </button>
                            )}
                          </>
                        )}
                        {canManageAssess && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await deleteOrgAssessment(a.id);
                                setSuccess(`Deleted assessment "${a.title}".`);
                                await loadAll();
                              } catch (err) {
                                setError(extractApiError(err));
                              }
                            }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {assessments.length === 0 && (
                    <p className="text-xs text-slate-500">No tests created yet.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Study Files Vault */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-bold text-slate-900">
                Uploaded Study Materials ({materials.length})
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {materials.map((mat) => (
                  <div
                    key={mat.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-slate-900">{mat.title}</div>
                      <div className="truncate text-[11px] text-slate-500">
                        {mat.file_name} • {formatBytes(mat.size_bytes)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDownloadMaterial(mat)}
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:text-blue-600"
                        title="Download"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                      {canManageTrain && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await deleteOrgMaterial(mat.id);
                              setSuccess(`Deleted "${mat.title}".`);
                              await loadAll();
                            } catch (err) {
                              setError(extractApiError(err));
                            }
                          }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {materials.length === 0 && (
                  <p className="text-xs text-slate-500">
                    Upload PDFs, reading notes, or slide decks inside the Course &amp; File Studio tab.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </OrganizationShell>
  );
}
