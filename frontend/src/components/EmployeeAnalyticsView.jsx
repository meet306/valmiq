import { useState } from 'react';
import { Award, BookOpen, CheckCircle2, Flame, Gamepad2, TrendingUp } from 'lucide-react';
import AlertBanner from './AlertBanner';
import StatusBadge from './StatusBadge';

export default function EmployeeAnalyticsView({
  data,
  loading,
  error,
  startDate,
  endDate,
  onDateChange,
  onRecommendationAction,
}) {
  const [showMethodology, setShowMethodology] = useState(false);

  if (loading) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading learning analytics...
      </div>
    );
  }

  if (error) {
    return <AlertBanner type="error" message={error} />;
  }

  if (!data) return null;

  const statusLabel = {
    ASSESSED: 'Assessed',
    INSUFFICIENT_DATA: 'Insufficient Data',
    UNASSESSED: 'Unassessed',
  }[data.assessment_status] || data.assessment_status;

  const statusTone =
    data.assessment_status === 'ASSESSED'
      ? 'ACTIVE'
      : data.assessment_status === 'INSUFFICIENT_DATA'
      ? 'PENDING'
      : 'INACTIVE';

  return (
    <div className="space-y-6">
      {/* Date Range Filter + Methodology Toggle */}
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => onDateChange(e.target.value, endDate)}
              className="mt-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => onDateChange(startDate, e.target.value)}
              className="mt-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => onDateChange('', '')}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear Dates
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowMethodology((prev) => !prev)}
          className="text-xs font-medium text-blue-600 hover:text-blue-700"
        >
          {showMethodology ? 'Hide Score Methodology' : 'How Scores Are Calculated'}
        </button>
      </div>

      {showMethodology && data.metric_definitions && (
        <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-4 text-xs text-slate-700 space-y-1.5">
          <div className="font-semibold text-slate-900">Metric Calculation Methodology</div>
          {Object.entries(data.metric_definitions).map(([k, desc]) => (
            <div key={k}>
              <span className="font-medium capitalize text-slate-900">
                {k.replace(/_/g, ' ')}:
              </span>{' '}
              {desc}
            </div>
          ))}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Velmiq Score
            </span>
            <StatusBadge status={statusTone} label={statusLabel} />
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-900">
            {data.velmiq_score !== null ? `${data.velmiq_score}%` : 'Unassessed'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {data.assessed_competencies_count} of 8 competencies assessed
            {data.score_improvement_delta !== null && (
              <span
                className={`ml-2 font-medium ${
                  data.score_improvement_delta >= 0 ? 'text-green-600' : 'text-red-600'
                }`}
              >
                ({data.score_improvement_delta >= 0 ? '+' : ''}
                {data.score_improvement_delta}%)
              </span>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Assessments &amp; Modules
            </span>
            <BookOpen className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-900">
            {data.submitted_assessments_count} / {data.module_progress.completed_count}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Submitted assessments / Completed modules
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Practice Game Accuracy
            </span>
            <Gamepad2 className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-900">
            {data.game_summary.average_accuracy !== null
              ? `${data.game_summary.average_accuracy}%`
              : 'No attempts'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {data.game_summary.total_attempts} practice game attempt(s)
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Engagement (XP &amp; Streak)
            </span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-slate-900">
              {data.gamification.xp_total} XP
            </span>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
              Lv.{data.gamification.level} {data.gamification.level_title || ''}
            </span>
          </div>
          {data.gamification.level_progress_percent !== undefined && (
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600"
                style={{ width: `${data.gamification.level_progress_percent}%` }}
              />
            </div>
          )}
          <div className="mt-1.5 text-xs text-slate-500">
            {data.gamification.current_streak_days}-day streak (best:{' '}
            {data.gamification.longest_streak_days})
          </div>
        </div>
      </div>

      {/* Eight AI Competencies + Strengths / Weaknesses */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-2">
          <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
            Eight AI Competency Scores
          </h2>
          <div className="mt-4 space-y-3.5">
            {data.competencies.map((comp) => (
              <div key={comp.key}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800">{comp.label}</span>
                  <span className="text-xs font-medium text-slate-600">
                    {comp.assessed
                      ? `${comp.score}% (${comp.questions_answered} Qs)`
                      : 'Not yet assessed'}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      !comp.assessed
                        ? 'bg-slate-200'
                        : comp.score >= 75
                        ? 'bg-green-600'
                        : comp.score >= 70
                        ? 'bg-blue-600'
                        : 'bg-amber-500'
                    }`}
                    style={{ width: `${comp.assessed ? comp.score : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">Strengths</h3>
            {data.strengths.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                {data.assessment_status === 'UNASSESSED'
                  ? 'Complete an assessment to identify strengths.'
                  : 'No competencies at 75% or above yet.'}
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {data.strengths.map((s) => (
                  <li key={s.key} className="flex items-center justify-between">
                    <span className="text-slate-700">{s.label}</span>
                    <span className="font-medium text-green-700">{s.score}%</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">
              Areas for Improvement
            </h3>
            {data.weaknesses.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                {data.assessment_status === 'UNASSESSED'
                  ? 'Complete an assessment to uncover skill gaps.'
                  : 'All assessed competencies meet the 70% benchmark.'}
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {data.weaknesses.map((w) => (
                  <li key={w.key} className="flex items-center justify-between">
                    <span className="text-slate-700">{w.label}</span>
                    <span className="font-medium text-amber-700">{w.score}%</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-semibold text-slate-900">Badges</h3>
              </div>
              <span className="text-xs font-medium text-slate-500">
                {data.gamification.badges.length} unlocked
              </span>
            </div>
            {(data.gamification.badge_catalog || data.gamification.badges).length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">No badges unlocked yet.</p>
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-2 max-h-60 overflow-y-auto pr-1">
                {(data.gamification.badge_catalog || data.gamification.badges).map((b) => {
                  const isUnlocked = b.unlocked !== undefined ? b.unlocked : true;
                  return (
                    <div
                      key={b.badge_key}
                      className={`rounded-md border px-3 py-2 text-xs ${
                        isUnlocked
                          ? 'border-amber-200 bg-amber-50/70'
                          : 'border-slate-200 bg-slate-50 opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800">
                          {b.badge_name}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            isUnlocked
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {isUnlocked ? 'UNLOCKED' : 'LOCKED'}
                        </span>
                      </div>
                      <div className="mt-0.5 text-slate-600">
                        {isUnlocked ? b.description : b.criteria || b.description}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recommendations & Historical Performance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <h2 className="border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
            Learning Recommendations
          </h2>
          {data.recommendations.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No active recommendations at this time.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {data.recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-md border border-slate-200 p-3.5 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-900">
                      {rec.competency_label}
                    </span>
                    <StatusBadge
                      status={rec.status === 'COMPLETED' ? 'ACTIVE' : 'PENDING'}
                      label={`${rec.priority} • ${rec.status}`}
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{rec.reason}</p>
                  {rec.recommended_module_title && (
                    <p className="mt-1 text-xs font-medium text-blue-700">
                      Suggested module: {rec.recommended_module_title}
                    </p>
                  )}
                  {onRecommendationAction && rec.status === 'OPEN' && (
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onRecommendationAction(rec.id, 'IN_PROGRESS')}
                        className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Start Action
                      </button>
                      <button
                        type="button"
                        onClick={() => onRecommendationAction(rec.id, 'DISMISSED')}
                        className="rounded border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-50"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <TrendingUp className="h-4 w-4 text-slate-500" />
            <h2 className="text-base font-semibold text-slate-900">
              Historical Performance Trend
            </h2>
          </div>
          {data.historical_trend.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No assessment snapshots recorded yet.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {data.historical_trend.map((pt, idx) => (
                <div key={`${pt.recorded_at}-${idx}`} className="text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>
                      {new Date(pt.recorded_at).toLocaleString()} (Assessment #{pt.assessment_count})
                    </span>
                    <span className="font-semibold text-slate-900">
                      {pt.velmiq_score}%
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600"
                      style={{ width: `${pt.velmiq_score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Assessment History + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-base font-semibold text-slate-900">
              Assessment History
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Assessment</th>
                  <th className="px-4 py-2.5">Attempt</th>
                  <th className="px-4 py-2.5">Score</th>
                  <th className="px-4 py-2.5">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.assessment_history.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                      No submitted assessments yet.
                    </td>
                  </tr>
                ) : (
                  data.assessment_history.map((item) => (
                    <tr key={item.attempt_id}>
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {item.assessment_title}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        #{item.attempt_number}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">
                        {item.total_score}%
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-500">
                        {new Date(item.submitted_at).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-base font-semibold text-slate-900">
              Recent Activity Timeline
            </h2>
          </div>
          <div className="max-h-80 divide-y divide-slate-200 overflow-y-auto">
            {data.recent_activities.length === 0 ? (
              <div className="px-5 py-6 text-center text-sm text-slate-500">
                No learning activities recorded yet.
              </div>
            ) : (
              data.recent_activities.map((act) => (
                <div key={act.id} className="px-5 py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700">
                      {act.activity_type}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(act.occurred_at).toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-slate-700">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{act.title}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
