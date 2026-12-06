import { ShieldCheck } from 'lucide-react';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex items-center justify-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900">
            Velmiq
          </span>
        </div>
        <h1 className="mt-5 text-center text-2xl font-semibold text-slate-900">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 text-center text-sm text-slate-600">{subtitle}</p>
        )}
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="rounded-lg border border-slate-200 bg-white px-6 py-7 shadow-sm sm:px-8">
          {children}
        </div>
      </div>
    </div>
  );
}
