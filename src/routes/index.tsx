import { createFileRoute } from '@tanstack/react-router';

import { tDynamic } from '@/core/i18n/dynamic';
import { envConfigs } from '@/config';
import { pageHead } from '@/lib/page-head';
import { m } from '@/paraglide/messages.js';
import { About } from '@/blocks/about';
import { BeforeAfter } from '@/blocks/before-after';
import { Closing } from '@/blocks/closing';
import { ClipLibrary } from '@/blocks/dubbing/clip-library';
import { FAQ, HOME_FAQ } from '@/blocks/faq';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { Hero } from '@/blocks/hero';
import { HowItWorks } from '@/blocks/how-it-works';
import { HOME_ANSWERS, QuickAnswers } from '@/blocks/quick-answers';
import { Rounds } from '@/blocks/rounds';
import { Tips } from '@/blocks/tips';
import { WaysToPlay } from '@/blocks/ways-to-play';
import { PageShell } from '@/components/page-shell';

function HomePage() {
  return (
    <PageShell>
      <Header />
      <main>
        <Hero />
        <ClipLibrary />
        <HowItWorks />
        <QuickAnswers
          title={m['dub.answers.title']()}
          keys={HOME_ANSWERS}
          compareLink
        />
        <BeforeAfter />
        <About />
        <WaysToPlay />
        <Rounds />
        <Tips />
        <FAQ />
        <Closing />
      </main>
      <Footer />
    </PageShell>
  );
}

/** Describes the site to search engines with the same words visitors read. */
const homeJsonLd = () => [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: envConfigs.app_name,
    url: `${envConfigs.app_url}/`,
    description: m['landing.meta.description'](),
    applicationCategory: 'GameApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [...HOME_ANSWERS, ...HOME_FAQ].map((key) => ({
      '@type': 'Question',
      name: tDynamic(`landing.faq.${key}.question`),
      acceptedAnswer: {
        '@type': 'Answer',
        text: tDynamic(`landing.faq.${key}.answer`),
      },
    })),
  },
];

export const Route = createFileRoute('/')({
  head: () =>
    pageHead({
      path: '/',
      title: m['landing.meta.title'](),
      description: m['landing.meta.description'](),
      jsonLd: homeJsonLd(),
    }),
  component: HomePage,
});
