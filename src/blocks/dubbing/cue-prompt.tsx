import type { ReactNode } from 'react';
import type { Clip, RoleId } from '@/features/dubbing/clips';
import type { Microphone } from '@/features/dubbing/recorder';

import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';

import { useCue } from './use-cue';
import { VoiceTrace } from './voice-trace';

/**
 * The line to say, in its role's color. It changes as soon as a line is over,
 * so the next one can be read ahead.
 */
export function CuePrompt({
  clip,
  mic,
  getMs,
  mine,
  children,
}: {
  clip: Clip;
  mic: Microphone | null;
  getMs: () => number;
  /** Set when somebody else says the other role's lines. */
  mine?: RoleId | null;
  children?: ReactNode;
}) {
  const { current, next, progressRef } = useCue(clip, getMs);
  const line = current ?? next;
  const theirs = !!mine && !!line && line.role !== mine;
  const after = line ? clip.cues[clip.cues.indexOf(line) + 1] : undefined;
  return (
    <div
      className={cn(
        'paper page-x border-foreground relative flex flex-1 flex-col border-t-2 transition-colors duration-200 motion-reduce:transition-none max-lg:pb-28 lg:pb-5',
        line
          ? line.role === 'A'
            ? 'bg-[var(--role-a)]'
            : 'bg-[var(--role-b)]'
          : 'bg-white'
      )}
    >
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-2">
        <div
          ref={progressRef}
          className="bg-pen h-full origin-left"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>
      <div className="flex min-h-48 flex-1 flex-col justify-center pt-6 pb-3 lg:min-h-36">
        {line ? (
          <>
            <p className="text-lg font-bold uppercase lg:text-xl">
              {clip.roles[line.role]}
              <span
                className={cn(
                  'ml-3 font-normal normal-case',
                  current && !theirs && 'invisible'
                )}
              >
                {theirs
                  ? m['dub.duet.their_line']()
                  : m['dub.studio.get_ready']()}
              </span>
            </p>
            <p
              className={cn(
                'mt-1 text-balance',
                theirs && 'opacity-45',
                line.rewritten
                  ? 'pen text-[clamp(3.6rem,min(7.4vw,11.5dvh),8rem)] leading-[0.8]'
                  : 'font-display text-[clamp(2.2rem,5.4vw,5.2rem)] leading-none'
              )}
            >
              {line.text}
            </p>
          </>
        ) : (
          <p className="font-display text-3xl lg:text-4xl">
            {clip.cues.length
              ? m['dub.studio.last_beat']()
              : m['dub.own.free']()}
          </p>
        )}
      </div>
      <VoiceTrace clip={clip} mic={mic} getMs={getMs} />
      <div className="mt-2 flex min-h-13 items-center justify-between gap-6">
        <p className="text-base font-medium lg:text-lg">
          {after &&
            m['dub.studio.next_line']({
              role: clip.roles[after.role],
              line: after.text,
            })}
        </p>
        {children}
      </div>
    </div>
  );
}
