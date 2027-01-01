import { tDynamic } from '@/core/i18n/dynamic';
import { m } from '@/paraglide/messages.js';
import { TITLE } from '@/components/page-shell';

const ROUNDS = ['warm', 'swap', 'rewrite', 'final'] as const;

/** A plan for the evening, in order. */
export function Rounds() {
  return (
    <section className="page-x border-foreground border-t-2 py-20 sm:py-28">
      <h2 className={TITLE}>{m['dub.rounds.title']()}</h2>
      <p className="mt-6 max-w-[42rem] text-lg leading-relaxed">
        {m['dub.rounds.intro']()}
      </p>
      <ol className="mt-12 grid gap-x-16 gap-y-12 sm:grid-cols-2">
        {ROUNDS.map((round) => (
          <li key={round} className="border-foreground border-t-2 pt-6">
            <h3 className="font-display text-3xl leading-none sm:text-4xl">
              {tDynamic(`dub.rounds.${round}.title`)}
            </h3>
            <p className="mt-4 max-w-[38rem] text-lg leading-relaxed">
              {tDynamic(`dub.rounds.${round}.body`)}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
