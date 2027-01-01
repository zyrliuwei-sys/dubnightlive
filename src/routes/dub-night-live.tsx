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
import { buttonVariants } from '@/components/ui/button';

const OFFICIAL_DEMO = 'https://dubnightlive.com/demo/';
const OFFICIAL_STEAM =
  'https://store.steampowered.com/app/5099290/Dub_Night_Live/';
const BIG = 'h-12 rounded-xl px-5 text-base font-semibold';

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
    <div className="bg-background text-foreground flex min-h-dvh flex-col">
      <Header />
      <main>
        <section className="px-4 pt-8 sm:px-6 sm:pt-14 lg:px-10">
          <div className="mx-auto max-w-[84rem]">
            <h1 className="font-display text-4xl leading-[1.02] font-extrabold tracking-[-0.02em] text-balance sm:text-6xl lg:text-8xl">
              {m['dub.compare.headline']()}
            </h1>
            <p className="mt-7 max-w-[40rem] text-xl font-medium">
              {m['dub.compare.disclaimer']()}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href={`/play/${DEFAULT_CLIP.id}`}
                className={cn(buttonVariants(), BIG)}
              >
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
            <p className="text-muted-foreground mt-6 max-w-prose text-lg">
              {m['dub.compare.invited']()}
            </p>
          </div>
        </section>
        <section className="px-4 py-20 sm:px-6 sm:py-28 lg:px-10">
          <div className="mx-auto max-w-[84rem]">
            <h2 className="font-display text-3xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl">
              {m['dub.compare.table_title']()}
            </h2>
            <table className="mt-8 w-full table-fixed text-left text-sm sm:text-lg">
              <thead>
                <tr>
                  <td className="w-[26%]" />
                  <th
                    scope="col"
                    className="bg-secondary rounded-t-xl px-3 py-4 sm:px-5"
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
                  <tr key={name} className="align-top">
                    <th
                      scope="row"
                      className="text-muted-foreground py-4 pr-3 font-normal"
                    >
                      {name}
                    </th>
                    <td className="bg-secondary px-3 py-4 font-medium sm:px-5">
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
        <section className="px-4 sm:px-6 lg:px-10">
          <div className="mx-auto max-w-[84rem]">
            <h2 className="font-display mb-8 text-3xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl">
              {m['dub.compare.try_title']()}
            </h2>
            <div className="max-w-5xl">
              <ExamplePlayer clip={DEFAULT_CLIP} />
            </div>
          </div>
        </section>
        <section className="px-4 pt-20 sm:px-6 sm:pt-28 lg:px-10">
          <div className="mx-auto max-w-[84rem]">
            <h2 className="font-display text-3xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl">
              {m['dub.compare.pick_title']()}
            </h2>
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
                <div key={title}>
                  <h3 className="font-display text-xl font-bold font-stretch-125% sm:text-2xl">
                    {title}
                  </h3>
                  <p className="text-muted-foreground mt-3 max-w-[38rem] text-lg leading-relaxed">
                    {body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
        <FAQ keys={COMPARE_FAQ} />
      </main>
      <Footer />
    </div>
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
