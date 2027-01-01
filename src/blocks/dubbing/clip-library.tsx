import { useEffect, useState } from 'react';
import {
  CLIP_THEMES,
  CLIPS,
  type Clip,
  type ClipTheme,
} from '@/features/dubbing/clips';

import { tDynamic } from '@/core/i18n/dynamic';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { TITLE } from '@/components/page-shell';

import { ClipRow } from './clip-row';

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
    <section id="clips" className="scroll-mt-16">
      <div className="page-x border-foreground border-t-2 pt-16 pb-10 sm:pt-24 sm:pb-12">
        <h2 className={TITLE}>{m['dub.clips.title']()}</h2>
        <p className="mt-4 text-lg sm:text-xl">{m['dub.clips.intro']()}</p>
        <div className="mt-7 flex flex-wrap gap-x-10 gap-y-4">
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
        {!shown.length && (
          <p className="mt-8 text-lg">
            {m['dub.clips.empty']()}{' '}
            <button
              type="button"
              className="min-h-11 font-semibold underline underline-offset-4"
              onClick={() => update({ theme: 'all', length: 'any' })}
            >
              {m['dub.clips.reset']()}
            </button>
          </p>
        )}
      </div>
      <ul>
        {shown.map((clip) => (
          <li key={clip.id}>
            <ClipRow clip={clip} />
          </li>
        ))}
      </ul>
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
            'focus-visible:ring-ring border-foreground h-11 border-2 px-4 text-base font-bold transition-colors outline-none focus-visible:ring-3',
            option === value
              ? 'bg-primary text-primary-foreground'
              : 'hover:text-pen'
          )}
        >
          {text(option)}
        </button>
      ))}
    </div>
  );
}
