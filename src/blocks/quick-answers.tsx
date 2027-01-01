import { ArrowRight } from 'lucide-react';

import { tDynamic } from '@/core/i18n/dynamic';
import { Link } from '@/core/i18n/navigation';
import { m } from '@/paraglide/messages.js';
import { TITLE } from '@/components/page-shell';

/** `landing.faq.<key>`: on phones, for free, and which game this is. */
export const HOME_ANSWERS = ['phone', 'free', 'affiliation'] as const;
/** The same three questions, asked by someone choosing between the games. */
export const COMPARE_ANSWERS = [
  'compare_phone',
  'compare_free',
  'compare_related',
] as const;

/** The questions people arrive with, answered in the open. */
export function QuickAnswers({
  title,
  keys,
  compareLink = false,
}: {
  title: string;
  keys: typeof HOME_ANSWERS | typeof COMPARE_ANSWERS;
  /** Point readers who want the other game to the comparison page. */
  compareLink?: boolean;
}) {
  return (
    <section className="page-x border-foreground border-t-2 py-20 sm:py-28">
      <h2 className={TITLE}>{title}</h2>
      <div className="mt-10 sm:mt-14">
        {keys.map((key) => (
          <div
            key={key}
            className="border-foreground grid gap-x-16 gap-y-3 border-t-2 py-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]"
          >
            <h3 className="font-display text-2xl leading-tight text-balance sm:text-3xl">
              {tDynamic(`landing.faq.${key}.question`)}
            </h3>
            <p className="max-w-[44rem] text-lg leading-relaxed">
              {tDynamic(`landing.faq.${key}.answer`)}
            </p>
          </div>
        ))}
      </div>
      {compareLink && (
        <Link
          href="/dub-night-live"
          className="inline-flex min-h-11 items-center gap-2 text-lg font-bold underline underline-offset-4"
        >
          {m['dub.steam.link']()}
          <ArrowRight className="size-5" />
        </Link>
      )}
    </section>
  );
}
