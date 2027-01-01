import { envConfigs } from '@/config';

const NOINDEX = { name: 'robots', content: 'noindex, follow' };

/** `Title | App name`, for pages whose own title doesn't say where they are. */
export const withAppName = (title: string) =>
  `${title} | ${envConfigs.app_name}`;

/** Sign-in and account pages: a title for the tab, nothing for search. */
export const privateHead = (title: string) => ({
  meta: [{ title: withAppName(title) }, NOINDEX],
});

/** Title, description, canonical URL and share card for a public page. */
export function pageHead(page: {
  path: string;
  title: string;
  description: string;
  /** Site-relative image; defaults to the generic share card. */
  image?: string;
  /** Structured data, from our own copy only (never user input). */
  jsonLd?: object[];
  /** False keeps the page out of search results, e.g. while it is empty. */
  index?: boolean;
}) {
  const url = `${envConfigs.app_url}${page.path}`;
  const image = `${envConfigs.app_url}${page.image ?? '/imgs/share-card.jpg'}`;
  return {
    meta: [
      { title: page.title },
      { name: 'description', content: page.description },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: envConfigs.app_name },
      { property: 'og:title', content: page.title },
      { property: 'og:description', content: page.description },
      { property: 'og:url', content: url },
      { property: 'og:image', content: image },
      { name: 'twitter:card', content: 'summary_large_image' },
      ...(page.index === false ? [NOINDEX] : []),
    ],
    links: [{ rel: 'canonical', href: url }],
    scripts: page.jsonLd?.map((data) => ({
      type: 'application/ld+json',
      children: JSON.stringify(data).replaceAll('<', '\\u003c'),
    })),
  };
}
