import AuditLogsPanel from '../../components/AuditLogsPanel';
import OrganizationShell from './OrganizationShell';

export default function OrgAuditLogsPage() {
  return (
    <OrganizationShell
      title="Audit Logs"
      breadcrumbs={[{ label: 'Overview', to: '/org' }, { label: 'Audit Logs' }]}
    >
      <AuditLogsPanel />
    </OrganizationShell>
  );
}
