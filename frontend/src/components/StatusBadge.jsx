const STATUS_STYLES = {
  ACTIVE: 'bg-green-50 text-green-700 border-green-200',
  SENT: 'bg-green-50 text-green-700 border-green-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  INACTIVE: 'bg-slate-100 text-slate-600 border-slate-200',
  DEACTIVATED: 'bg-slate-100 text-slate-600 border-slate-200',
  SUSPENDED: 'bg-red-50 text-red-700 border-red-200',
  FAILED: 'bg-red-50 text-red-700 border-red-200',
};

const STATUS_LABELS = {
  ACTIVE: 'Active',
  PENDING: 'Pending Invitation',
  DEACTIVATED: 'Deactivated',
  INACTIVE: 'Inactive',
  SUSPENDED: 'Suspended',
  SENT: 'Email Sent',
  FAILED: 'Email Failed',
};

export default function StatusBadge({ status, label }) {
  const key = (status || '').toUpperCase();
  const style = STATUS_STYLES[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  const text = label || STATUS_LABELS[key] || status;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}
    >
      {text}
    </span>
  );
}
