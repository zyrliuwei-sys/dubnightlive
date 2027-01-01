import { clipAsset, CLIPS, type Clip } from '@/features/dubbing/clips';

import { tDynamic } from '@/core/i18n/dynamic';
import { Link } from '@/core/i18n/navigation';
import { m } from '@/paraglide/messages.js';
import { PenNote } from '@/components/pen';

/** One scene, set the way a script sets it: number, place, time, action. */
export function ClipRow({ clip }: { clip: Clip }) {
  return (
    <Link
      href={`/play/${clip.id}`}
      className="page-x border-foreground group focus-visible:outline-ring grid items-start gap-x-[min(3vw,3rem)] gap-y-6 border-t-2 py-10 outline-none focus-visible:outline-4 focus-visible:-outline-offset-8 lg:grid-cols-[3ch_1fr_1.1fr] lg:py-12"
    >
      <span aria-hidden="true" className="text-lg max-lg:hidden">
        {CLIPS.indexOf(clip) + 1}
      </span>
      <div>
        <p className="text-base sm:text-lg">
          {tDynamic(`dub.slug.${clip.id}`)}
        </p>
        <h3 className="font-display group-hover:text-pen mt-3 text-4xl leading-none text-balance sm:text-5xl lg:text-6xl">
          {clip.title}
        </h3>
        <p className="mt-4 max-w-[30em] text-lg leading-snug">{clip.tagline}</p>
        <p className="mt-1 text-lg leading-snug">
          {m['dub.clips.meta']({
            roleA: clip.roles.A,
            roleB: clip.roles.B,
            count: clip.durationMs / 1000,
          })}
        </p>
        <PenNote className="mt-6">{tDynamic(`dub.pen.${clip.id}`)}</PenNote>
      </div>
      <img
        src={clipAsset(clip, clip.poster)}
        alt=""
        width={1280}
        height={720}
        loading="lazy"
        className="border-foreground w-full border-3"
      />
    </Link>
  );
}
