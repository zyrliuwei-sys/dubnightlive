import { DEFAULT_CLIP } from '@/features/dubbing/clips';

import { tDynamic } from '@/core/i18n/dynamic';
import { m } from '@/paraglide/messages.js';
import { ExamplePlayer } from '@/blocks/dubbing/example-player';
import { TITLE } from '@/components/page-shell';
import { PenNote } from '@/components/pen';

const STEPS = ['pick', 'record', 'watch'] as const;

/** The steps, each with a note from someone who has done it before. */
export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="dark page-x bg-ink text-foreground scroll-mt-16 py-20 sm:py-28"
    >
      <h2 className={TITLE}>{m['dub.how.title']()}</h2>
      <ol className="mt-10 sm:mt-14">
        {STEPS.map((step) => (
          <li
            key={step}
            className="border-foreground grid items-center gap-x-[5vw] gap-y-5 border-t-2 py-8 lg:grid-cols-[1.4fr_1fr]"
          >
            <div>
              <h3 className="font-display text-2xl sm:text-3xl">
                {tDynamic(`dub.how.${step}.title`)}
              </h3>
              <p className="mt-2 max-w-[40rem] text-lg leading-relaxed">
                {tDynamic(`dub.how.${step}.body`)}
              </p>
            </div>
            <PenNote className="sm:text-6xl">
              {tDynamic(`dub.pen.${step}`)}
            </PenNote>
          </li>
        ))}
      </ol>
      <div className="mt-8 max-w-[64rem] lg:mx-auto">
        <ExamplePlayer clip={DEFAULT_CLIP} />
      </div>
    </section>
  );
}
