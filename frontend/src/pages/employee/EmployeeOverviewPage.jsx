import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Trophy } from 'lucide-react';
import EmployeeAnalyticsView from '../../components/EmployeeAnalyticsView';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import { fetchMyAnalytics, updateRecommendationStatus } from '../../services/platform';
import EmployeeShell from './EmployeeShell';

export default function EmployeeOverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const result = await fetchMyAnalytics(params);
      setData(result);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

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

  return (
    <EmployeeShell title="Personal Learning Dashboard">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-900 p-6 text-white shadow-md">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-blue-300">
              {user?.organization?.name} ({user?.organization?.organization_code})
            </div>
            <h2 className="mt-1 text-xl font-bold">
              Welcome back, {user?.full_name}
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Track your 8 AI competencies, watch video briefings, take scenario assessments, and earn badges in the Skill Arena.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/employee/learning"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <BookOpen className="h-4 w-4" />
              Open Learning Hub
            </Link>
            <Link
              to="/employee/arena"
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              <Trophy className="h-4 w-4 text-amber-300" />
              Skill Arena &amp; Badges
            </Link>
          </div>
        </div>

        <EmployeeAnalyticsView
          data={data}
          loading={loading}
          error={error}
          startDate={startDate}
          endDate={endDate}
          onDateChange={(s, e) => {
            setStartDate(s);
            setEndDate(e);
          }}
          onRecommendationAction={handleRecommendationAction}
        />
      </div>
    </EmployeeShell>
  );
}
