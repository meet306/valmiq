import { Award, CheckCircle2, Printer } from 'lucide-react';

export default function CertificateModal({ certificate, onClose }) {
  if (!certificate) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[2px]">
      <div className="animate-fade-up w-full max-w-2xl rounded-2xl border-4 border-amber-300 bg-white p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-600">
              <Award className="h-7 w-7" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-amber-700">
                Velmiq Verified Certificate
              </div>
              <h2 className="text-xl font-extrabold text-slate-900">
                Certificate of AI Competency
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
        </div>

        <div className="space-y-3 py-4 text-center">
          <div className="text-xs uppercase tracking-widest text-slate-500">
            Awarded To
          </div>
          <div className="text-3xl font-extrabold text-slate-900">
            {certificate.recipient}
          </div>
          <div className="text-sm font-medium text-slate-600">
            {certificate.organization}
          </div>
          <div className="pt-2 text-xs text-slate-500">
            For passing with 80% or higher in:
          </div>
          <div className="text-lg font-bold text-blue-700">{certificate.title}</div>
          <div className="pt-2 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            Verified Score: {certificate.score}%
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 text-xs text-slate-500">
          <div>
            Certificate ID:{' '}
            <span className="font-mono font-bold text-slate-800">
              {certificate.certificateId}
            </span>
          </div>
          <div>
            Issued:{' '}
            {certificate.issuedAt
              ? new Date(certificate.issuedAt).toLocaleDateString()
              : new Date().toLocaleDateString()}
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}
