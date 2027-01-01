import { m } from '@/paraglide/messages.js';
import { SiteHeader } from '@/components/site-header';

export function Header() {
  const navLinks = [
    { href: '/#clips', label: m['landing.nav.clips']() },
    { href: '/#how-it-works', label: m['landing.nav.how']() },
    { href: '/mic-test', label: m['landing.nav.mic']() },
  ];

  // Playing needs no account, so visitors are never nudged to make one.
  return <SiteHeader navLinks={navLinks} guestAction={false} />;
}
