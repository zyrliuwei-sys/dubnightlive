import { useEffect, useRef, useState } from 'react';
import { clipAsset, type Clip } from '@/features/dubbing/clips';
import { useNearScreen, useVideoFile } from '@/features/dubbing/use-video-file';
import { Loader2, Mic, Pause, Play, RotateCcw } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { buttonVariants } from '@/components/ui/button';

import { CueBand } from './cue-band';

/** The finished example with its cue band. Silent until someone taps play. */
export function ExamplePlayer({ clip }: { clip: Clip }) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<'idle' | 'playing' | 'paused' | 'ended'>(
    'idle'
  );
  const near = useNearScreen(video);
  const src = useVideoFile(near ? clipAsset(clip, clip.sample) : null);
  // Tapped before the file arrived: start as soon as it does.
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (!src || !pending) return;
    setPending(false);
    void video.current?.play().catch(() => setState('paused'));
  }, [pending, src]);
  const toggle = () => {
    const el = video.current;
    if (!el) return;
    if (!src) return setPending(true);
    if (el.paused) void el.play().catch(() => setState('paused'));
    else el.pause();
  };

  return (
    <div
      className="overflow-hidden rounded-xl"
      style={{ background: 'var(--band)' }}
    >
      <div className="relative aspect-video">
        <video
          ref={video}
          className="size-full"
          src={src}
          poster={clipAsset(clip, clip.poster)}
          preload="auto"
          playsInline
          aria-label={m['dub.example.video_label']({ title: clip.title })}
          onPlay={() => setState('playing')}
          onPause={() => setState(video.current?.ended ? 'ended' : 'paused')}
          onEnded={() => setState('ended')}
        />
        {state === 'ended' ? (
          <div className="absolute inset-0 flex flex-wrap content-center items-center justify-center gap-3 bg-black/65">
            <Link
              href={`/play/${clip.id}`}
              className={cn(buttonVariants(), 'h-12 rounded-xl px-5 text-base')}
            >
              <Mic />
              {m['dub.example.record_yours']()}
            </Link>
            <button
              type="button"
              onClick={toggle}
              className={cn(
                buttonVariants({ variant: 'secondary' }),
                'h-12 rounded-xl px-5 text-base'
              )}
            >
              <RotateCcw />
              {m['dub.example.replay']()}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={toggle}
            className={cn(
              'group focus-visible:ring-ring absolute inset-0 flex items-center justify-center outline-none focus-visible:ring-4 focus-visible:ring-inset',
              state === 'playing' &&
                'opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100'
            )}
          >
            <span className="bg-primary text-primary-foreground inline-flex h-12 items-center gap-2 rounded-xl px-5 text-base font-semibold shadow-lg transition-transform group-active:scale-95">
              {pending ? (
                <Loader2 className="size-5 animate-spin" />
              ) : state === 'playing' ? (
                <Pause className="size-5" />
              ) : (
                <Play className="size-5 fill-current" />
              )}
              {state === 'playing'
                ? m['dub.example.pause']()
                : m['dub.example.watch']()}
            </span>
          </button>
        )}
      </div>
      <CueBand
        clip={clip}
        getMs={() => (video.current?.currentTime ?? 0) * 1000}
      />
    </div>
  );
}
