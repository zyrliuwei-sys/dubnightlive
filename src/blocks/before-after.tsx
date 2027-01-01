import { useEffect, useRef, useState } from 'react';
import { clipAsset, DEFAULT_CLIP } from '@/features/dubbing/clips';
import { useNearScreen, useVideoFile } from '@/features/dubbing/use-video-file';

import { tDynamic } from '@/core/i18n/dynamic';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { TITLE } from '@/components/page-shell';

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
    <section className="border-foreground border-t-2">
      <div className="page-x grid gap-8 py-20 sm:py-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:items-center lg:gap-16">
        <div>
          <h2 className={TITLE}>{m['dub.compare_scene.title']()}</h2>
          <p className="mt-5 max-w-[40rem] text-lg leading-relaxed sm:text-xl">
            {m['dub.compare_scene.body']()}
          </p>
        </div>
        <div className="border-foreground border-3">
          <video
            ref={video}
            src={files[version]}
            poster={clipAsset(DEFAULT_CLIP, DEFAULT_CLIP.poster)}
            controls
            playsInline
            preload="auto"
            aria-label={m['dub.how.compare']()}
            className="block aspect-video w-full"
          />
          <div
            role="group"
            aria-label={m['dub.how.compare']()}
            className="border-foreground grid grid-cols-2 border-t-3"
          >
            {VERSIONS.map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={v === version}
                onClick={() => choose(v)}
                className={cn(
                  'h-15 px-3 text-lg font-bold transition-colors outline-none focus-visible:outline-4 focus-visible:-outline-offset-8 focus-visible:outline-current',
                  v === version
                    ? 'bg-primary text-primary-foreground'
                    : 'hover:text-pen'
                )}
              >
                {tDynamic(`dub.how.${v}`)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
