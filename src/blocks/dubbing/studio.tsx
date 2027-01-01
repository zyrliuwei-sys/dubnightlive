import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker } from '@tanstack/react-router';
import {
  clipAsset,
  nextClip,
  otherRole,
  type Clip,
  type Cue,
  type RoleId,
} from '@/features/dubbing/clips';
import type { ClipMedia } from '@/features/dubbing/media';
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

import { ActionBar } from './action-bar';
import { CueBand } from './cue-band';
import { CueEditor } from './cue-editor';
import { CuePrompt } from './cue-prompt';
import { Invite, SendBack } from './invite';
import { Level } from './level';
import { MicMeter } from './mic-meter';
import { RolePicker } from './role-picker';
import { Script } from './script';

/** Makes the studio part of a page that has its own headline. */
interface Embed {
  intro: string;
  /** Scripts to flip through. The first one is on the page at first. */
  drafts: Rewrites[];
}

/** Answering somebody's invite: their half is already in the scene. */
interface DuetPart {
  id: string;
  mine: RoleId;
  partner: AudioBuffer;
  lines: Rewrites;
  onSent: () => void;
}

/** The player's own video instead of a scene from the library. */
interface OwnVideo {
  load: (signal: AbortSignal) => Promise<ClipMedia>;
  cues: Cue[];
  onCues: (cues: Cue[]) => void;
  onReset: () => void;
}

const sameLines = (a: Rewrites, b: Rewrites) =>
  a.length === b.length && a.every((line, i) => line === b[i]);

export function Studio({
  clip,
  embed,
  duet,
  own,
}: {
  clip: Clip;
  embed?: Embed;
  duet?: DuetPart;
  own?: OwnVideo;
}) {
  const stageRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const exampleRef = useRef<HTMLVideoElement>(null);
  const [example, setExample] = useState(false);
  const studio = useStudio(clip, videoRef, {
    load: own?.load,
    partner: duet?.partner,
    // Their own video usually has people talking in it already.
    backing: own ? 0.25 : undefined,
  });
  const { phase, unsaved } = studio;
  // One role only, with a friend elsewhere recording the other.
  const [solo, setSolo] = useState<RoleId | null>(null);
  const mine = duet?.mine ?? solo;
  // The player's own words. Read after hydration: the server can't know them.
  const [lines, setLines] = useState<Rewrites>(
    duet?.lines ?? embed?.drafts[0] ?? []
  );
  const fixed = !!duet || !!own;
  useEffect(() => {
    if (fixed) return;
    const saved = readRewrites(clip);
    if (saved.some(Boolean)) setLines(saved);
  }, [clip, fixed]);
  const ownCues = own?.cues;
  const scene = useMemo(
    () =>
      ownCues
        ? {
            ...clip,
            cues: ownCues.map((cue) => ({
              ...cue,
              text: cue.text.trim() || '…',
            })),
          }
        : rewrite(clip, lines),
    [clip, lines, ownCues]
  );
  const changeLines = (next: Rewrites) => {
    setLines(next);
    saveRewrites(clip, next);
  };
  const { confirm, dialog } = useConfirm();
  // After the scene itself, so the example never delays recording. Within a
  // longer page it also waits to be asked for: many visitors only read on.
  const [wanted, setWanted] = useState(!embed);
  const exampleSrc = useVideoFile(
    clip.sample && studio.media && wanted ? clipAsset(clip, clip.sample) : null
  );
  useEffect(() => {
    if (example) void exampleRef.current?.play().catch(() => {});
  }, [example, exampleSrc]);

  useBlocker({
    enableBeforeUnload: () => unsaved,
    // A link to another part of this page keeps the take.
    shouldBlockFn: async ({ current, next }) =>
      unsaved &&
      current.pathname !== next.pathname &&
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
  // The picture and the line to say have to be in view while recording.
  const showStage = () =>
    stageRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  const openMic = () => {
    setExample(false);
    showStage();
    void studio.openMic();
  };
  const record = () => {
    showStage();
    void studio.record();
  };
  const performing = phase === 'countdown' || phase === 'recording';
  const idle = phase === 'ready' || phase === 'loading';
  // Picture and controls side by side, until the line needs the full width.
  const beside = !!embed && !performing;
  const draft = embed?.drafts.findIndex((d) => sameLines(d, lines)) ?? -1;
  const showPoster =
    !!clip.poster &&
    (phase === 'loading' || phase === 'ready' || phase === 'load-error');
  const resetOwn = async () => {
    if (
      !unsaved ||
      (await confirm({
        title: m['dub.studio.leave_title'](),
        description: m['dub.studio.leave_description'](),
        confirmLabel: m['dub.studio.leave_confirm'](),
        cancelLabel: m['dub.studio.leave_cancel'](),
      }))
    )
      own?.onReset();
  };
  const next = own ? (
    <Button
      variant="ghost"
      className={cn(BIG, 'max-sm:px-3')}
      onClick={resetOwn}
    >
      {m['dub.own.another']()}
    </Button>
  ) : (
    <Link
      href={`/play/${nextClip(clip.id).id}`}
      className={cn(buttonVariants({ variant: 'ghost' }), BIG, 'max-sm:px-3')}
    >
      {m['dub.studio.play_another']()}
    </Link>
  );

  const Title = embed ? 'h2' : 'h1';
  const startButtons = (
    <>
      <Button
        className={cn(BIG, 'flex-1')}
        disabled={phase !== 'ready' || studio.opening}
        onClick={openMic}
      >
        {studio.opening ? <Loader2 className="animate-spin" /> : <Mic />}
        {embed ? m['landing.hero.cta']() : m['dub.studio.try_mic']()}
      </Button>
      {clip.sample && (
        <Button
          variant="outline"
          className={BIG}
          disabled={wanted ? !exampleSrc && !example : !studio.media}
          onClick={() => {
            setWanted(true);
            setExample((on) => !on);
          }}
        >
          {example ? <X /> : <Play />}
          {example ? m['dub.studio.close_example']() : m['dub.example.watch']()}
        </Button>
      )}
    </>
  );
  const script = own ? (
    <CueEditor
      clip={clip}
      cues={own.cues}
      onChange={own.onCues}
      getMs={getMs}
      backing={studio.levels.backing}
      onBacking={(backing) => studio.setLevels({ ...studio.levels, backing })}
    />
  ) : (
    <Script
      clip={clip}
      lines={lines}
      onChange={duet ? undefined : changeLines}
    />
  );

  return (
    <div
      className={cn(
        'flex flex-col',
        beside
          ? 'lg:page-x lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:items-start lg:gap-x-[min(3vw,3rem)]'
          : 'lg:min-h-[calc(100dvh-4rem)]'
      )}
    >
      <section
        ref={stageRef}
        aria-label={m['dub.studio.stage']()}
        className={cn('scroll-mt-16', beside ? '' : 'page-x max-lg:px-0')}
      >
        {/* Sized by the window, so the page with your line stays in view. */}
        <div
          className={cn(
            'border-foreground mx-auto overflow-hidden bg-[var(--band)] max-lg:border-y-3 lg:border-3',
            beside
              ? 'lg:w-[min(54vw,48rem,calc((100dvh-24rem)*16/9))] lg:min-w-[28rem]'
              : 'lg:w-[min(100%,calc((100dvh-29rem)*16/9),70rem)] lg:min-w-[30rem]'
          )}
        >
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
                fetchPriority="high"
                className="absolute inset-0 size-full"
              />
            )}
            {example && (
              <video
                ref={exampleRef}
                className="absolute inset-0 size-full"
                src={exampleSrc}
                poster={clipAsset(clip, clip.poster)}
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
          <CueBand
            clip={example ? clip : scene}
            getMs={getMs}
            mine={example ? null : mine}
          />
          {(phase === 'review' || (own && phase === 'ready')) && (
            <Transport clip={clip} studio={studio} getMs={getMs} />
          )}
        </div>
      </section>

      {performing ? (
        <section
          aria-label={m['dub.studio.controls']()}
          className="mt-4 flex flex-1 flex-col"
        >
          <Title className="sr-only">{clip.title}</Title>
          <CuePrompt clip={scene} mic={studio.mic} getMs={getMs} mine={mine}>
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
      ) : embed ? (
        <section
          aria-label={m['dub.studio.controls']()}
          className="flex min-w-0 flex-col gap-5 max-lg:px-5 max-lg:pt-4"
        >
          <Notice studio={studio} />
          {phase === 'load-error' && <LoadError clip={clip} studio={studio} />}
          {idle && (
            <>
              <p className="text-lg leading-snug text-pretty max-lg:order-1">
                {embed.intro}
              </p>
              <ActionBar inline>{startButtons}</ActionBar>
              <div className="max-lg:order-2">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
                  <Title className="font-display text-2xl">{clip.title}</Title>
                  {/* Gone once the player has written lines worth keeping. */}
                  {draft >= 0 && (
                    <button
                      type="button"
                      className="text-pen min-h-11 text-base font-bold underline underline-offset-4"
                      onClick={() =>
                        changeLines(
                          embed.drafts[(draft + 1) % embed.drafts.length]
                        )
                      }
                    >
                      {m['dub.rewrite.again']()}
                    </button>
                  )}
                </div>
                {script}
              </div>
            </>
          )}
          {phase === 'mic' && (
            <div>
              <MicCheck
                clip={scene}
                studio={studio}
                mine={mine}
                duet={!!duet}
                onRecord={record}
              />
            </div>
          )}
          {phase === 'review' && (
            <>
              <div>
                <Title className="font-display text-3xl">{clip.title}</Title>
                <ReviewNotes
                  clip={clip}
                  studio={studio}
                  onRetake={openMic}
                  next={next}
                  inline
                />
              </div>
              <div>
                <Review studio={studio} />
              </div>
            </>
          )}
        </section>
      ) : (
        <section
          aria-label={m['dub.studio.controls']()}
          className="page-x grid flex-1 content-start gap-x-16 gap-y-8 pt-6 pb-12 lg:grid-cols-2 lg:pt-7"
        >
          <div className="min-w-0">
            <Title className="font-display text-4xl leading-none text-balance lg:text-5xl">
              {clip.title}
            </Title>
            {phase !== 'review' && (
              <p className="mt-3 text-lg lg:text-xl">{clip.tagline}</p>
            )}
            <Notice studio={studio} />
            {phase === 'load-error' && (
              <LoadError clip={clip} studio={studio} />
            )}
            {idle && (
              <>
                <p className="mt-4 max-w-[34rem] text-base">
                  {own
                    ? m['dub.own.hint']()
                    : duet
                      ? m['dub.duet.answer_hint']({
                          theirs: clip.roles[otherRole(duet.mine)],
                          mine: clip.roles[duet.mine],
                        })
                      : solo
                        ? m['dub.duet.first_hint']({
                            mine: clip.roles[solo],
                            theirs: clip.roles[otherRole(solo)],
                          })
                        : m['dub.studio.solo_hint']()}
                </p>
                {!duet && !own && (
                  <RolePicker clip={clip} value={solo} onChange={setSolo} />
                )}
                <ActionBar>{startButtons}</ActionBar>
                {own && <div className="mt-3">{next}</div>}
              </>
            )}
            {phase === 'review' && (
              <ReviewNotes
                clip={clip}
                studio={studio}
                onRetake={openMic}
                next={next}
                invite={solo && { role: solo, lines }}
                duet={duet}
              />
            )}
          </div>
          <div className="min-w-0">
            {idle && script}

            {phase === 'mic' && (
              <MicCheck
                clip={scene}
                studio={studio}
                mine={mine}
                duet={!!duet}
                onRecord={record}
              />
            )}

            {phase === 'review' && (
              <Review studio={studio} duet={!!duet} own={!!own} />
            )}
          </div>
        </section>
      )}
      {dialog}
    </div>
  );
}

function LoadError({ clip, studio }: { clip: Clip; studio: Studio }) {
  return (
    <div role="alert" className="mt-5 border-2 p-5">
      <p className="font-bold">{m['dub.studio.load_error']()}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button className={BIG} onClick={studio.reload}>
          <RotateCcw />
          {m['dub.studio.retry_load']()}
        </Button>
        <Link
          href="/#clips"
          className={cn(buttonVariants({ variant: 'outline' }), BIG)}
        >
          {m['dub.studio.other_clip']()}
        </Link>
      </div>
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

function MicCheck({
  clip,
  studio,
  mine,
  duet,
  onRecord,
}: {
  clip: Clip;
  studio: Studio;
  mine: RoleId | null;
  duet: boolean;
  onRecord: () => void;
}) {
  const { step, heard } = useMicLevel(studio.mic);
  const first = clip.cues.find((cue) => !mine || cue.role === mine);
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
            : duet
              ? m['dub.duet.headphones']()
              : m['dub.mic.headphones']()}
        </p>
      </div>
      {first && (
        <p className="mt-4 text-lg">
          {m['dub.studio.first_line']({
            role: clip.roles[first.role],
            line: first.text,
          })}
        </p>
      )}
      <ActionBar>
        <Button
          className={cn(BIG, 'flex-1')}
          disabled={!heard && !waited && !studio.take}
          onClick={onRecord}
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

/** Beside the controls: what to do if the take isn't the one. */
function ReviewNotes({
  clip,
  studio,
  onRetake,
  next,
  invite,
  duet,
  inline,
}: {
  clip: Clip;
  studio: Studio;
  onRetake: () => void;
  /** Where to go after this one. */
  next: React.ReactNode;
  /** Half a scene: what it needs is the other voice, not a download. */
  invite?: { role: RoleId; lines: Rewrites } | null;
  duet?: DuetPart;
  inline?: boolean;
}) {
  const working = studio.exporting === 'working';
  return (
    <>
      {studio.take?.quiet && (
        <p role="status" className="mt-5 border-2 p-4 text-base">
          {m['dub.studio.quiet_take']()}
        </p>
      )}
      {invite ? (
        <Invite
          // A new take needs a new link.
          key={studio.take?.id}
          clip={clip}
          studio={studio}
          role={invite.role}
          lines={invite.lines}
        />
      ) : (
        <div className={inline ? 'mt-4' : undefined}>
          {duet && (
            <SendBack id={duet.id} studio={studio} onSent={duet.onSent} />
          )}
          <ActionBar inline={inline || !!duet}>
            <Button
              className={cn(BIG, 'flex-1')}
              disabled={working}
              onClick={studio.download}
            >
              {working ? <Loader2 className="animate-spin" /> : <Download />}
              {working
                ? m['dub.studio.exporting']()
                : m['dub.studio.download']()}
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
        </div>
      )}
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
        {next}
      </div>
      {!invite && !duet && (
        <p className="mt-5 max-w-[34rem] text-base">
          {m['dub.studio.local_note']()}
        </p>
      )}
    </>
  );
}

function Review({
  studio,
  duet = false,
  own = false,
}: {
  studio: Studio;
  duet?: boolean;
  own?: boolean;
}) {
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
        {duet && (
          <Level
            label={m['dub.duet.friend']()}
            value={levels.partner}
            onChange={(partner) => studio.setLevels({ ...levels, partner })}
          />
        )}
        <Level
          label={own ? m['dub.own.original']() : m['dub.studio.background']()}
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
