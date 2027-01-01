import { clipAsset, getClip } from '@/features/dubbing/clips';

import { tDynamic } from '@/core/i18n/dynamic';
import { m } from '@/paraglide/messages.js';

const WAYS = ['solo', 'pair', 'room'] as const;

export function WaysToPlay() {
  const clip = getClip('wrong-planet')!;
  return (
    <section className="px-4 pb-20 sm:px-6 sm:pb-28 lg:px-10">
      <div className="mx-auto grid max-w-[84rem] gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16">
        <img
          src={clipAsset(clip, clip.poster)}
          alt={m['dub.ways.image_alt']()}
          width={1280}
          height={720}
          loading="lazy"
          className="aspect-video w-full rounded-xl object-cover lg:aspect-[6/5] lg:self-center"
        />
        <div className="lg:py-6">
          <h2 className="font-display text-3xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl">
            {m['dub.ways.title']()}
          </h2>
          <dl className="mt-8 space-y-7">
            {WAYS.map((way) => (
              <div key={way}>
                <dt className="font-display text-xl font-bold font-stretch-125%">
                  {tDynamic(`dub.ways.${way}.title`)}
                </dt>
                <dd className="text-muted-foreground mt-2 max-w-[36rem] text-lg leading-relaxed">
                  {tDynamic(`dub.ways.${way}.body`)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
