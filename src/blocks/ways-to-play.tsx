import { tDynamic } from '@/core/i18n/dynamic';
import { m } from '@/paraglide/messages.js';
import { TITLE } from '@/components/page-shell';

const WAYS = ['solo', 'pair', 'room'] as const;

/** Who is in it tonight: a cue, then the lines. */
export function WaysToPlay() {
  return (
    <section className="page-x border-foreground border-t-2 py-20 sm:py-28">
      <h2 className={TITLE}>{m['dub.ways.title']()}</h2>
      <dl className="mt-10 grid gap-x-12 gap-y-10 sm:mt-14 lg:grid-cols-3">
        {WAYS.map((way) => (
          <div key={way} className="border-foreground border-t-2 pt-6">
            <dt className="text-xl font-bold uppercase sm:text-2xl">
              {tDynamic(`dub.ways.${way}.title`)}
            </dt>
            <dd className="mt-3 max-w-[38rem] text-lg leading-relaxed">
              {tDynamic(`dub.ways.${way}.body`)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
