import { getRouteApi } from '@tanstack/react-router';

import { openCookieSettings } from '@/lib/cookie-consent';
import { m } from '@/paraglide/messages.js';
import { FooterBadgeList } from '@/components/footer-badge-list';
import { SiteFooter, type FooterColumn } from '@/components/site-footer';

const rootRoute = getRouteApi('__root__');

export function Footer() {
  const cookieConsentEnabled =
    !!rootRoute.useLoaderData()?.cookieConsentEnabled;
  const columns: FooterColumn[] = [
    {
      title: m['landing.footer.play'](),
      links: [
        { label: m['landing.footer.clips'](), href: '/#clips' },
        { label: m['landing.footer.own'](), href: '/your-video' },
        { label: m['landing.footer.how'](), href: '/#how-it-works' },
        { label: m['landing.footer.mic_test'](), href: '/mic-test' },
      ],
    },
    {
      title: m['landing.footer.help'](),
      links: [
        { label: m['landing.footer.faq'](), href: '/#faq' },
        { label: m['landing.footer.compare'](), href: '/dub-night-live' },
        {
          label: m['landing.footer.contact'](),
          href: `mailto:${m['common.support.email']()}`,
        },
        { label: m['settings.tickets.title'](), href: '/settings/tickets' },
      ],
    },
    {
      title: m['landing.footer.legal'](),
      links: [
        { label: m['landing.footer.privacy'](), href: '/privacy-policy' },
        { label: m['landing.footer.terms'](), href: '/terms-of-service' },
        ...(cookieConsentEnabled
          ? [
              {
                label: m['landing.footer.cookie_settings'](),
                onClick: openCookieSettings,
              },
            ]
          : []),
      ],
    },
  ];

  return (
    <SiteFooter
      columns={columns}
      notice={m['landing.footer.independent']()}
      badges={<FooterBadgeList className="mt-10" />}
    />
  );
}
