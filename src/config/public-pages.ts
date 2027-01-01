import { CLIPS } from '@/features/dubbing/clips';

/** Every indexable static page. Feeds sitemap.xml, llms.txt, llms-full.txt. */
export const PUBLIC_PAGES: {
  path: string;
  title: string;
  description: string;
}[] = [
  {
    path: '',
    title: 'Home',
    description:
      'Dub Night Live in the browser: a free dubbing game for one or two voices',
  },
  ...CLIPS.map((clip) => ({
    path: `/play/${clip.id}`,
    title: `Play: ${clip.title}`,
    description: clip.tagline,
  })),
  {
    path: '/your-video',
    title: 'Dub your own video',
    description:
      'Record a voice-over for a video of up to 2 minutes, without uploading it',
  },
  {
    path: '/dub-night-live',
    title: 'Dub Night Live alternative',
    description:
      'How this independent game differs from Dub Night Live, with official links',
  },
  {
    path: '/mic-test',
    title: 'Mic test',
    description: 'Check whether the browser can hear you',
  },
  {
    path: '/privacy-policy',
    title: 'Privacy Policy',
    description: 'What stays on the device and what an invite uploads',
  },
  {
    path: '/terms-of-service',
    title: 'Terms of Service',
    description: 'Rules for using the site and the scenes',
  },
];
