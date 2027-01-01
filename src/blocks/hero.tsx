import { DEFAULT_CLIP } from '@/features/dubbing/clips';

import { tDynamic } from '@/core/i18n/dynamic';
import { m } from '@/paraglide/messages.js';
import { Studio } from '@/blocks/dubbing/studio';
import { PenUnderline } from '@/components/pen';

/** Ready-made rewrites of the first two lines: `dub.rewrite.<id>.<role>`. */
const DRAFTS = ['feelings', 'box', 'mother'] as const;

/** The name across the page, then the first scene, ready to record. */
export function Hero() {
  // The rest of the headline is for readers who can't see how big the name is.
  const words = m['landing.hero.headline']();
  const cut = words.indexOf('. ');
  const original = DEFAULT_CLIP.cues.map(() => '');
  const drafts = DRAFTS.map((draft) => [
    tDynamic(`dub.rewrite.${draft}.A`),
    tDynamic(`dub.rewrite.${draft}.B`),
    ...original.slice(2),
  ]);
  return (
    <section className="pt-3 pb-14 lg:pb-16">
      <div className="page-x overflow-hidden">
        <p className="text-base sm:text-lg">{m['dub.slug.home']()}</p>
        <h1 className="font-display mt-4 text-[22vw] leading-[0.84] tracking-[-0.075em]! sm:text-[min(12.1vw,11.6rem)] sm:whitespace-nowrap">
          {words.slice(0, cut)}
          <span className="sr-only">. {words.slice(cut + 2)}</span>
        </h1>
        <PenUnderline className="mt-1" />
      </div>
      <div id="play" className="mt-5 scroll-mt-20">
        <Studio
          clip={DEFAULT_CLIP}
          embed={{
            intro: m['landing.hero.subheadline'](),
            drafts: [...drafts, original],
          }}
        />
      </div>
    </section>
  );
}
