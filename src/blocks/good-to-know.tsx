import { ArrowRight } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { BIG } from '@/components/page-shell';
import { buttonVariants } from '@/components/ui/button';

/** Which game this is, and where recordings go. */
export function GoodToKnow() {
  const title = 'font-display text-3xl leading-none text-balance sm:text-4xl';
  return (
    <section className="border-foreground grid border-t-2 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="page-x py-16 sm:py-24 lg:pr-16">
        <h2 className={title}>{m['dub.steam.title']()}</h2>
        <p className="mt-5 max-w-[42rem] text-lg leading-relaxed">
          {m['dub.steam.body']()}
        </p>
        <p className="mt-4 max-w-[42rem] text-lg leading-relaxed">
          {m['dub.steam.stay']()}
        </p>
        <Link
          href="/dub-night-live"
          className={cn(buttonVariants({ variant: 'outline' }), BIG, 'mt-7')}
        >
          {m['dub.steam.link']()}
          <ArrowRight />
        </Link>
      </div>
      <div className="page-x border-foreground py-16 max-lg:border-t-2 sm:py-24 lg:border-l-2 lg:pl-16">
        <h2 className={title}>{m['dub.private.title']()}</h2>
        <p className="mt-5 max-w-[42rem] text-lg leading-relaxed">
          {m['dub.private.body']()}
        </p>
      </div>
    </section>
  );
}
