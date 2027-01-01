import { tDynamic } from '@/core/i18n/dynamic';
import { m } from '@/paraglide/messages.js';

const TIPS = [
  'headphones',
  'strip',
  'voice',
  'gaps',
  'ending',
  'sync',
] as const;

export function Tips() {
  return (
    <section
      id="tips"
      className="bg-card scroll-mt-16 px-4 py-20 sm:px-6 sm:py-28 lg:px-10"
    >
      <div className="mx-auto max-w-[84rem]">
        <h2 className="font-display text-3xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl">
          {m['dub.tips.title']()}
        </h2>
        <dl className="mt-10 grid gap-x-16 gap-y-10 sm:mt-14 sm:grid-cols-2">
          {TIPS.map((tip) => (
            <div key={tip}>
              <dt className="font-display text-xl leading-tight font-bold sm:text-2xl">
                {tDynamic(`dub.tips.${tip}.title`)}
              </dt>
              <dd className="text-muted-foreground mt-2 max-w-[34rem] text-lg leading-relaxed">
                {tDynamic(`dub.tips.${tip}.body`)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
