import { useState } from 'react';
import type { Clip, Cue } from '@/features/dubbing/clips';
import { lineLimit, type Rewrites } from '@/features/dubbing/rewrites';
import { PenLine, Undo2 } from 'lucide-react';

import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { Struck } from '@/components/pen';
import { Button } from '@/components/ui/button';

import { RoleBadge } from './role-badge';

/** The scene's lines. Any of them can be crossed out and written over. */
export function Script({
  clip,
  lines,
  onChange,
}: {
  clip: Clip;
  lines: Rewrites;
  /** Leave out to show the lines as they are. */
  onChange?: (lines: Rewrites) => void;
}) {
  return (
    <ol className="space-y-4">
      {clip.cues.map((cue, i) => (
        <ScriptLine
          key={cue.inMs}
          cue={cue}
          role={clip.roles[cue.role]}
          value={lines[i] ?? ''}
          onChange={
            onChange &&
            ((text) =>
              onChange(
                clip.cues.map((_, n) => (n === i ? text : (lines[n] ?? '')))
              ))
          }
        />
      ))}
    </ol>
  );
}

function ScriptLine({
  cue,
  role,
  value,
  onChange,
}: {
  cue: Cue;
  role: string;
  value: string;
  onChange?: (text: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const editing = open || !!value;
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3">
      <RoleBadge role={cue.role} />
      <div>
        <p className="text-base leading-7 uppercase">{role}</p>
        <p className="text-xl leading-snug font-bold tracking-[-0.03em]">
          {value ? <Struck>{cue.text}</Struck> : cue.text}
        </p>
        {!onChange && value && (
          <p className="pen text-pen mt-1 text-[2.2rem] leading-[0.85]">
            {value}
          </p>
        )}
        {onChange && editing && (
          <textarea
            rows={1}
            value={value}
            maxLength={lineLimit(cue)}
            // Only when the player just asked for it, not on page load.
            autoFocus={open}
            autoComplete="off"
            aria-label={m['dub.rewrite.input']({ role, line: cue.text })}
            placeholder={m['dub.rewrite.placeholder']()}
            className="pen placeholder:text-pen/70 border-pen focus-visible:outline-ring mt-1 field-sizing-content min-h-12 w-full resize-none rounded-none border-b-2 bg-transparent pt-1 text-[2.2rem] leading-[0.85]! outline-none focus-visible:outline-2 sm:text-[2.4rem]"
            onChange={(e) => onChange(e.target.value.replace(/\n/g, ' '))}
            onBlur={() => setOpen(false)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
              e.preventDefault();
              e.currentTarget.blur();
            }}
          />
        )}
      </div>
      {onChange && (
        <Button
          variant="ghost"
          size="icon"
          className={cn('size-11 rounded-none', !editing && 'text-pen')}
          aria-label={
            editing
              ? m['dub.rewrite.undo']({ line: cue.text })
              : m['dub.rewrite.start']({ line: cue.text })
          }
          // Keep focus in the field, so closing it doesn't race its blur.
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            onChange('');
            setOpen(!editing);
          }}
        >
          {editing ? (
            <Undo2 className="size-5" />
          ) : (
            <PenLine className="size-5" />
          )}
        </Button>
      )}
    </li>
  );
}
