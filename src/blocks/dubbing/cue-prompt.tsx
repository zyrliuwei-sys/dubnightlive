import type { Clip } from '@/features/dubbing/clips';

import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';

import { RoleBadge } from './role-badge';
import { useCue } from './use-cue';

/** Teleprompter: who speaks now, their line, and what comes next. */
export function CuePrompt({
  clip,
  getMs,
}: {
  clip: Clip;
  getMs: () => number;
}) {
  const { current, next, progressRef } = useCue(clip, getMs);
  const line = current ?? next;
  const after = current ? next : null;
  return (
    <div
      className={cn(
        'bg-card min-h-36 rounded-xl border-2 p-4 transition-colors',
        current?.role === 'A' && 'border-[var(--role-a)]',
        current?.role === 'B' && 'border-[var(--role-b)]'
      )}
    >
      {line ? (
        <>
          <p className="flex items-center gap-2 text-sm font-semibold">
            <RoleBadge role={line.role} />
            {clip.roles[line.role]}
            {!current && (
              <span className="text-muted-foreground font-normal">
                {m['dub.studio.get_ready']()}
              </span>
            )}
          </p>
          <p
            className={cn(
              'font-display mt-2 text-2xl leading-tight font-bold text-balance sm:text-3xl',
              !current && 'text-muted-foreground'
            )}
          >
            {line.text}
          </p>
          <div className="bg-muted mt-3 h-1.5 overflow-hidden rounded-full">
            <div
              ref={progressRef}
              className={cn(
                'h-full origin-left',
                line.role === 'A' ? 'bg-[var(--role-a)]' : 'bg-[var(--role-b)]'
              )}
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
          {after && (
            <p className="text-muted-foreground mt-2 text-sm">
              {m['dub.studio.next_line']({
                role: clip.roles[after.role],
                line: after.text,
              })}
            </p>
          )}
        </>
      ) : (
        <p className="text-muted-foreground">{m['dub.studio.last_beat']()}</p>
      )}
    </div>
  );
}
