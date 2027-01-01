import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';

import type { Clip } from './clips';
import { canShareFile, encodeVoice, exportMp4, saveFile } from './exporter';
import {
  canRecord,
  loadClipMedia,
  releaseClipMedia,
  type ClipMedia,
} from './media';
import { mixToWav, renderMix, voiceToBuffer } from './mixer';
import { SyncPlayer } from './player';
import {
  MicError,
  Microphone,
  type MicErrorKind,
  type RawTake,
} from './recorder';
import { alignTake, clampSync, loudestRms, QUIET_RMS } from './timeline';

export type StudioPhase =
  | 'loading'
  | 'load-error'
  | 'ready'
  | 'mic'
  | 'countdown'
  | 'recording'
  | 'processing'
  | 'review';
export type StudioNotice =
  'interrupted' | 'take-failed' | 'unsupported' | `mic-${MicErrorKind}`;
export type ExportState = 'idle' | 'working' | 'failed' | 'share-ready';

interface Take extends RawTake {
  id: number;
  leadMs: number;
  quiet: boolean;
}

/** Keep listening after the last frame, so "sync earlier" still has audio. */
const TAIL_MS = 550;
const COUNT_FROM = 3;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Average moment (performance.now) the video's zero would have been shown. */
function trackVideoZero(video: HTMLVideoElement) {
  const seen: number[] = [];
  let stopped = false;
  const sample = (now: number, mediaMs: number) => {
    if (mediaMs > 0) seen.push(now - mediaMs);
    if (!stopped && seen.length < 12) next();
  };
  const next = () => {
    if ('requestVideoFrameCallback' in video)
      video.requestVideoFrameCallback((_, meta) =>
        sample(meta.expectedDisplayTime, meta.mediaTime * 1000)
      );
    else
      requestAnimationFrame(() =>
        sample(
          performance.now(),
          (video as HTMLVideoElement).currentTime * 1000
        )
      );
  };
  next();
  return () => {
    stopped = true;
    return seen.length ? seen.reduce((a, b) => a + b, 0) / seen.length : null;
  };
}

export interface StudioOptions {
  /** Where picture and sound come from. Defaults to the clip's own files. */
  load?: (signal: AbortSignal) => Promise<ClipMedia>;
  /** The other person's recording, already as long as the clip. */
  partner?: AudioBuffer | null;
  /** Starting volume of the backing track. */
  backing?: number;
}

/**
 * The whole flow for one clip: load, mic check, countdown, record, review,
 * export. Everything stays in this tab; encodeTake() is the only way out, and
 * only the invite buttons call it. Keep `load` and `partner` stable.
 * Mount with key={clip.id} so switching clips starts from a clean slate.
 */
export function useStudio(
  clip: Clip,
  videoRef: RefObject<HTMLVideoElement | null>,
  { load, partner = null, backing = 0.7 }: StudioOptions = {}
) {
  const [phase, setPhaseState] = useState<StudioPhase>('loading');
  const phaseRef = useRef<StudioPhase>('loading');
  const setPhase = useCallback((next: StudioPhase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);
  const [notice, setNotice] = useState<StudioNotice | null>(null);
  const [media, setMedia] = useState<ClipMedia | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [mic, setMic] = useState<Microphone | null>(null);
  const [opening, setOpening] = useState(false);
  const [count, setCount] = useState(COUNT_FROM);
  const [take, setTake] = useState<Take | null>(null);
  const [levels, setLevels] = useState({ voice: 1, backing, partner: 1 });
  const [syncMs, setSyncState] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [exporting, setExporting] = useState<ExportState>('idle');
  const [saved, setSaved] = useState(false);

  const context = useRef<AudioContext | null>(null);
  const player = useRef<SyncPlayer | null>(null);
  const micRef = useRef<Microphone | null>(null);
  const takeRef = useRef<Take | null>(null);
  const exported = useRef<{ key: string; file: File } | null>(null);
  /** Bumped to make any in-flight countdown or recording give up. */
  const run = useRef(0);

  const closeMic = useCallback(() => {
    micRef.current?.close();
    micRef.current = null;
    setMic(null);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let loaded: ClipMedia | null = null;
    setPhase('loading');
    (load ?? ((signal) => loadClipMedia(clip, signal)))(controller.signal).then(
      (result) => {
        if (controller.signal.aborted) return releaseClipMedia(result);
        loaded = result;
        setMedia(result);
        setPhase('ready');
      },
      (error) => {
        if (controller.signal.aborted) return;
        console.error('Clip failed to load', error);
        setPhase('load-error');
      }
    );
    return () => {
      controller.abort();
      run.current++;
      closeMic();
      player.current?.dispose();
      player.current = null;
      void context.current?.close();
      context.current = null;
      if (loaded) releaseClipMedia(loaded);
      setMedia(null);
    };
  }, [clip, load, attempt, closeMic, setPhase]);

  /** Must first be called from a tap: that is what unlocks sound. */
  const ensurePlayer = useCallback(() => {
    const video = videoRef.current;
    if (!video || !media) return null;
    context.current ??= new AudioContext({ latencyHint: 'interactive' });
    if (!player.current) {
      player.current = new SyncPlayer(
        video,
        context.current,
        media.backing,
        partner
      );
    }
    void context.current.resume();
    return { player: player.current, context: context.current, video };
  }, [media, partner, videoRef]);

  /** Back to the last good state: the previous take if there is one. */
  const abandon = useCallback(
    (why: StudioNotice | null) => {
      run.current++;
      closeMic();
      player.current?.pause();
      setPlaying(false);
      setNotice(why);
      setPhase(takeRef.current ? 'review' : 'ready');
    },
    [closeMic, setPhase]
  );

  useEffect(() => {
    const onHidden = () => {
      if (!document.hidden) return;
      const now = phaseRef.current;
      if (now === 'countdown' || now === 'recording') abandon('interrupted');
      else if (now === 'mic') abandon(null);
      else if (now === 'review') {
        player.current?.pause();
        setPlaying(false);
      }
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => document.removeEventListener('visibilitychange', onHidden);
  }, [abandon]);

  const openMic = useCallback(async () => {
    setNotice(null);
    if (!canRecord()) return setNotice('unsupported');
    const ready = ensurePlayer();
    if (!ready || opening) return;
    ready.player.pause();
    setPlaying(false);
    setOpening(true);
    const id = ++run.current;
    try {
      const opened = await Microphone.open(ready.context);
      if (id !== run.current) return opened.close();
      opened.onLost = () => abandon('interrupted');
      micRef.current = opened;
      setMic(opened);
      setPhase('mic');
    } catch (error) {
      if (id !== run.current) return;
      setNotice(`mic-${error instanceof MicError ? error.kind : 'failed'}`);
    } finally {
      setOpening(false);
    }
  }, [abandon, ensurePlayer, opening, setPhase]);

  const record = useCallback(async () => {
    const ready = ensurePlayer();
    const input = micRef.current;
    if (!ready || !input) return;
    const id = ++run.current;
    const stale = () => id !== run.current;
    const { video } = ready;
    setNotice(null);
    video.pause();
    video.currentTime = 0;
    setPhase('countdown');
    for (let n = COUNT_FROM; n > 0; n--) {
      setCount(n);
      await wait(900);
      if (stale()) return;
    }
    try {
      ready.player.setVoice(null);
      ready.player.setLevels({ ...levels, voice: 0 });
      const startedAt = await input.start();
      if (stale()) return;
      const ended = new Promise<void>((resolve) => {
        ready.player.onEnded = resolve;
      });
      const readZero = trackVideoZero(video);
      setPhase('recording');
      await ready.player.play(0);
      await ended;
      if (stale()) return;
      const zeroAt = readZero();
      await wait(TAIL_MS);
      if (stale()) return;
      setPhase('processing');
      const raw = await input.stop();
      if (stale()) return;
      const next: Take = {
        ...raw,
        id,
        leadMs: zeroAt === null ? 0 : zeroAt - startedAt,
        quiet: loudestRms(raw.samples, raw.sampleRate) < QUIET_RMS,
      };
      closeMic();
      // Only now does the new take replace the old one.
      takeRef.current = next;
      exported.current = null;
      setTake(next);
      setSaved(false);
      setExporting('idle');
      video.currentTime = 0;
      setPhase('review');
    } catch (error) {
      if (stale()) return;
      console.error('Recording failed', error);
      abandon('take-failed');
    }
  }, [abandon, closeMic, ensurePlayer, levels, setPhase]);

  const aligned = useCallback(
    (source: Take) =>
      alignTake(source.samples, source.sampleRate, {
        leadMs: source.leadMs,
        syncMs,
        durationMs: clip.durationMs,
      }),
    [clip.durationMs, syncMs]
  );

  // Preview hears exactly what export renders: same samples, same levels.
  useEffect(() => {
    if (take && phase === 'review')
      player.current?.setVoice(voiceToBuffer(aligned(take)));
  }, [aligned, phase, take]);
  useEffect(() => {
    if (phase === 'review' || phase === 'ready')
      player.current?.setLevels(levels);
  }, [levels, phase]);

  const togglePlay = useCallback(async () => {
    const ready = ensurePlayer();
    if (!ready) return;
    if (playing) {
      ready.player.pause();
      return setPlaying(false);
    }
    ready.player.setLevels(levels);
    ready.player.onEnded = () => setPlaying(false);
    setPlaying(true);
    await ready.player.play().catch(() => setPlaying(false));
  }, [ensurePlayer, levels, playing]);

  const seek = useCallback(
    (ms: number) => {
      // Before the first tap on Play there is only the video to move.
      if (player.current) player.current.seek(ms);
      else if (videoRef.current) videoRef.current.currentTime = ms / 1000;
    },
    [videoRef]
  );

  const makeMix = useCallback(
    (source: Take) =>
      renderMix({
        voice: aligned(source),
        backing: media!.backing,
        partner,
        partnerLevel: levels.partner,
        voiceLevel: levels.voice,
        backingLevel: levels.backing,
        durationMs: clip.durationMs,
      }),
    [aligned, clip.durationMs, levels, media, partner]
  );

  const makeFile = useCallback(async () => {
    if (!take || !media) return null;
    const key = [take.id, syncMs, ...Object.values(levels)].join(':');
    if (exported.current?.key === key) return exported.current.file;
    setExporting('working');
    try {
      const blob = await exportMp4(media.video, await makeMix(take));
      const file = new File([blob], `${clip.id}-dub.mp4`, {
        type: 'video/mp4',
      });
      exported.current = { key, file };
      setExporting('idle');
      return file;
    } catch (error) {
      console.error('Export failed', error);
      setExporting('failed');
      return null;
    }
  }, [clip.id, levels, makeMix, media, syncMs, take]);

  const download = useCallback(async () => {
    const file = await makeFile();
    if (!file) return;
    saveFile(file, file.name);
    setSaved(true);
  }, [makeFile]);

  const share = useCallback(async () => {
    const file = await makeFile();
    if (!file) return;
    try {
      await navigator.share({ files: [file], title: clip.title });
      setSaved(true);
      setExporting('idle');
    } catch (error) {
      // Rendering can outlast the tap's permission: the next tap is instant.
      if (error instanceof DOMException && error.name === 'NotAllowedError')
        setExporting('share-ready');
    }
  }, [clip.title, makeFile]);

  const downloadAudio = useCallback(async () => {
    if (!take) return;
    saveFile(mixToWav(await makeMix(take)), `${clip.id}-dub.wav`);
    setSaved(true);
  }, [clip.id, makeMix, take]);

  /** This voice alone, in place and at its chosen volume, ready to send. */
  const encodeTake = useCallback(async () => {
    if (!take) throw new Error('Nothing recorded yet');
    const voice = aligned(take);
    for (let i = 0; i < voice.length; i++)
      voice[i] = Math.max(-1, Math.min(1, voice[i] * levels.voice));
    return encodeVoice(voiceToBuffer(voice));
  }, [aligned, levels.voice, take]);

  // Same file type as the real export, so the button only shows if it works.
  const [shareable, setShareable] = useState(false);
  useEffect(() => {
    setShareable(
      canShareFile(new File([''], 'dub.mp4', { type: 'video/mp4' }))
    );
  }, []);

  return {
    phase,
    notice,
    media,
    mic,
    opening,
    count,
    take,
    levels,
    syncMs,
    playing,
    exporting,
    shareable,
    /** There is a take the player would lose by leaving. */
    unsaved: !!take && !saved,
    reload: () => setAttempt((n) => n + 1),
    openMic,
    record,
    cancel: () => abandon(null),
    togglePlay,
    seek,
    setLevels,
    setSync: (ms: number) => setSyncState(clampSync(ms)),
    download,
    share,
    downloadAudio,
    encodeTake,
    /** The take is safe somewhere else, so leaving loses nothing. */
    markSaved: () => setSaved(true),
  };
}
export type Studio = ReturnType<typeof useStudio>;
