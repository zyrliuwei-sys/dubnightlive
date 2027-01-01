import { useState } from 'react';
import { clipAsset, DEFAULT_CLIP } from '@/features/dubbing/clips';
import { saveRewrites } from '@/features/dubbing/rewrites';
import { Mic } from 'lucide-react';

import { tDynamic } from '@/core/i18n/dynamic';
import { Link } from '@/core/i18n/navigation';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { BIG } from '@/components/page-shell';
import { PenUnderline, Struck } from '@/components/pen';
import { Button, buttonVariants } from '@/components/ui/button';

/** Ways to rewrite the first two lines: `dub.rewrite.<id>.<role>`. */
const DRAFTS = ['feelings', 'box', 'mother'] as const;
const LINES = ['A', 'B'] as const;

/** The first page of the script, already being argued with. */
export function Hero() {
  const [turn, setTurn] = useState(0);
  const draft = DRAFTS[turn % DRAFTS.length];
  const written = LINES.map((role) => tDynamic(`dub.rewrite.${draft}.${role}`));
  // The name is set across the page; the rest of the headline is for readers
  // who can't see how big it is.
  const words = m['landing.hero.headline']();
  const cut = words.indexOf('. ');
  return (
    <section className="page-x overflow-hidden pt-3 pb-14 lg:pb-16">
      <p className="text-base sm:text-lg">{m['dub.slug.home']()}</p>
      <h1 className="font-display mt-4 text-[22vw] leading-[0.84] tracking-[-0.075em]! lg:text-[12.1vw] lg:whitespace-nowrap">
        {words.slice(0, cut)}
        <span className="sr-only">. {words.slice(cut + 2)}</span>
      </h1>
      <PenUnderline className="mt-1" />
      <div className="mt-6 grid gap-x-[4vw] gap-y-10 lg:mt-7 lg:grid-cols-[1.35fr_1fr]">
        <div className="text-center max-lg:order-2">
          <div aria-live="polite">
            {LINES.map((role, i) => (
              <div key={role} className="mb-4">
                <p className="text-lg uppercase">{DEFAULT_CLIP.roles[role]}</p>
                <p className="font-display text-2xl font-normal! lg:text-[clamp(1.5rem,min(2.7vw,4.6dvh),2.5rem)]">
                  <Struck>{DEFAULT_CLIP.cues[i].text}</Struck>
                </p>
                <p
                  key={draft}
                  className="pen animate-in fade-in -rotate-2 text-[2.5rem] duration-300 motion-reduce:animate-none lg:text-[clamp(3rem,min(5.9vw,9.6dvh),5.4rem)]"
                >
                  {written[i]}
                </p>
              </div>
            ))}
          </div>
          <Button
            variant="outline"
            className={cn(
              BIG,
              'text-pen border-pen hover:bg-pen mt-1 h-12 bg-transparent hover:text-white'
            )}
            onClick={() => setTurn(turn + 1)}
          >
            {m['dub.rewrite.again']()}
          </Button>
        </div>
        <div className="flex flex-col items-start">
          <img
            src={clipAsset(DEFAULT_CLIP, DEFAULT_CLIP.poster)}
            alt={m['dub.rewrite.image_alt']()}
            width={1280}
            height={720}
            fetchPriority="high"
            className="border-foreground w-full border-3 object-cover lg:max-h-[28dvh]"
          />
          <p className="mt-4 text-lg leading-snug text-pretty max-lg:order-2">
            {m['landing.hero.subheadline']()}
          </p>
          <Link
            href={`/play/${DEFAULT_CLIP.id}`}
            className={cn(buttonVariants(), BIG, 'mt-4 max-lg:order-1')}
            onClick={() => {
              // Take the lines along only if the visitor played with them.
              if (turn) saveRewrites(DEFAULT_CLIP, written);
            }}
          >
            <Mic />
            {m['landing.hero.cta']()}
          </Link>
        </div>
      </div>
    </section>
  );
}
