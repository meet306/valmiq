import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function VideoLessonPlayer({
  lesson,
  videoUrl,
  isCompleted,
  onCompleteLesson,
}) {
  const scenes = useMemo(() => lesson?.video_scenes || [], [lesson]);
  const totalDuration = useMemo(
    () => scenes.reduce((acc, sc) => acc + (sc.duration_sec || 8), 0) || 32,
    [scenes]
  );

  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [voiceOn, setVoiceOn] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);

  // Reset playback cleanly whenever switching lessons.
  useEffect(() => {
    setPlaying(false);
    setElapsed(0);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [lesson?.id]);

  // Compute active storyboard scene from elapsed time.
  const { activeIndex, activeScene, sceneOffsets } = useMemo(() => {
    let cursor = 0;
    const offsets = scenes.map((sc) => {
      const start = cursor;
      cursor += sc.duration_sec || 8;
      return { start, end: cursor };
    });
    const idx = Math.max(
      0,
      offsets.findIndex((o) => elapsed >= o.start && elapsed < o.end)
    );
    const resolvedIdx = elapsed >= totalDuration && scenes.length > 0 ? scenes.length - 1 : idx;
    return {
      activeIndex: resolvedIdx,
      activeScene: scenes[resolvedIdx] || null,
      sceneOffsets: offsets,
    };
  }, [elapsed, scenes, totalDuration]);

  // Playback tick loop
  useEffect(() => {
    if (!playing || scenes.length === 0) return undefined;
    const timer = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 0.25 * speed;
        if (next >= totalDuration) {
          setPlaying(false);
          return totalDuration;
        }
        return next;
      });
    }, 250);
    return () => clearInterval(timer);
  }, [playing, scenes.length, speed, totalDuration]);

  // Optional Web Speech API narration per scene transition
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
    window.speechSynthesis.cancel();
    if (playing && voiceOn && activeScene) {
      const text = `${activeScene.heading}. ${activeScene.caption}. ${(activeScene.bullets || []).join('. ')}`;
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = Math.min(speed, 1.8);
      window.speechSynthesis.speak(utter);
    }
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [activeIndex, activeScene, playing, speed, voiceOn]);

  // Real external/uploaded video URL path (MP4/WebM or YouTube)
  if (videoUrl) {
    const isYoutube = /youtube\.com|youtu\.be/.test(videoUrl);
    return (
      <div className="space-y-4">
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-lg">
          {isYoutube ? (
            <iframe
              src={videoUrl}
              title={lesson?.title}
              className="aspect-video w-full"
              allowFullScreen
            />
          ) : (
            <video
              src={videoUrl}
              controls
              onEnded={() => onCompleteLesson?.()}
              className="aspect-video w-full"
            />
          )}
        </div>
        {!isCompleted && (
          <button
            type="button"
            onClick={onCompleteLesson}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <CheckCircle2 className="h-4 w-4" />
            Mark Video Watched &amp; Continue
          </button>
        )}
      </div>
    );
  }

  const progressPct = Math.min(100, Math.round((elapsed / totalDuration) * 100));

  return (
    <div className="space-y-4">
      {/* Studio Video Viewport */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-white shadow-xl">
        {/* Stage Canvas */}
        <div className="relative min-h-[320px] overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 p-6 sm:p-8">
          {lesson?.image_url && (
            <img
              src={lesson.image_url}
              alt=""
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15"
            />
          )}
          <div className="relative z-10 flex h-full flex-col justify-between gap-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/20 px-3 py-1 text-xs font-semibold text-blue-200">
                <Sparkles className="h-3.5 w-3.5" />
                {activeScene?.badge || 'Interactive Briefing'}
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs text-slate-200">
                Scene {activeIndex + 1} / {Math.max(scenes.length, 1)}
              </span>
            </div>

            {activeScene ? (
              <div className="space-y-4">
                <h3 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                  {activeScene.heading}
                </h3>
                <p className="max-w-2xl text-sm leading-relaxed text-blue-100 sm:text-base">
                  {activeScene.caption}
                </p>
                <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-3">
                  {(activeScene.bullets || []).map((b, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs font-medium text-slate-100 backdrop-blur-sm"
                    >
                      <span className="mr-1.5 font-bold text-blue-300">0{idx + 1}.</span>
                      {b}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-200">{lesson?.summary}</p>
            )}

            {/* Subtitles / Caption Bar */}
            <div className="rounded-lg border border-white/10 bg-black/50 px-4 py-2 text-xs text-slate-200">
              <span className="mr-2 font-semibold uppercase tracking-wider text-blue-300">
                CC
              </span>
              {activeScene?.caption || lesson?.summary}
            </div>
          </div>
        </div>

        {/* Interactive Timeline & Controls */}
        <div className="border-t border-slate-800 bg-slate-900 px-4 py-3 space-y-3">
          {/* Chapter markers + Scrubber */}
          <div className="space-y-1.5">
            <input
              type="range"
              min={0}
              max={totalDuration}
              step={0.25}
              value={elapsed}
              onChange={(e) => setElapsed(Number(e.target.value))}
              className="h-1.5 w-full cursor-pointer accent-blue-500"
            />
            <div className="flex flex-wrap gap-1.5">
              {scenes.map((sc, idx) => {
                const startAt = sceneOffsets[idx]?.start || 0;
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={sc.heading}
                    type="button"
                    onClick={() => {
                      setElapsed(startAt);
                      setPlaying(true);
                    }}
                    className={`rounded px-2 py-0.5 text-[11px] font-medium transition ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {sc.heading.split('•')[0].trim()}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (elapsed >= totalDuration) setElapsed(0);
                  setPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
              >
                {playing ? (
                  <>
                    <Pause className="h-3.5 w-3.5" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />{' '}
                    {elapsed > 0 && elapsed < totalDuration ? 'Resume' : 'Play Video'}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setElapsed(0);
                  setPlaying(true);
                }}
                title="Restart video"
                className="rounded-md bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <span className="ml-1 font-mono text-xs text-slate-300">
                {formatClock(elapsed)} / {formatClock(totalDuration)} ({progressPct}%)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setVoiceOn((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                  voiceOn
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {voiceOn ? (
                  <>
                    <Volume2 className="h-3.5 w-3.5" /> Narration On
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3.5 w-3.5" /> Audio Off
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  setSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1))
                }
                className="rounded-md bg-slate-800 px-2.5 py-1 font-mono text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                {speed}x
              </button>

              <button
                type="button"
                onClick={() => setShowTranscript((t) => !t)}
                className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                <FileText className="h-3.5 w-3.5" />
                Transcript
              </button>
            </div>
          </div>
        </div>
      </div>

      {showTranscript && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Full Video Transcript
          </div>
          {scenes.map((sc, idx) => (
            <div key={idx} className="text-xs text-slate-700">
              <span className="font-semibold text-slate-900">{sc.heading}:</span>{' '}
              {sc.caption} ({(sc.bullets || []).join(' • ')})
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
        <div className="text-xs text-slate-600">
          {isCompleted
            ? 'You completed this video lesson (+15 XP earned).'
            : elapsed >= totalDuration
            ? 'Playback finished — mark complete to unlock +15 XP and advance.'
            : 'Watch the scenes or review key points below, then complete to earn +15 XP.'}
        </div>
        <button
          type="button"
          onClick={onCompleteLesson}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
            isCompleted
              ? 'border border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          {isCompleted ? 'Lesson Completed' : 'Complete Video Lesson (+15 XP)'}
        </button>
      </div>
    </div>
  );
}
