import { clipAsset, CLIPS, type Clip } from '@/features/dubbing/clips';

import { tDynamic } from '@/core/i18n/dynamic';
import { Link } from '@/core/i18n/navigation';
import { m } from '@/paraglide/messages.js';

import { RoleBadge } from './role-badge';

/** What the scene is about, how to play each role, and where to go next. */
export function SceneNotes({ clip }: { clip: Clip }) {
  return (
    <section className="bg-card px-4 py-16 sm:px-6 sm:py-24 lg:px-10">
      <div className="mx-auto max-w-[84rem]">
        <h2 className="font-display text-3xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl">
          {m['dub.notes.title']()}
        </h2>
        <p className="mt-6 max-w-[48rem] text-lg leading-relaxed sm:text-xl">
          {tDynamic(`dub.notes.${clip.id}.about`)}
        </p>
        <dl className="mt-10 grid gap-x-16 gap-y-8 sm:grid-cols-2">
          {(['A', 'B'] as const).map((role) => (
            <div key={role}>
              <dt className="font-display flex items-center gap-3 text-xl font-bold font-stretch-125%">
                <RoleBadge role={role} />
                {clip.roles[role]}
              </dt>
              <dd className="text-muted-foreground mt-3 max-w-[34rem] text-lg leading-relaxed">
                {tDynamic(`dub.notes.${clip.id}.${role}`)}
              </dd>
            </div>
          ))}
        </dl>
        <h2 className="font-display mt-16 text-2xl font-extrabold tracking-tight sm:text-3xl">
          {m['dub.notes.more']()}
        </h2>
        <ul className="mt-6 grid gap-8 sm:grid-cols-2">
          {CLIPS.filter((other) => other.id !== clip.id).map((other) => (
            <li key={other.id}>
              <Link
                href={`/play/${other.id}`}
                className="group focus-visible:ring-ring block rounded-xl outline-none focus-visible:ring-3"
              >
                <img
                  src={clipAsset(other, other.poster)}
                  alt=""
                  width={1280}
                  height={720}
                  loading="lazy"
                  className="aspect-video w-full rounded-xl"
                />
                <h3 className="font-display mt-3 text-xl font-bold group-hover:underline">
                  {other.title}
                </h3>
                <p className="text-muted-foreground mt-1">{other.tagline}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
