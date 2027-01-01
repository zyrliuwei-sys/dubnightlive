import { tDynamic } from '@/core/i18n/dynamic';
import { m } from '@/paraglide/messages.js';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

export const HOME_FAQ = [
  'free',
  'official_online',
  'need',
  'friend',
  'online_rooms',
  'length',
  'script',
  'phone',
  'voice',
  'download',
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
      className="scroll-mt-16 px-4 py-20 sm:px-6 sm:py-28 lg:px-10"
    >
      <div className="mx-auto grid max-w-[84rem] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)] lg:gap-16">
        <h2 className="font-display text-3xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl">
          {m['landing.faq.title']()}
        </h2>
        <Accordion className="w-full" multiple>
          {keys.map((key) => (
            <AccordionItem key={key} value={key}>
              <AccordionTrigger className="cursor-pointer py-5 text-left text-lg font-semibold hover:no-underline">
                {tDynamic(`landing.faq.${key}.question`)}
              </AccordionTrigger>
              <AccordionContent
                hiddenUntilFound
                className="text-muted-foreground max-w-prose pb-5 text-base leading-relaxed"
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
