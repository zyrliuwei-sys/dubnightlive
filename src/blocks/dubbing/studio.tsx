import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker } from '@tanstack/react-router';
import { clipAsset, nextClip, type Clip } from '@/features/dubbing/clips';
import {
  readRewrites,
  rewrite,
  saveRewrites,
  type Rewrites,
} from '@/features/dubbing/rewrites';
import {
  formatClock,
  SYNC_LIMIT_MS,
  SYNC_STEP_MS,
} from '@/features/dubbing/timeline';
import { useMicLevel } from '@/features/dubbing/use-mic-level';
import { useStudio, type Studio } from '@/features/dubbing/use-studio';
import { useVideoFile } from '@/features/dubbing/use-video-file';
import {
  Download,
  Loader2,
  Mic,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Share2,
  X,
} from 'lucide-react';

import { tDynamic } from '@/core/i18n/dynamic';
import { Link } from '@/core/i18n/navigation';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { useConfirm } from '@/hooks/use-confirm';
import { BIG } from '@/components/page-shell';
import { Button, buttonVariants } from '@/components/ui/button';

import { CueBand } from './cue-band';
import { CuePrompt } from './cue-prompt';
import { MicMeter } from './mic-meter';
import { Script } from './script';

export function Studio({ clip }: { clip: Clip }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const exampleRef = useRef<HTMLVideoElement>(null);
  const [example, setExample] = useState(false);
  const studio = useStudio(clip, videoRef);
  const { phase, unsaved } = studio;
  // The player's own words. Read after hydration: the server can't know them.
  const [lines, setLines] = useState<Rewrites>([]);
  useEffect(() => setLines(readRewrites(clip)), [clip]);
  const scene = useMemo(() => rewrite(clip, lines), [clip, lines]);
  const changeLines = (next: Rewrites) => {
    setLines(next);
    saveRewrites(clip, next);
  };
  const { confirm, dialog } = useConfirm();
  // After the scene itself, so the example never delays recording.
  const exampleSrc = useVideoFile(
    studio.media ? clipAsset(clip, clip.sample) : null
  );
  useEffect(() => {
    if (example) void exampleRef.current?.play().catch(() => {});
  }, [example]);

  useBlocker({
    enableBeforeUnload: () => unsaved,
    shouldBlockFn: async () =>
      unsaved &&
      !(await confirm({
        title: m['dub.studio.leave_title'](),
        description: m['dub.studio.leave_description'](),
        confirmLabel: m['dub.studio.leave_confirm'](),
        cancelLabel: m['dub.studio.leave_cancel'](),
      })),
  });

  const getMs = useCallback(
    () => ((exampleRef.current ?? videoRef.current)?.currentTime ?? 0) * 1000,
    []
  );
  const openMic = () => {
    setExample(false);
    // Editing the script may have scrolled the picture away.
    window.scrollTo({ top: 0, behavior: 'instant' });
    void studio.openMic();
  };
  const performing = phase === 'countdown' || phase === 'recording';
  const showPoster =
    phase === 'loading' || phase === 'ready' || phase === 'load-error';

  return (
    <div className="flex flex-col lg:min-h-[calc(100dvh-4rem)]">
      <section
        aria-label={m['dub.studio.stage']()}
        className="page-x max-lg:px-0"
      >
        {/* Sized by the window, so the page with your line stays in view. */}
        <div className="border-foreground mx-auto overflow-hidden bg-[var(--band)] max-lg:border-y-3 lg:w-[min(100%,calc((100dvh-29rem)*16/9),70rem)] lg:min-w-[30rem] lg:border-3">
          <div className="relative aspect-video">
            <video
              ref={videoRef}
              className="size-full"
              src={studio.media?.videoUrl}
              muted
              playsInline
              preload="auto"
              aria-label={clip.title}
            />
            {showPoster && !example && (
              <img
                src={clipAsset(clip, clip.poster)}
                alt={clip.tagline}
                width={1280}
                height={720}
                className="absolute inset-0 size-full"
              />
            )}
            {example && (
              <video
                ref={exampleRef}
                className="absolute inset-0 size-full"
                src={exampleSrc}
                controls
                playsInline
                onEnded={() => setExample(false)}
              />
            )}
            {phase === 'loading' && (
              <p className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-black/60 px-4 py-2 text-sm text-white">
                <Loader2 className="size-4 animate-spin" />
                {m['dub.studio.loading']()}
              </p>
            )}
            {phase === 'countdown' && (
              <div
                role="status"
                className="absolute inset-0 flex items-center justify-center bg-black/55"
              >
                <span
                  key={studio.count}
                  className="font-display animate-in zoom-in-150 text-9xl text-white duration-300 motion-reduce:animate-none"
                >
                  {studio.count}
                </span>
              </div>
            )}
            {phase === 'recording' && (
              <p
                role="status"
                className="bg-pen absolute top-3 left-3 flex items-center gap-2 px-4 py-1.5 text-base font-bold text-white"
              >
                <span className="size-2.5 animate-pulse rounded-full bg-white motion-reduce:animate-none" />
                {m['dub.studio.recording']()}
              </p>
            )}
            {phase === 'processing' && (
              <p
                role="status"
                className="absolute inset-0 flex items-center justify-center gap-2 bg-black/60 text-white"
              >
                <Loader2 className="size-5 animate-spin" />
                {m['dub.studio.processing']()}
              </p>
            )}
          </div>
          {/* The example speaks the original lines. */}
          <CueBand clip={example ? clip : scene} getMs={getMs} />
          {phase === 'review' && (
            <Transport clip={clip} studio={studio} getMs={getMs} />
          )}
        </div>
      </section>

      {performing ? (
        <section
          aria-label={m['dub.studio.controls']()}
          className="mt-4 flex flex-1 flex-col"
        >
          <h1 className="sr-only">{clip.title}</h1>
          <CuePrompt clip={scene} mic={studio.mic} getMs={getMs}>
            <ActionBar>
              <Button
                variant="outline"
                className={cn(BIG, 'bg-transparent max-lg:flex-1')}
                onClick={studio.cancel}
              >
                <X />
                {m['dub.studio.cancel_take']()}
              </Button>
            </ActionBar>
          </CuePrompt>
        </section>
      ) : (
        <section
          aria-label={m['dub.studio.controls']()}
          className="page-x grid flex-1 content-start gap-x-16 gap-y-8 pt-6 pb-12 lg:grid-cols-2 lg:pt-7"
        >
          <div className="min-w-0">
            <h1 className="font-display text-4xl leading-none text-balance lg:text-5xl">
              {clip.title}
            </h1>
            {phase !== 'review' && (
              <p className="mt-3 text-lg lg:text-xl">{clip.tagline}</p>
            )}
            <Notice studio={studio} />
            {phase === 'load-error' && (
              <div role="alert" className="mt-5 border-2 p-5">
                <p className="font-bold">{m['dub.studio.load_error']()}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button className={BIG} onClick={studio.reload}>
                    <RotateCcw />
                    {m['dub.studio.retry_load']()}
                  </Button>
                  <Link
                    href={`/play/${nextClip(clip.id).id}`}
                    className={cn(buttonVariants({ variant: 'outline' }), BIG)}
                  >
                    {m['dub.studio.other_clip']()}
                  </Link>
                </div>
              </div>
            )}
            {(phase === 'ready' || phase === 'loading') && (
              <>
                <p className="mt-4 max-w-[34rem] text-base">
                  {m['dub.studio.solo_hint']()}
                </p>
                <ActionBar>
                  <Button
                    className={cn(BIG, 'flex-1')}
                    disabled={phase !== 'ready' || studio.opening}
                    onClick={openMic}
                  >
                    {studio.opening ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Mic />
                    )}
                    {m['dub.studio.try_mic']()}
                  </Button>
                  <Button
                    variant="outline"
                    className={BIG}
                    disabled={!exampleSrc}
                    onClick={() => setExample((on) => !on)}
                  >
                    {example ? <X /> : <Play />}
                    {example
                      ? m['dub.studio.close_example']()
                      : m['dub.example.watch']()}
                  </Button>
                </ActionBar>
              </>
            )}
            {phase === 'review' && (
              <ReviewNotes clip={clip} studio={studio} onRetake={openMic} />
            )}
          </div>
          <div className="min-w-0">
            {(phase === 'ready' || phase === 'loading') && (
              <Script clip={clip} lines={lines} onChange={changeLines} />
            )}

            {phase === 'mic' && <MicCheck clip={scene} studio={studio} />}

            {phase === 'review' && <Review studio={studio} />}
          </div>
        </section>
      )}
      {dialog}
    </div>
  );
}

/** Pinned within thumb reach on phones, in the flow on larger screens. */
function ActionBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t-2 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] max-sm:*:px-2.5 max-sm:*:text-[0.95rem] lg:static lg:mt-6 lg:border-0 lg:bg-transparent lg:p-0">
      {children}
    </div>
  );
}

function Notice({ studio }: { studio: Studio }) {
  if (!studio.notice) return null;
  return (
    <p
      role="alert"
      className="border-pen mt-5 border-2 p-4 text-base leading-relaxed"
    >
      {tDynamic(`dub.notice.${studio.notice}`)}
    </p>
  );
}

function MicCheck({ clip, studio }: { clip: Clip; studio: Studio }) {
  const { step, heard } = useMicLevel(studio.mic);
  // Never lock out someone whose mic is merely quiet.
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), 4000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <>
      <div className="border-2 p-5">
        <p className="font-bold" role="status">
          {heard ? m['dub.mic.heard']() : m['dub.mic.say_something']()}
        </p>
        <div className="mt-3">
          <MicMeter step={step} />
        </div>
        <p className="text-muted-foreground mt-3 text-base">
          {!heard && waited
            ? m['dub.mic.quiet_hint']()
            : m['dub.mic.headphones']()}
        </p>
      </div>
      <p className="mt-4 text-lg">
        {m['dub.studio.first_line']({
          role: clip.roles[clip.cues[0].role],
          line: clip.cues[0].text,
        })}
      </p>
      <ActionBar>
        <Button
          className={cn(BIG, 'flex-1')}
          disabled={!heard && !waited && !studio.take}
          onClick={studio.record}
        >
          <Mic />
          {m['dub.studio.start']()}
        </Button>
        <Button variant="outline" className={BIG} onClick={studio.cancel}>
          {m['dub.studio.back']()}
        </Button>
      </ActionBar>
    </>
  );
}

function Transport({
  clip,
  studio,
  getMs,
}: {
  clip: Clip;
  studio: Studio;
  getMs: () => number;
}) {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setMs(getMs()), 100);
    return () => clearInterval(timer);
  }, [getMs]);
  return (
    <div className="flex items-center gap-3 px-3 py-2 text-white">
      <Button
        size="icon"
        className="text-ink size-11 rounded-none bg-white hover:bg-white/80"
        onClick={studio.togglePlay}
        aria-label={
          studio.playing ? m['dub.example.pause']() : m['dub.studio.play']()
        }
      >
        {studio.playing ? <Pause /> : <Play className="fill-current" />}
      </Button>
      <input
        type="range"
        min={0}
        max={clip.durationMs}
        step={100}
        value={ms}
        aria-label={m['dub.studio.position']()}
        aria-valuetext={formatClock(ms)}
        className="h-11 min-w-0 flex-1 accent-white"
        onChange={(e) => {
          const to = Number(e.target.value);
          setMs(to);
          studio.seek(to);
        }}
      />
      <span className="text-sm tabular-nums">
        {formatClock(ms)} / {formatClock(clip.durationMs)}
      </span>
    </div>
  );
}

function Level({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="grid grid-cols-[6.5rem_1fr_3rem] items-center gap-3 text-base font-bold">
      {label}
      <input
        type="range"
        min={0}
        max={1.5}
        step={0.05}
        value={value}
        className="accent-primary h-11 min-w-0"
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="text-muted-foreground text-right tabular-nums">
        {Math.round(value * 100)}%
      </span>
    </label>
  );
}

/** Beside the controls: what to do if the take isn't the one. */
function ReviewNotes({
  clip,
  studio,
  onRetake,
}: {
  clip: Clip;
  studio: Studio;
  onRetake: () => void;
}) {
  const working = studio.exporting === 'working';
  return (
    <>
      {studio.take?.quiet && (
        <p role="status" className="mt-5 border-2 p-4 text-base">
          {m['dub.studio.quiet_take']()}
        </p>
      )}
      <ActionBar>
        <Button
          className={cn(BIG, 'flex-1')}
          disabled={working}
          onClick={studio.download}
        >
          {working ? <Loader2 className="animate-spin" /> : <Download />}
          {working ? m['dub.studio.exporting']() : m['dub.studio.download']()}
        </Button>
        {studio.shareable && (
          <Button
            variant="outline"
            className={BIG}
            disabled={working}
            onClick={studio.share}
          >
            <Share2 />
            {m['dub.studio.share']()}
          </Button>
        )}
      </ActionBar>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button
          variant="outline"
          className={BIG}
          disabled={studio.opening || working}
          onClick={onRetake}
        >
          <RotateCcw />
          {m['dub.studio.try_again']()}
        </Button>
        <Link
          href={`/play/${nextClip(clip.id).id}`}
          className={cn(
            buttonVariants({ variant: 'ghost' }),
            BIG,
            'max-sm:px-3'
          )}
        >
          {m['dub.studio.play_another']()}
        </Link>
      </div>
      <p className="mt-5 max-w-[34rem] text-base">
        {m['dub.studio.local_note']()}
      </p>
    </>
  );
}

function Review({ studio }: { studio: Studio }) {
  const { syncMs, levels, exporting } = studio;
  const working = exporting === 'working';
  return (
    <>
      <div className="border-2 px-5 py-4">
        <Level
          label={m['dub.studio.voice']()}
          value={levels.voice}
          onChange={(voice) => studio.setLevels({ ...levels, voice })}
        />
        <Level
          label={m['dub.studio.background']()}
          value={levels.backing}
          onChange={(backing) => studio.setLevels({ ...levels, backing })}
        />
        <div className="grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-3 text-base font-bold sm:grid-cols-[6.5rem_minmax(0,1fr)]">
          {m['dub.studio.sync']()}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              className="size-11 rounded-none"
              disabled={syncMs <= -SYNC_LIMIT_MS}
              onClick={() => studio.setSync(syncMs - SYNC_STEP_MS)}
              aria-label={m['dub.studio.sync_earlier']()}
            >
              <Minus />
            </Button>
            <output className="min-w-0 flex-1 text-center tabular-nums">
              {syncMs === 0
                ? m['dub.studio.sync_zero']()
                : syncMs > 0
                  ? m['dub.studio.sync_later_by']({ ms: syncMs })
                  : m['dub.studio.sync_earlier_by']({ ms: -syncMs })}
            </output>
            <Button
              variant="outline"
              size="icon"
              className="size-11 rounded-none"
              disabled={syncMs >= SYNC_LIMIT_MS}
              onClick={() => studio.setSync(syncMs + SYNC_STEP_MS)}
              aria-label={m['dub.studio.sync_later']()}
            >
              <Plus />
            </Button>
          </div>
        </div>
        <p className="text-muted-foreground mt-1 pb-1 text-sm">
          {m['dub.studio.sync_hint']()}
        </p>
      </div>

      {exporting === 'failed' && (
        <div role="alert" className="border-pen mt-4 border-2 p-4 text-base">
          <p>{m['dub.studio.export_failed']()}</p>
          <Button
            variant="outline"
            className={cn(BIG, 'mt-3')}
            onClick={studio.downloadAudio}
          >
            <Download />
            {m['dub.studio.download_audio']()}
          </Button>
        </div>
      )}
      {exporting === 'share-ready' && (
        <p role="status" className="mt-4 text-sm">
          {m['dub.studio.share_ready']()}
        </p>
      )}
    </>
  );
}
