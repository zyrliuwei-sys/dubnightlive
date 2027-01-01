import { createFileRoute } from '@tanstack/react-router';
import { CLIPS, DEFAULT_CLIP } from '@/features/dubbing/clips';
import { ExternalLink } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { pageHead } from '@/lib/page-head';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { ExamplePlayer } from '@/blocks/dubbing/example-player';
import { COMPARE_FAQ, FAQ } from '@/blocks/faq';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { COMPARE_ANSWERS, QuickAnswers } from '@/blocks/quick-answers';
import { BIG, PageShell, TITLE } from '@/components/page-shell';
import { buttonVariants } from '@/components/ui/button';

const OFFICIAL_DEMO = 'https://dubnightlive.com/demo/';
const OFFICIAL_STEAM =
  'https://store.steampowered.com/app/5099290/Dub_Night_Live/';

function ComparePage() {
  const rows = [
    [
      m['dub.compare.row_players'](),
      m['dub.compare.players_ours'](),
      m['dub.compare.players_official'](),
    ],
    [
      m['dub.compare.row_online'](),
      m['dub.compare.online_ours'](),
      m['dub.compare.online_official'](),
    ],
    [
      m['dub.compare.row_where'](),
      m['dub.compare.where_ours'](),
      m['dub.compare.where_official'](),
    ],
    [
      m['dub.compare.row_price'](),
      m['dub.compare.price_ours'](),
      m['dub.compare.price_official'](),
    ],
    [
      m['dub.compare.row_clips'](),
      m['dub.compare.clips_ours']({ count: CLIPS.length }),
      m['dub.compare.clips_official'](),
    ],
  ];
  return (
    <PageShell>
      <Header />
      <main>
        <section className="pt-10 pb-16 sm:pt-14 sm:pb-24">
          <div className="page-x">
            <h1 className="font-display max-w-[76rem] text-4xl leading-none text-balance sm:text-6xl lg:text-7xl">
              {m['dub.compare.headline']()}
            </h1>
            <p className="mt-7 max-w-[42rem] text-xl font-bold">
              {m['dub.compare.disclaimer']()}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/#play" className={cn(buttonVariants(), BIG)}>
                {m['dub.compare.try']()}
              </Link>
              {(
                [
                  [OFFICIAL_DEMO, m['dub.compare.demo']()],
                  [OFFICIAL_STEAM, m['dub.compare.steam']()],
                ] as const
              ).map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ variant: 'outline' }), BIG)}
                >
                  {label}
                  <ExternalLink />
                </a>
              ))}
            </div>
            <p className="mt-6 max-w-prose text-lg">
              {m['dub.compare.invited']()}
            </p>
          </div>
        </section>
        <section className="page-x border-foreground border-t-2 py-20 sm:py-28">
          <div>
            <h2 className={TITLE}>{m['dub.compare.table_title']()}</h2>
            <table className="mt-8 w-full table-fixed text-left text-sm sm:text-lg">
              <thead>
                <tr>
                  <td className="w-[26%]" />
                  <th
                    scope="col"
                    className="text-ink bg-[var(--mark)] px-3 py-4 sm:px-5"
                  >
                    {m['dub.compare.col_ours']()}
                  </th>
                  <th scope="col" className="px-3 py-4 sm:px-5">
                    {m['dub.compare.col_official']()}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map(([name, ours, official]) => (
                  <tr key={name} className="border-t align-top">
                    <th
                      scope="row"
                      className="text-muted-foreground py-4 pr-3 font-normal"
                    >
                      {name}
                    </th>
                    <td className="text-ink bg-[var(--mark)] px-3 py-4 font-bold sm:px-5">
                      {ours}
                    </td>
                    <td className="px-3 py-4 sm:px-5">{official}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-muted-foreground mt-5 text-sm">
              {m['dub.compare.checked']()}
            </p>
          </div>
        </section>
        <section className="border-foreground border-t-2 py-20 sm:py-28">
          <div className="page-x">
            <h2 className="font-display mb-8 text-3xl leading-none text-balance sm:text-5xl">
              {m['dub.compare.try_title']()}
            </h2>
            <div className="max-w-5xl">
              <ExamplePlayer clip={DEFAULT_CLIP} />
            </div>
          </div>
        </section>
        <section className="page-x border-foreground border-t-2 py-20 sm:py-28">
          <div>
            <h2 className={TITLE}>{m['dub.compare.pick_title']()}</h2>
            <div className="mt-8 grid gap-x-16 gap-y-8 lg:grid-cols-2">
              {(
                [
                  [
                    m['dub.compare.pick_ours.title'](),
                    m['dub.compare.pick_ours.body'](),
                  ],
                  [
                    m['dub.compare.pick_official.title'](),
                    m['dub.compare.pick_official.body'](),
                  ],
                ] as const
              ).map(([title, body]) => (
                <div key={title} className="border-t-2 pt-5">
                  <h3 className="font-display text-xl sm:text-2xl">{title}</h3>
                  <p className="text-muted-foreground mt-3 max-w-[38rem] text-lg leading-relaxed">
                    {body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <QuickAnswers
          title={m['dub.compare.answers_title']()}
          keys={COMPARE_ANSWERS}
        />
        <FAQ keys={COMPARE_FAQ} />
      </main>
      <Footer />
    </PageShell>
  );
}

export const Route = createFileRoute('/dub-night-live')({
  head: () =>
    pageHead({
      path: '/dub-night-live',
      title: m['dub.compare.title'](),
      description: m['dub.compare.description'](),
    }),
  component: ComparePage,
});
