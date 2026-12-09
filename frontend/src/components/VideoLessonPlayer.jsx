import { CheckCircle2, ExternalLink, PlayCircle } from 'lucide-react';

export default function VideoLessonPlayer({
  lesson,
  videoUrl,
  highlights = [],
  isCompleted,
  saving = false,
  onCompleteLesson,
}) {
  const resolvedVideoUrl = lesson?.video_url || videoUrl || '';
  const watchUrl = lesson?.watch_url || resolvedVideoUrl;
  const creator = lesson?.creator || 'Velmiq Partner';
  const isYoutube = /youtube\.com|youtube-nocookie\.com|youtu\.be/.test(resolvedVideoUrl);

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Compact Balanced Video Player (8 cols on wide screens) */}
      <div className="space-y-3 xl:col-span-8">
        {resolvedVideoUrl ? (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950 shadow-sm">
            {isYoutube ? (
              <iframe
                src={resolvedVideoUrl}
                title={lesson?.title || 'Course Video Lesson'}
                className="aspect-video w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : (
              <video
                src={resolvedVideoUrl}
                controls
                onEnded={() => onCompleteLesson?.()}
                className="aspect-video w-full"
              />
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-600">
            <PlayCircle className="mx-auto mb-2 h-8 w-8 text-blue-600" />
            Video briefing unavailable; review the reading guide in the next step.
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
            <PlayCircle className="h-4 w-4 text-blue-600" />
            Creator: {creator}
          </span>
          {watchUrl && (
            <a
              href={watchUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
            >
              Watch on YouTube <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>

      {/* Right Side Study Companion Panel (Visible above the fold beside video) */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/80 p-5 xl:col-span-4">
        <div className="space-y-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
              In This Video
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              {lesson?.summary}
            </p>
          </div>

          {highlights.length > 0 && (
            <div className="space-y-2 border-t border-slate-200 pt-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Key Topics Covered
              </div>
              <ul className="space-y-2 text-xs text-slate-700">
                {highlights.map((pt, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-blue-700">
                      {idx + 1}
                    </span>
                    <span className="leading-snug">{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => onCompleteLesson?.()}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-semibold transition ${
            isCompleted
              ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              : 'bg-blue-600 text-white shadow-sm hover:bg-blue-700'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {isCompleted ? 'Video Done · Next Step →' : 'Mark Watched & Next Step (+15 XP)'}
        </button>
      </div>
    </div>
  );
}
