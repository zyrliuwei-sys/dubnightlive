import { nextClip, type Clip } from '@/features/dubbing/clips';

import { tDynamic } from '@/core/i18n/dynamic';
import { m } from '@/paraglide/messages.js';
import { TITLE } from '@/components/page-shell';

import { ClipRow } from './clip-row';
import { RoleBadge } from './role-badge';

/** The next few scenes, in the same order as "Play Another". */
function following(clip: Clip) {
  const first = nextClip(clip.id);
  const second = nextClip(first.id);
  return [first, second, nextClip(second.id)];
}

/** What the scene is about, how to play each role, and where to go next. */
export function SceneNotes({ clip }: { clip: Clip }) {
  return (
    <section className="border-foreground border-t-2">
      <div className="page-x py-16 sm:py-24">
        <h2 className={TITLE}>{m['dub.notes.title']()}</h2>
        <p className="mt-6 max-w-[48rem] text-lg leading-relaxed sm:text-xl sm:leading-relaxed">
          {tDynamic(`dub.notes.${clip.id}.about`)}
        </p>
        <dl className="mt-12 grid gap-x-16 gap-y-10 sm:grid-cols-2">
          {(['A', 'B'] as const).map((role) => (
            <div key={role}>
              <dt className="font-display flex items-center gap-3 text-xl sm:text-2xl">
                <RoleBadge role={role} />
                {clip.roles[role]}
              </dt>
              <dd className="mt-3 max-w-[34rem] text-lg leading-relaxed">
                {tDynamic(`dub.notes.${clip.id}.${role}`)}
              </dd>
            </div>
          ))}
        </dl>
        <h2 className="font-display mt-20 text-2xl sm:text-4xl">
          {m['dub.notes.more']()}
        </h2>
      </div>
      <ul>
        {following(clip).map((other) => (
          <li key={other.id}>
            <ClipRow clip={other} />
          </li>
        ))}
      </ul>
    </section>
  );
}
