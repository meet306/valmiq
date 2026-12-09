import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Crown, Flame, Gamepad2, Trophy } from 'lucide-react';
import AlertBanner from '../../components/AlertBanner';
import { extractApiError } from '../../services/api';
import { fetchLeaderboard } from '../../services/platform';
import EmployeeShell from './EmployeeShell';

export default function EmployeeLeaderboardPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchLeaderboard();
      setRows(data || []);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const topThree = rows.slice(0, 3);
  const me = rows.find((r) => r.is_current_user);

  return (
    <EmployeeShell
      title="Team Leaderboard"
      breadcrumbs={[
        { label: 'Overview', to: '/employee' },
        { label: 'Team Leaderboard' },
      ]}
    >
      <div className="space-y-6">
        <AlertBanner type="error" message={error} onClose={() => setError('')} />

        {/* Rank Summary Banner */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 border-l-4 border-l-blue-600 bg-white p-6 shadow-sm">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Employees-Only Standings
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              {me ? `You are ranked #${me.rank} with ${me.xp_total} XP` : 'Your Team XP Leaderboard'}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Earn XP from video lessons, course tests, exams, and 2-minute Skill Arena practice drills.
            </p>
          </div>
          <Link
            to="/employee/arena"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Gamepad2 className="h-4 w-4" />
            Earn XP in Skill Arena →
          </Link>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading team standings...
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {topThree.length > 0 && (
              <div className="grid grid-cols-1 gap-4 border-b border-slate-200 bg-slate-50/70 p-6 sm:grid-cols-3">
                {topThree.map((row) => (
                  <div
                    key={row.user_id}
                    className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-xs ${
                      row.is_current_user ? 'ring-2 ring-blue-600' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800">
                        <Crown
                          className={`h-3.5 w-3.5 ${
                            row.rank === 1
                              ? 'text-amber-500'
                              : row.rank === 2
                              ? 'text-slate-500'
                              : 'text-orange-500'
                          }`}
                        />
                        #{row.rank}
                      </span>
                      <span className="text-sm font-extrabold text-blue-700">
                        {row.xp_total} XP
                      </span>
                    </div>
                    <div className="mt-3 truncate text-base font-bold text-slate-900">
                      {row.full_name} {row.is_current_user && '(You)'}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {row.designation || 'Employee'} · Lv.{row.level}
                    </div>
                    <div className="mt-3 flex items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
                      <span>{row.modules_completed} courses</span>
                      <span>{row.badges_count} badges</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                        <Flame className="h-3.5 w-3.5" />
                        {row.current_streak_days}d
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Rank</th>
                    <th className="px-6 py-3.5">Employee</th>
                    <th className="px-6 py-3.5">Level</th>
                    <th className="px-6 py-3.5">XP</th>
                    <th className="px-6 py-3.5">Courses</th>
                    <th className="px-6 py-3.5">Badges</th>
                    <th className="px-6 py-3.5">Streak</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-10 text-center text-slate-500">
                        <Trophy className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                        No employee activity yet. Play a challenge or finish a course!
                      </td>
                    </tr>
                  ) : (
                    rows.map((row) => (
                      <tr
                        key={row.user_id}
                        className={row.is_current_user ? 'bg-blue-50/70 font-medium' : ''}
                      >
                        <td className="px-6 py-3.5 font-bold text-slate-900">#{row.rank}</td>
                        <td className="px-6 py-3.5">
                          <div className="font-semibold text-slate-900">
                            {row.full_name} {row.is_current_user && '(You)'}
                          </div>
                          <div className="text-xs text-slate-500">{row.designation}</div>
                        </td>
                        <td className="px-6 py-3.5 text-xs">
                          <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 font-semibold text-blue-700">
                            Lv.{row.level} {row.level_title}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 font-bold text-blue-700">{row.xp_total} XP</td>
                        <td className="px-6 py-3.5 text-slate-700">{row.modules_completed}</td>
                        <td className="px-6 py-3.5 text-slate-700">{row.badges_count}</td>
                        <td className="px-6 py-3.5 font-semibold text-amber-600">
                          {row.current_streak_days}d
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </EmployeeShell>
  );
}
