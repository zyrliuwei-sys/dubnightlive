import { createFileRoute } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { pageHead, withAppName } from '@/lib/page-head';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { BlogCard } from '@/components/blog-card';
import { BIG, PageShell } from '@/components/page-shell';
import { buttonVariants } from '@/components/ui/button';
import { formatPostDate } from '@/content/posts';
import { getBlogPostsFn, getGuestPostsOpenFn } from '@/content/posts/server';

export const Route = createFileRoute('/blog/')({
  loader: async () => {
    const locale = getLocale();
    const [posts, guestPostsOpen] = await Promise.all([
      getBlogPostsFn({ data: { locale } }),
      getGuestPostsOpenFn(),
    ]);
    return { locale, posts, guestPostsOpen };
  },
  head: ({ loaderData }) => {
    // An empty list has nothing to offer a searcher yet.
    return pageHead({
      path: '/blog',
      title: withAppName(m['blog.title']()),
      description: m['blog.description'](),
      index: !!loaderData?.posts.length,
    });
  },
  component: BlogPage,
});

function BlogPage() {
  const { locale, posts, guestPostsOpen } = Route.useLoaderData();

  return (
    <PageShell>
      <Header />
      <main className="page-x flex-1 py-16 sm:py-24">
        <div className="max-w-6xl">
          <div className="mb-16">
            <h1 className="font-display text-4xl leading-[1.04] sm:text-6xl">
              {m['blog.title']()}
            </h1>
            <p className="text-muted-foreground mt-5 max-w-lg">
              {m['blog.description']()}
            </p>
            {guestPostsOpen && (
              <Link
                href="/guest-post"
                className="text-muted-foreground hover:text-foreground mt-4 inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
              >
                {m['blog.write_for_us']()}
                <ArrowRight className="size-3.5" />
              </Link>
            )}
          </div>
          {posts.length === 0 ? (
            <>
              <p className="text-lg">{m['blog.no_posts']()}</p>
              <Link
                href="/#clips"
                className={cn(buttonVariants(), BIG, 'mt-6')}
              >
                {m['dub.mictest.play']()}
              </Link>
            </>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <BlogCard
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                  title={post.title}
                  description={post.description}
                  image={post.image}
                  date={formatPostDate(post.createdAt, locale)}
                  authorName={post.authorName}
                  authorImage={post.authorImage}
                  badge={post.sponsored ? m['blog.sponsored']() : undefined}
                />
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </PageShell>
  );
}
