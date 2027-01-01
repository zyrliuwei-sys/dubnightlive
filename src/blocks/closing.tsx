import { DEFAULT_CLIP } from '@/features/dubbing/clips';

import { Link } from '@/core/i18n/navigation';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { BIG } from '@/components/page-shell';
import { buttonVariants } from '@/components/ui/button';

/** The last page of the script hands the scene to the reader. */
export function Closing() {
  return (
    <section className="page-x border-foreground border-t-2 pt-20 pb-10 text-center sm:pt-28">
      <p className="text-lg">{m['dub.closing.cue']()}</p>
      <p className="font-display mt-2 text-[clamp(2.2rem,7.4vw,6.6rem)] leading-none">
        {m['dub.closing.direction']()}
      </p>
      <Link
        href={`/play/${DEFAULT_CLIP.id}`}
        className={cn(buttonVariants(), BIG, 'mt-10')}
      >
        {m['dub.studio.start']()}
      </Link>
      <p className="mt-20 text-right text-lg">{m['dub.closing.end']()}</p>
    </section>
  );
}
