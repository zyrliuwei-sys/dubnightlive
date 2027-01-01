import { tDynamic } from '@/core/i18n/dynamic';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';

/** Three moves laid out like cues on a strip: each starts after the last. */
const STEPS = [
  { id: 'pick', bar: 'bg-[var(--role-a)]', at: '' },
  { id: 'record', bar: 'bg-[var(--role-b)]', at: 'lg:ml-[24%]' },
  { id: 'watch', bar: 'bg-[var(--role-a)]', at: 'lg:ml-[48%]' },
] as const;

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="bg-card scroll-mt-16 px-4 py-20 sm:px-6 sm:py-28 lg:px-10"
    >
      <div className="mx-auto max-w-[84rem]">
        <h2 className="font-display max-w-4xl text-3xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl">
          {m['dub.how.title']()}
        </h2>
        <ol className="mt-10 space-y-8 sm:mt-14 lg:space-y-6">
          {STEPS.map((step) => (
            <li key={step.id} className={cn('lg:w-[52%]', step.at)}>
              <h3
                className={cn(
                  'font-display rounded-md px-4 py-3 text-xl leading-tight font-bold text-[var(--role-ink)] font-stretch-125% sm:text-2xl',
                  step.bar
                )}
              >
                {tDynamic(`dub.how.${step.id}.title`)}
              </h3>
              <p className="text-muted-foreground mt-3 max-w-[38rem] px-4 text-lg leading-relaxed">
                {tDynamic(`dub.how.${step.id}.body`)}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
