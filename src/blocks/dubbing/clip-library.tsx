import { useEffect, useState } from 'react';
import {
  CLIP_THEMES,
  clipAsset,
  CLIPS,
  type Clip,
  type ClipTheme,
} from '@/features/dubbing/clips';

import { tDynamic } from '@/core/i18n/dynamic';
import { Link } from '@/core/i18n/navigation';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';

import { RoleBadge } from './role-badge';

const LENGTHS = ['any', 'short', 'long'] as const;
type Filter = { theme: ClipTheme | 'all'; length: (typeof LENGTHS)[number] };
const STORE = 'clip-filter';
const SHORT_MS = 14000;
const themes = CLIP_THEMES.filter((t) =>
  CLIPS.some((clip) => clip.themes.includes(t))
);

const matches = (clip: Clip, f: Filter) =>
  (f.theme === 'all' || clip.themes.includes(f.theme)) &&
  (f.length === 'any' || clip.durationMs < SHORT_MS === (f.length === 'short'));

export function ClipLibrary() {
  const [filter, setFilter] = useState<Filter>({ theme: 'all', length: 'any' });
  // Restored after hydration, so coming back from a clip keeps the filter.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) ?? 'null');
      if (
        saved &&
        (saved.theme === 'all' || themes.includes(saved.theme)) &&
        LENGTHS.includes(saved.length)
      )
        setFilter(saved);
    } catch {
      // storage blocked: start unfiltered
    }
  }, []);
  const update = (next: Filter) => {
    setFilter(next);
    try {
      sessionStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      // storage blocked: the filter just won't be remembered
    }
  };
  const shown = CLIPS.filter((clip) => matches(clip, filter));

  return (
    <section
      id="clips"
      className="scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28 lg:px-10"
    >
      <div className="mx-auto max-w-[84rem]">
        <h2 className="font-display text-3xl leading-[1.05] font-extrabold tracking-tight sm:text-5xl">
          {m['dub.clips.title']()}
        </h2>
        <p className="text-muted-foreground mt-4 text-lg">
          {m['dub.clips.intro']()}
        </p>
        <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
          <Chips
            label={m['dub.clips.theme']()}
            options={['all', ...themes]}
            value={filter.theme}
            text={(t) => tDynamic(`dub.theme.${t}`)}
            onChange={(theme) => update({ ...filter, theme })}
          />
          <Chips
            label={m['dub.clips.length']()}
            options={[...LENGTHS]}
            value={filter.length}
            text={(l) => tDynamic(`dub.length.${l}`)}
            onChange={(length) => update({ ...filter, length })}
          />
        </div>
        {shown.length ? (
          <ul
            className={cn(
              'mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2',
              // One large scene beside two smaller ones.
              shown.length === 3 &&
                'lg:grid-cols-[minmax(0,2.02fr)_minmax(0,1fr)]'
            )}
          >
            {shown.map((clip, i) => (
              <li
                key={clip.id}
                className={cn(
                  shown.length === 3 &&
                    i === 0 &&
                    'sm:max-lg:col-span-2 lg:row-span-2'
                )}
              >
                <ClipCard clip={clip} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground mt-8">
            {m['dub.clips.empty']()}{' '}
            <button
              type="button"
              className="text-foreground underline underline-offset-4"
              onClick={() => update({ theme: 'all', length: 'any' })}
            >
              {m['dub.clips.reset']()}
            </button>
          </p>
        )}
      </div>
    </section>
  );
}

function Chips<T extends string>({
  label,
  options,
  value,
  text,
  onChange,
}: {
  label: string;
  options: T[];
  value: T;
  text: (option: T) => string;
  onChange: (option: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className={cn(
            'focus-visible:ring-ring h-11 rounded-xl border px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-3',
            option === value
              ? 'bg-primary text-primary-foreground border-transparent'
              : 'hover:bg-muted'
          )}
        >
          {text(option)}
        </button>
      ))}
    </div>
  );
}

function ClipCard({ clip }: { clip: Clip }) {
  return (
    <Link
      href={`/play/${clip.id}`}
      className="group focus-visible:ring-ring block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-offset-4"
    >
      <div className="overflow-hidden rounded-xl">
        <img
          src={clipAsset(clip, clip.poster)}
          alt=""
          width={1280}
          height={720}
          loading="lazy"
          className="aspect-video w-full transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
        />
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <h3 className="font-display text-xl font-bold group-hover:underline sm:text-2xl">
          {clip.title}
        </h3>
        <span className="text-muted-foreground shrink-0 text-sm tabular-nums">
          {m['dub.clips.seconds']({ count: clip.durationMs / 1000 })}
        </span>
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {(['A', 'B'] as const).map((role) => (
          <span key={role} className="inline-flex items-center gap-2">
            <RoleBadge role={role} className="size-5 text-xs" />
            {clip.roles[role]}
          </span>
        ))}
      </p>
      <p className="text-muted-foreground mt-2">{clip.tagline}</p>
    </Link>
  );
}
