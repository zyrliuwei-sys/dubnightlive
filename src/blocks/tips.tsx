import { tDynamic } from '@/core/i18n/dynamic';
import { m } from '@/paraglide/messages.js';
import { TITLE } from '@/components/page-shell';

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
      className="page-x border-foreground scroll-mt-16 border-t-2 py-20 sm:py-28"
    >
      <h2 className={TITLE}>{m['dub.tips.title']()}</h2>
      <dl className="mt-10 grid gap-x-12 gap-y-12 sm:mt-14 sm:grid-cols-2 lg:grid-cols-3">
        {TIPS.map((tip) => (
          <div key={tip}>
            <dt className="text-xl leading-tight font-bold tracking-[-0.03em] sm:text-2xl">
              {tDynamic(`dub.tips.${tip}.title`)}
            </dt>
            <dd className="mt-2 max-w-[38rem] text-lg leading-relaxed">
              {tDynamic(`dub.tips.${tip}.body`)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
