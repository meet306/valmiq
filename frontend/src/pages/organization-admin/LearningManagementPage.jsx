import { useCallback, useEffect, useState } from 'react';
import { Plus, Send, Sparkles } from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import {
  assignOrgAssessment,
  assignOrgModule,
  createOrgAssessment,
  createOrgModule,
  fetchCompetencies,
  fetchOrgAssessments,
  fetchOrgModules,
  fetchUsers,
  seedOrgCurriculum,
} from '../../services/platform';
import OrganizationShell from './OrganizationShell';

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

  const [competencies, setCompetencies] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [modules, setModules] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedUserIds, setSelectedUserIds] = useState([]);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Create Assessment Form
  const [assessTitle, setAssessTitle] = useState('');
  const [assessDesc, setAssessDesc] = useState('');
  const [qPrompt, setQPrompt] = useState('');
  const [qComp, setQComp] = useState('prompt_engineering');
  const [qOpt0, setQOpt0] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qOpt3, setQOpt3] = useState('');
  const [qExplanation, setQExplanation] = useState('');
  const [qCorrect, setQCorrect] = useState(0);
  const [draftQuestions, setDraftQuestions] = useState([]);

  // Create Module Form
  const [modTitle, setModTitle] = useState('');
  const [modDesc, setModDesc] = useState('');
  const [modComp, setModComp] = useState('prompt_engineering');
  const [modMinutes, setModMinutes] = useState(20);
  const [modXp, setModXp] = useState(50);

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [comps, empRes, assessList, modList] = await Promise.all([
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
      ]);
      setCompetencies(comps || []);
      setEmployees(empRes.items || []);
      setAssessments(assessList || []);
      setModules(modList || []);
    } catch (err) {
      setError(extractApiError(err));
    }
  }, [canManageAssess, canManageTrain, hasPermission, user?.role]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const addDraftQuestion = () => {
    const options = [qOpt0.trim(), qOpt1.trim(), qOpt2.trim(), qOpt3.trim()].filter(
      Boolean
    );
    if (!qPrompt.trim() || options.length < 2) {
      setError('Enter question prompt and at least two answer options.');
      return;
    }
    const safeCorrectIdx =
      Number(qCorrect) >= 0 && Number(qCorrect) < options.length ? Number(qCorrect) : 0;
    setError('');
    setDraftQuestions((prev) => [
      ...prev,
      {
        competency_key: qComp,
        prompt_text: qPrompt.trim(),
        options,
        correct_option_index: safeCorrectIdx,
        explanation: qExplanation.trim() || null,
        max_score: 10.0,
      },
    ]);
    setQPrompt('');
    setQOpt0('');
    setQOpt1('');
    setQOpt2('');
    setQOpt3('');
    setQExplanation('');
    setQCorrect(0);
  };

  const handleCreateAssessment = async (e) => {
    e.preventDefault();
    if (draftQuestions.length === 0) {
      setError('Add at least one question to the assessment.');
      return;
    }
    setError('');
    setSuccess('');
    try {
      await createOrgAssessment({
        title: assessTitle,
        description: assessDesc || null,
        passing_score: 70.0,
        questions: draftQuestions,
      });
      setAssessTitle('');
      setAssessDesc('');
      setDraftQuestions([]);
      setSuccess('Assessment created.');
      await loadAll();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleCreateModule = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await createOrgModule({
        title: modTitle,
        description: modDesc || null,
        competency_key: modComp,
        estimated_minutes: Number(modMinutes),
        xp_reward: Number(modXp),
      });
      setModTitle('');
      setModDesc('');
      setSuccess('Training module created.');
      await loadAll();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const toggleUser = (uid) => {
    setSelectedUserIds((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleAssignAssessment = async (assessmentId) => {
    if (selectedUserIds.length === 0) {
      setError('Select at least one active employee first.');
      return;
    }
    setError('');
    setSuccess('');
    try {
      const res = await assignOrgAssessment(assessmentId, {
        user_ids: selectedUserIds,
      });
      setSuccess(res.message);
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleAssignModule = async (moduleId) => {
    if (selectedUserIds.length === 0) {
      setError('Select at least one active employee first.');
      return;
    }
    setError('');
    setSuccess('');
    try {
      const res = await assignOrgModule(moduleId, {
        user_ids: selectedUserIds,
      });
      setSuccess(res.message);
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  return (
    <OrganizationShell
      title="Assessments & Training"
      breadcrumbs={[
        { label: 'Overview', to: basePath },
        { label: 'Assessments & Training' },
      ]}
    >
      <div className="space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />
        <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

        {canManageAssess && canManageTrain && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 border-l-4 border-l-indigo-600 bg-white p-5 shadow-sm">
            <div>
              <div className="text-sm font-bold text-slate-900">
                Velmiq Starter AI Curriculum Catalog
              </div>
              <p className="mt-0.5 text-xs text-slate-600">
                Sync all 8 competency video/visual courses (with interactive mastery quizzes) and 8 in-depth real-world scenario assessments (100 questions) and assign them to active employees.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                setError('');
                setSuccess('');
                try {
                  const res = await seedOrgCurriculum();
                  setSuccess(res.message);
                  await loadAll();
                } catch (err) {
                  setError(extractApiError(err));
                }
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Sparkles className="h-4 w-4" />
              Sync All 8 Courses &amp; 8 Assessments
            </button>
          </div>
        )}

        {/* Employee Assignment Target Selector */}
        {(canAssignAssess || canAssignTrain) && (
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">
              Select Employees for Assignment ({selectedUserIds.length} selected)
            </h2>
            {employees.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                No active employees available to assign.
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {employees.map((emp) => {
                  const checked = selectedUserIds.includes(emp.id);
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      onClick={() => toggleUser(emp.id)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                        checked
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {emp.full_name} ({emp.employee_id})
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Assessments List + Create */}
          <div className="space-y-4">
            {canManageAssess && (
              <form
                onSubmit={handleCreateAssessment}
                className="rounded-lg border border-slate-200 bg-white p-5 space-y-3"
              >
                <h2 className="text-base font-semibold text-slate-900">
                  Create Assessment
                </h2>
                <input
                  type="text"
                  required
                  value={assessTitle}
                  onChange={(e) => setAssessTitle(e.target.value)}
                  placeholder="Assessment title"
                  className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={assessDesc}
                  onChange={(e) => setAssessDesc(e.target.value)}
                  placeholder="Description (optional)"
                  className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <div className="text-xs font-semibold text-slate-700">
                    Add Competency Question ({draftQuestions.length} added)
                  </div>
                  <select
                    value={qComp}
                    onChange={(e) => setQComp(e.target.value)}
                    className="block w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {competencies.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={qPrompt}
                    onChange={(e) => setQPrompt(e.target.value)}
                    placeholder="Question prompt"
                    className="block w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={qOpt0}
                      onChange={(e) => setQOpt0(e.target.value)}
                      placeholder="Option 1 (required)"
                      className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={qOpt1}
                      onChange={(e) => setQOpt1(e.target.value)}
                      placeholder="Option 2 (required)"
                      className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={qOpt2}
                      onChange={(e) => setQOpt2(e.target.value)}
                      placeholder="Option 3 (recommended)"
                      className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={qOpt3}
                      onChange={(e) => setQOpt3(e.target.value)}
                      placeholder="Option 4 (recommended)"
                      className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={qExplanation}
                    onChange={(e) => setQExplanation(e.target.value)}
                    placeholder="Answer rationale / explanation shown after submission (optional)"
                    className="block w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <div className="flex items-center justify-between">
                    <select
                      value={qCorrect}
                      onChange={(e) => setQCorrect(e.target.value)}
                      className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                    >
                      <option value={0}>Correct: Option 1</option>
                      <option value={1}>Correct: Option 2</option>
                      <option value={2}>Correct: Option 3</option>
                      <option value={3}>Correct: Option 4</option>
                    </select>
                    <button
                      type="button"
                      onClick={addDraftQuestion}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Plus className="h-3 w-3" /> Add Question
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Save Assessment
                </button>
              </form>
            )}

            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900">
                Organization Assessments
              </h3>
              <div className="mt-3 space-y-2.5">
                {assessments.length === 0 ? (
                  <p className="text-xs text-slate-500">No assessments created yet.</p>
                ) : (
                  assessments.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded-md border border-slate-200 p-3 text-sm"
                    >
                      <div>
                        <div className="font-medium text-slate-900">{a.title}</div>
                        <div className="text-xs text-slate-500">
                          {a.question_count} questions
                        </div>
                      </div>
                      {canAssignAssess && (
                        <button
                          type="button"
                          onClick={() => handleAssignAssessment(a.id)}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Send className="h-3 w-3" /> Assign
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Training Modules List + Create */}
          <div className="space-y-4">
            {canManageTrain && (
              <form
                onSubmit={handleCreateModule}
                className="rounded-lg border border-slate-200 bg-white p-5 space-y-3"
              >
                <h2 className="text-base font-semibold text-slate-900">
                  Create Training Module
                </h2>
                <input
                  type="text"
                  required
                  value={modTitle}
                  onChange={(e) => setModTitle(e.target.value)}
                  placeholder="Module title"
                  className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={modDesc}
                  onChange={(e) => setModDesc(e.target.value)}
                  placeholder="Description (optional)"
                  className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
                <select
                  value={modComp}
                  onChange={(e) => setModComp(e.target.value)}
                  className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {competencies.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600">Minutes</label>
                    <input
                      type="number"
                      min={1}
                      value={modMinutes}
                      onChange={(e) => setModMinutes(e.target.value)}
                      className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600">XP Reward</label>
                    <input
                      type="number"
                      min={0}
                      value={modXp}
                      onChange={(e) => setModXp(e.target.value)}
                      className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Save Module
                </button>
              </form>
            )}

            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900">
                Organization Training Modules
              </h3>
              <div className="mt-3 space-y-2.5">
                {modules.length === 0 ? (
                  <p className="text-xs text-slate-500">No training modules created yet.</p>
                ) : (
                  modules.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-md border border-slate-200 p-3 text-sm"
                    >
                      <div>
                        <div className="font-medium text-slate-900">{m.title}</div>
                        <div className="text-xs text-slate-500">
                          {m.estimated_minutes} min • +{m.xp_reward} XP
                        </div>
                      </div>
                      {canAssignTrain && (
                        <button
                          type="button"
                          onClick={() => handleAssignModule(m.id)}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Send className="h-3 w-3" /> Assign
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </OrganizationShell>
  );
}
