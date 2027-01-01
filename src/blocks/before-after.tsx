import { useEffect, useRef, useState } from 'react';
import { clipAsset, DEFAULT_CLIP } from '@/features/dubbing/clips';
import { useNearScreen, useVideoFile } from '@/features/dubbing/use-video-file';

import { tDynamic } from '@/core/i18n/dynamic';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';

const VERSIONS = ['before', 'after'] as const;
type Version = (typeof VERSIONS)[number];

/** One scene with and without voices, swapped at the same moment. */
export function BeforeAfter() {
  const video = useRef<HTMLVideoElement>(null);
  const [version, setVersion] = useState<Version>('before');

  const near = useNearScreen(video);
  const files = {
    before: useVideoFile(near ? clipAsset(DEFAULT_CLIP, 'clean.mp4') : null),
    after: useVideoFile(
      near ? clipAsset(DEFAULT_CLIP, DEFAULT_CLIP.sample) : null
    ),
  };

  // Swap the sound under the same moment of picture.
  const resumeAt = useRef<number | null>(null);
  const choose = (next: Version) => {
    const el = video.current;
    if (!el || next === version) return;
    resumeAt.current = el.ended ? 0 : el.currentTime;
    setVersion(next);
  };
  useEffect(() => {
    const el = video.current;
    if (!el || resumeAt.current === null || !files[version]) return;
    el.currentTime = resumeAt.current;
    resumeAt.current = null;
    void el.play().catch(() => {});
  });

  return (
    <section className="px-4 py-20 sm:px-6 sm:py-28 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <h2 className="font-display text-3xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl">
          {m['dub.compare_scene.title']()}
        </h2>
        <p className="text-muted-foreground mt-4 max-w-[40rem] text-lg leading-relaxed">
          {m['dub.compare_scene.body']()}
        </p>
        <video
          ref={video}
          src={files[version]}
          poster={clipAsset(DEFAULT_CLIP, DEFAULT_CLIP.poster)}
          controls
          playsInline
          preload="auto"
          aria-label={m['dub.how.compare']()}
          className="mt-8 aspect-video w-full rounded-xl"
        />
        <div
          role="group"
          aria-label={m['dub.how.compare']()}
          className="bg-muted mt-4 grid grid-cols-2 gap-1 rounded-xl p-1"
        >
          {VERSIONS.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={v === version}
              onClick={() => choose(v)}
              className={cn(
                'focus-visible:ring-ring h-12 rounded-lg px-3 font-semibold transition-colors outline-none focus-visible:ring-3',
                v === version
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-accent'
              )}
            >
              {tDynamic(`dub.how.${v}`)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
