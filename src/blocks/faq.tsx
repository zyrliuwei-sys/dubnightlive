import { tDynamic } from '@/core/i18n/dynamic';
import { m } from '@/paraglide/messages.js';
import { TITLE } from '@/components/page-shell';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

export const HOME_FAQ = [
  'dub_night',
  'free',
  'solo',
  'need',
  'friend',
  'online_rooms',
  'length',
  'script',
  'phone',
  'voice',
  'download',
  'no_steam',
  'affiliation',
] as const;
export const COMPARE_FAQ = [
  'original_free',
  'together',
  'phone',
  'voice',
  'original_clips',
] as const;

type FaqKey = (typeof HOME_FAQ)[number] | (typeof COMPARE_FAQ)[number];

export function FAQ({ keys = HOME_FAQ }: { keys?: readonly FaqKey[] }) {
  return (
    <section
      id="faq"
      className="page-x border-foreground scroll-mt-16 border-t-2 py-20 sm:py-28"
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)] lg:gap-16">
        <h2 className={TITLE}>{m['landing.faq.title']()}</h2>
        <Accordion className="w-full" multiple>
          {keys.map((key) => (
            <AccordionItem key={key} value={key}>
              <AccordionTrigger className="cursor-pointer rounded-none py-5 text-left text-xl font-bold tracking-[-0.02em] hover:no-underline">
                {tDynamic(`landing.faq.${key}.question`)}
              </AccordionTrigger>
              <AccordionContent
                hiddenUntilFound
                className="max-w-prose pb-6 text-lg leading-relaxed"
              >
                {tDynamic(`landing.faq.${key}.answer`)}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
