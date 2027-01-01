import { createFileRoute } from '@tanstack/react-router';

import { pageHead, withAppName } from '@/lib/page-head';
import { m } from '@/paraglide/messages.js';
import { Footer } from '@/blocks/footer';
import { GuestPostLanding } from '@/blocks/guest-post';
import { Header } from '@/blocks/header';
import { PageShell } from '@/components/page-shell';
import { getGuestPostsOpenFn } from '@/content/posts/server';

export const Route = createFileRoute('/guest-post')({
  loader: async () => ({ open: await getGuestPostsOpenFn() }),
  head: ({ loaderData }) =>
    pageHead({
      path: '/guest-post',
      title: withAppName(m['guest_posts.landing.title']()),
      description: m['guest_posts.landing.description'](),
      index: !!loaderData?.open,
    }),
  component: GuestPostPage,
});

function GuestPostPage() {
  return (
    <PageShell>
      <Header />
      <main className="page-x flex-1">
        <GuestPostLanding />
      </main>
      <Footer />
    </PageShell>
  );
}
