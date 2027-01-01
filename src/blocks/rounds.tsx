import { tDynamic } from '@/core/i18n/dynamic';
import { m } from '@/paraglide/messages.js';

const ROUNDS = [
  { id: 'warm', stretch: '70%' },
  { id: 'swap', stretch: '95%' },
  { id: 'rewrite', stretch: '120%' },
  { id: 'final', stretch: '150%' },
] as const;

/** A plan for the evening. The names get wider as the night goes on. */
export function Rounds() {
  return (
    <section className="px-4 pb-20 sm:px-6 sm:pb-28 lg:px-10">
      <div className="mx-auto max-w-[84rem]">
        <h2 className="font-display text-3xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl">
          {m['dub.rounds.title']()}
        </h2>
        <p className="text-muted-foreground mt-4 max-w-[40rem] text-lg leading-relaxed">
          {m['dub.rounds.intro']()}
        </p>
        <ol className="mt-10 space-y-9 sm:mt-14 sm:space-y-12">
          {ROUNDS.map((round) => (
            <li
              key={round.id}
              className="grid gap-2 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-baseline lg:gap-12"
            >
              <h3
                className="font-display text-3xl leading-none font-extrabold sm:text-5xl"
                style={{ fontStretch: round.stretch }}
              >
                {tDynamic(`dub.rounds.${round.id}.title`)}
              </h3>
              <p className="text-muted-foreground max-w-[36rem] text-lg leading-relaxed">
                {tDynamic(`dub.rounds.${round.id}.body`)}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
