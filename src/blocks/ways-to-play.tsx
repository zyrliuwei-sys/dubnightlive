import { tDynamic } from '@/core/i18n/dynamic';
import { m } from '@/paraglide/messages.js';
import { TITLE } from '@/components/page-shell';

const WAYS = ['solo', 'pair', 'room'] as const;

/** Who is in it tonight, laid out like dialogue: a cue, then the lines. */
export function WaysToPlay() {
  return (
    <section className="page-x border-foreground border-t-2 py-20 sm:py-28">
      <h2 className={TITLE}>{m['dub.ways.title']()}</h2>
      <dl className="mx-auto mt-12 max-w-[46rem] space-y-10 sm:mt-16">
        {WAYS.map((way) => (
          <div key={way}>
            <dt className="text-center text-xl font-bold uppercase sm:text-2xl">
              {tDynamic(`dub.ways.${way}.title`)}
            </dt>
            <dd className="mt-2 text-lg leading-relaxed sm:px-10">
              {tDynamic(`dub.ways.${way}.body`)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
