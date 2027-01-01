import { DEFAULT_CLIP } from '@/features/dubbing/clips';
import { Mic } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { ExamplePlayer } from '@/blocks/dubbing/example-player';
import { PacedText } from '@/components/paced-text';
import { buttonVariants } from '@/components/ui/button';

export function Hero() {
  return (
    <section className="px-4 pt-5 sm:px-6 lg:px-10 lg:pt-8">
      <div className="@container mx-auto flex max-w-[84rem] flex-col lg:grid lg:grid-cols-[auto_minmax(17rem,1fr)] lg:gap-x-12">
        <h1 className="font-display text-[clamp(2.1rem,10.6cqi,4.5rem)] leading-[1.02] font-extrabold tracking-[-0.02em] lg:col-span-2 lg:text-[min(8.35cqi,7.2rem)] lg:leading-[0.95]">
          <PacedText
            text={m['landing.hero.headline']()}
            widths={[75, 75, 125, 150, 115, 75, 75, 126]}
            breakAfter={4}
            className="spoken"
          />
        </h1>
        <div className="mt-4 lg:col-start-2 lg:row-start-2 lg:mt-9 lg:self-end">
          <p className="text-muted-foreground max-w-[34rem] text-base leading-relaxed text-pretty sm:text-lg lg:text-xl">
            {m['landing.hero.subheadline']()}
          </p>
        </div>
        {/* Sized by what is left of the window, so the button stays in view. */}
        <div className="mt-5 min-w-0 lg:row-span-2 lg:row-start-2 lg:mt-9 lg:w-[clamp(34rem,calc((100dvh-28rem)*16/9),54rem)]">
          <ExamplePlayer clip={DEFAULT_CLIP} />
        </div>
        <div className="mt-5 lg:col-start-2 lg:row-start-3 lg:mt-7">
          <Link
            href={`/play/${DEFAULT_CLIP.id}`}
            className={cn(
              buttonVariants(),
              'h-14 w-full rounded-xl px-7 text-lg font-semibold sm:w-auto [&_svg]:size-5!'
            )}
          >
            <Mic />
            {m['landing.hero.cta']()}
          </Link>
        </div>
      </div>
    </section>
  );
}
