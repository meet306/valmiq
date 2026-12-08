import { CheckCircle2, ExternalLink, FileText, PlayCircle } from 'lucide-react';

export default function VideoLessonPlayer({
  lesson,
  videoUrl,
  isCompleted,
  onCompleteLesson,
}) {
  const resolvedVideoUrl = lesson?.video_url || videoUrl || '';
  const watchUrl = lesson?.watch_url || resolvedVideoUrl;
  const creator = lesson?.creator || 'Velmiq Partner';
  const isYoutube = /youtube\.com|youtube-nocookie\.com|youtu\.be/.test(resolvedVideoUrl);

  return (
    <div className="space-y-4">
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
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
          <PlayCircle className="mx-auto mb-2 h-8 w-8 text-blue-600" />
          Video briefing unavailable; review the study notes below to continue.
        </div>
      )}

      {/* Video Metadata + Watch Completion Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
            <PlayCircle className="h-4 w-4 text-blue-600" />
            Source: {creator}
          </span>
          {watchUrl && (
            <a
              href={watchUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
            >
              Open on YouTube <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        <button
          type="button"
          onClick={() => onCompleteLesson?.()}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
            isCompleted
              ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          {isCompleted ? 'Video Completed' : 'Mark Video Watched & Unlock Next (+15 XP)'}
        </button>
      </div>

      {/* Lesson Summary Notes */}
      {lesson?.summary && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
            <FileText className="h-3.5 w-3.5 text-blue-600" />
            What You Will Learn
          </div>
          <p className="text-sm leading-relaxed text-slate-700">{lesson.summary}</p>
        </div>
      )}
    </div>
  );
}
