import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const VARIANTS = {
  error: {
    container: 'bg-red-50 border-red-200 text-red-800',
    Icon: AlertCircle,
  },
  success: {
    container: 'bg-green-50 border-green-200 text-green-800',
    Icon: CheckCircle2,
  },
  info: {
    container: 'bg-blue-50 border-blue-200 text-blue-800',
    Icon: Info,
  },
};

export default function AlertBanner({ type = 'info', message, onClose }) {
  if (!message) return null;
  const { container, Icon } = VARIANTS[type] || VARIANTS.info;

  return (
    <div
      role="alert"
      className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${container}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="h-4 w-4 mt-0.5 shrink-0" />
        <span>{message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-current opacity-70 hover:opacity-100"
          aria-label="Dismiss message"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
