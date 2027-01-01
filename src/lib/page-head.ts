import { envConfigs } from '@/config';

/** Title, description, canonical URL and share card for a public page. */
export function pageHead(page: {
  path: string;
  title: string;
  description: string;
  /** Site-relative image; defaults to the generic share card. */
  image?: string;
  /** Structured data, from our own copy only (never user input). */
  jsonLd?: object[];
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
    ],
    links: [{ rel: 'canonical', href: url }],
    scripts: page.jsonLd?.map((data) => ({
      type: 'application/ld+json',
      children: JSON.stringify(data).replaceAll('<', '\\u003c'),
    })),
  };
}
