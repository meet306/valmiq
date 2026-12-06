import { useEffect, useState } from 'react';
import AuditLogsPanel from '../../components/AuditLogsPanel';
import { fetchOrganizations } from '../../services/platform';
import SuperadminShell from './SuperadminShell';

export default function SuperadminAuditLogsPage({ title = 'Audit Logs' }) {
  const [organizations, setOrganizations] = useState([]);

  useEffect(() => {
    fetchOrganizations({ page: 1, page_size: 100 })
      .then((res) => setOrganizations(res.items || []))
      .catch(() => {});
  }, []);

  return (
    <SuperadminShell
      title={title}
      breadcrumbs={[{ label: 'Overview', to: '/superadmin' }, { label: title }]}
    >
      <AuditLogsPanel showOrganizationFilter organizations={organizations} />
    </SuperadminShell>
  );
}
