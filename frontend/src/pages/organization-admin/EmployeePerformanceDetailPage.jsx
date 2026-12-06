import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import EmployeeAnalyticsView from '../../components/EmployeeAnalyticsView';
import { useAuth } from '../../context/AuthContext';
import { extractApiError } from '../../services/api';
import { fetchEmployeeAnalyticsForAdmin } from '../../services/platform';
import OrganizationShell from './OrganizationShell';

export default function EmployeePerformanceDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const basePath = user?.role === 'ORGANIZATION_ADMIN' ? '/org' : '/subadmin';

  const [data, setData] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEmployee = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const res = await fetchEmployeeAnalyticsForAdmin(id, params);
      setData(res);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [id, startDate, endDate]);

  useEffect(() => {
    loadEmployee();
  }, [loadEmployee]);

  return (
    <OrganizationShell
      title={data ? `${data.employee.full_name} — Performance` : 'Employee Performance'}
      breadcrumbs={[
        { label: 'Overview', to: basePath },
        { label: 'Analytics', to: `${basePath}/analytics` },
        { label: data?.employee?.full_name || 'Employee' },
      ]}
    >
      <div className="space-y-4">
        {data && (
          <div className="rounded-lg border border-slate-200 bg-white px-5 py-3.5 text-sm text-slate-600">
            <span className="font-semibold text-slate-900">{data.employee.full_name}</span> •{' '}
            {data.employee.email} • ID: <span className="font-mono">{data.employee.employee_id}</span> •{' '}
            Department: {data.employee.department_name || 'Unassigned'}
          </div>
        )}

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
        />
      </div>
    </OrganizationShell>
  );
}
