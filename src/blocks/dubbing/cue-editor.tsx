import { useEffect, useState } from 'react';
import type { Clip, Cue } from '@/features/dubbing/clips';
import {
  addCue,
  OWN_LINE_LENGTH,
  retimeCue,
  roomFor,
} from '@/features/dubbing/own-video';
import { Plus, Trash2 } from 'lucide-react';

import { m } from '@/paraglide/messages.js';
import { BIG } from '@/components/page-shell';
import { Button } from '@/components/ui/button';

import { Level } from './level';
import { RoleBadge } from './role-badge';

const seconds = (ms: number) => (ms / 1000).toFixed(1);

/** Optional lines for the player's own video, placed where it is paused. */
export function CueEditor({
  clip,
  cues,
  onChange,
  getMs,
  backing,
  onBacking,
}: {
  clip: Clip;
  cues: Cue[];
  onChange: (cues: Cue[]) => void;
  getMs: () => number;
  backing: number;
  onBacking: (value: number) => void;
}) {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setMs(getMs()), 150);
    return () => clearInterval(timer);
  }, [getMs]);
  const change = (index: number, patch: Partial<Cue>) =>
    onChange(cues.map((cue, i) => (i === index ? { ...cue, ...patch } : cue)));

  return (
    <div>
      <div className="border-2 px-5 py-2">
        <Level
          label={m['dub.own.original']()}
          value={backing}
          onChange={onBacking}
        />
      </div>
      <h2 className="font-display mt-6 text-2xl">{m['dub.own.script']()}</h2>
      <p className="mt-2 max-w-[34rem] text-base">
        {m['dub.own.script_hint']()}
      </p>
      <ol className="mt-4 space-y-4">
        {cues.map((cue, i) => (
          <li key={i} className="border-2 p-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="focus-visible:outline-ring flex min-h-11 items-center gap-2 text-base font-bold outline-none focus-visible:outline-3"
                aria-label={m['dub.own.switch_role']({
                  role: clip.roles[cue.role],
                })}
                onClick={() =>
                  change(i, { role: cue.role === 'A' ? 'B' : 'A' })
                }
              >
                <RoleBadge role={cue.role} />
                {clip.roles[cue.role]}
              </button>
              <div className="ml-auto flex items-center gap-1 text-base">
                {(['inMs', 'outMs'] as const).map((edge) => (
                  <TimeField
                    key={edge}
                    label={
                      edge === 'inMs'
                        ? m['dub.own.starts']()
                        : m['dub.own.ends']()
                    }
                    ms={cue[edge]}
                    onCommit={(value) =>
                      onChange(retimeCue(cues, i, edge, value, clip.durationMs))
                    }
                  />
                ))}
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11 rounded-none"
                  aria-label={m['dub.own.remove']({ number: i + 1 })}
                  onClick={() => onChange(cues.filter((_, n) => n !== i))}
                >
                  <Trash2 className="size-5" />
                </Button>
              </div>
            </div>
            <input
              value={cue.text}
              maxLength={OWN_LINE_LENGTH}
              autoComplete="off"
              aria-label={m['dub.own.line']({ number: i + 1 })}
              placeholder={m['dub.own.line_placeholder']()}
              className="border-foreground focus-visible:outline-ring mt-1 h-11 w-full border-b-2 bg-transparent text-lg font-bold outline-none focus-visible:outline-2"
              onChange={(e) => change(i, { text: e.target.value })}
            />
          </li>
        ))}
      </ol>
      <Button
        variant="outline"
        className={`${BIG} mt-4`}
        disabled={!roomFor(cues, ms, clip.durationMs)}
        onClick={() => onChange(addCue(cues, getMs(), clip.durationMs))}
      >
        <Plus />
        {m['dub.own.add_line']({ at: seconds(ms) })}
      </Button>
    </div>
  );
}

/** Seconds, applied on leaving the field so half-typed numbers don't jump. */
function TimeField({
  label,
  ms,
  onCommit,
}: {
  label: string;
  ms: number;
  onCommit: (ms: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      type="number"
      inputMode="decimal"
      step={0.1}
      min={0}
      aria-label={label}
      title={label}
      value={draft ?? seconds(ms)}
      className="border-foreground focus-visible:outline-ring h-11 w-18 border-2 bg-transparent px-2 text-right tabular-nums outline-none focus-visible:outline-2"
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        const value = Number(draft);
        if (draft && Number.isFinite(value)) onCommit(value * 1000);
        setDraft(null);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
    />
  );
}
