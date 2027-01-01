import { ArrowRight } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { buttonVariants } from '@/components/ui/button';

/** Which game this is, and where recordings go. */
export function GoodToKnow() {
  return (
    <section className="px-4 pt-20 sm:px-6 sm:pt-28 lg:px-10">
      <div className="mx-auto grid max-w-[84rem] gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="bg-secondary rounded-xl p-6 sm:p-10">
          <h2 className="font-display text-2xl leading-tight font-extrabold tracking-tight sm:text-4xl">
            {m['dub.steam.title']()}
          </h2>
          <p className="mt-5 max-w-[42rem] text-lg leading-relaxed">
            {m['dub.steam.body']()}
          </p>
          <p className="mt-4 max-w-[42rem] text-lg leading-relaxed">
            {m['dub.steam.stay']()}
          </p>
          <Link
            href="/dub-night-live"
            className={cn(
              buttonVariants({ variant: 'outline' }),
              'mt-7 h-12 rounded-xl px-5 text-base font-semibold'
            )}
          >
            {m['dub.steam.link']()}
            <ArrowRight />
          </Link>
        </div>
        <div className="bg-primary text-primary-foreground rounded-xl p-6 sm:p-10">
          <h2 className="font-display text-2xl leading-tight font-extrabold tracking-tight text-balance sm:text-4xl">
            {m['dub.private.title']()}
          </h2>
          <p className="mt-5 text-lg leading-relaxed">
            {m['dub.private.body']()}
          </p>
        </div>
      </div>
    </section>
  );
}
