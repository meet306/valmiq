export default function VelmiqLogo({
  size = 34,
  showWordmark = true,
  subtitle = '',
  className = '',
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="9" fill="#0F172A" />
        <path
          d="M8.5 11.5L15.6 25.5L19.4 18.2L14.2 11.5H8.5Z"
          fill="#94A3B8"
        />
        <path
          d="M15.6 25.5L27.8 9.8H22.1L13.7 21.8L15.6 25.5Z"
          fill="#3B82F6"
        />
        <circle cx="27.2" cy="10.2" r="2.1" fill="#60A5FA" />
      </svg>

      {showWordmark && (
        <span className="min-w-0 leading-none">
          <span className="block font-display text-lg font-extrabold tracking-tight text-slate-900">
            Velmiq
          </span>
          {subtitle && (
            <span className="mt-0.5 block truncate text-[11px] font-medium text-slate-500">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
