import type { ComponentType } from 'react';
import { notFound, useLoaderData } from '@tanstack/react-router';

import { pageHead, withAppName } from '@/lib/page-head';
import { m } from '@/paraglide/messages.js';
import { baseLocale, getLocale } from '@/paraglide/runtime.js';

type PageMeta = {
  title: string;
  description: string;
  updated_at: string;
};

type PageModule = {
  default: ComponentType;
  meta: PageMeta;
};

// Eagerly bundle the static content pages (small legal/info MDX files).
// Keys are absolute from the project root.
const pages = import.meta.glob<PageModule>('/src/content/pages/*.mdx', {
  eager: true,
});

function loadPage(slug: string, locale: string): PageModule | null {
  return (
    pages[`/src/content/pages/${slug}.${locale}.mdx`] ??
    pages[`/src/content/pages/${slug}.${baseLocale}.mdx`] ??
    null
  );
}

type LoaderData = { meta: PageMeta; slug: string; locale: string };

// Shared route options for static MDX pages. Each page gets its own
// explicit route file (e.g. privacy-policy.tsx) so static segments
// always outrank dynamic ones — add a new page by creating the MDX
// content plus a thin route file using this factory.
export function staticPageRouteOptions(slug: string) {
  return {
    loader: (): LoaderData => {
      const locale = getLocale();
      const page = loadPage(slug, locale);
      if (!page) throw notFound();
      return { meta: page.meta, slug, locale };
    },
    head: ({ loaderData }: { loaderData?: LoaderData }) => {
      if (!loaderData) return {};
      const { meta } = loaderData;
      return pageHead({
        path: `/${slug}`,
        title: withAppName(meta.title),
        description: meta.description,
      });
    },
    component: StaticPage,
  };
}

function StaticPage() {
  const { meta, slug, locale } = useLoaderData({
    strict: false,
  }) as LoaderData;

  const page = loadPage(slug, locale)!;
  const Content = page.default;

  return (
    <article>
      <header className="page-x border-foreground border-b-2 pt-10 pb-12 sm:pt-16 sm:pb-20">
        <h1 className="font-display text-4xl leading-none sm:text-6xl">
          {meta.title}
        </h1>
        <p className="mt-5 max-w-[44rem] text-lg sm:text-xl">
          {meta.description}
        </p>
        <p className="mt-3 text-base">
          {m['common.pages.last_updated']()}: {meta.updated_at}
        </p>
      </header>
      <div className="page-x pt-4 pb-20 sm:pb-28">
        <div className="max-w-[46rem] text-lg leading-8">
          <Content />
        </div>
      </div>
    </article>
  );
}
