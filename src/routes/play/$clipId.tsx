import { createFileRoute, notFound } from '@tanstack/react-router';
import { clipAsset, getClip } from '@/features/dubbing/clips';

import { pageHead } from '@/lib/page-head';
import { m } from '@/paraglide/messages.js';
import { SceneNotes } from '@/blocks/dubbing/scene-notes';
import { Studio } from '@/blocks/dubbing/studio';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';

function PlayPage() {
  const clip = getClip(Route.useParams().clipId)!;
  return (
    <div className="bg-background text-foreground min-h-dvh">
      <Header />
      <main>
        {/* A fresh studio per clip: no take ever carries over. */}
        <Studio key={clip.id} clip={clip} />
        <SceneNotes clip={clip} />
      </main>
      {/* Keeps the footer clear of the phone action bar. */}
      <div className="bg-secondary pb-24 lg:pb-0">
        <Footer />
      </div>
    </div>
  );
}

export const Route = createFileRoute('/play/$clipId')({
  beforeLoad: ({ params }) => {
    if (!getClip(params.clipId)) throw notFound();
  },
  head: ({ params }) => {
    const clip = getClip(params.clipId);
    if (!clip) return {};
    return pageHead({
      path: `/play/${clip.id}`,
      title: m['dub.play.title']({
        title: clip.title,
        roleA: clip.roles.A,
        roleB: clip.roles.B,
      }),
      description: m['dub.play.description']({ tagline: clip.tagline }),
      image: clipAsset(clip, clip.poster),
    });
  },
  component: PlayPage,
});
