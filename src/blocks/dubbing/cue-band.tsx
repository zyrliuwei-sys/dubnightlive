import { useEffect, useRef } from 'react';
import type { Clip, RoleId } from '@/features/dubbing/clips';

const PX_PER_MS = 0.16;
const HEIGHT = 56;

/**
 * The scrolling strip dubbing studios project under the picture: each line is
 * stretched to last exactly as long as it should be spoken, and you say the
 * words as they cross the bar.
 */
export function CueBand({
  clip,
  getMs,
  mine,
}: {
  clip: Clip;
  getMs: () => number;
  /** Fades the lines that somebody else says. */
  mine?: RoleId | null;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const read = useRef(getMs);
  read.current = getMs;

  useEffect(() => {
    let frame = 0;
    let last = -1;
    const tick = () => {
      const ms = read.current();
      if (ms !== last && strip.current) {
        last = ms;
        strip.current.style.transform = `translate3d(${-ms * PX_PER_MS}px,0,0)`;
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="relative h-14 overflow-hidden bg-[var(--band)]"
    >
      <div ref={strip} className="absolute inset-y-0 left-[18%]">
        {clip.cues.map((cue) => {
          const width = (cue.outMs - cue.inMs) * PX_PER_MS;
          return (
            <svg
              key={cue.inMs}
              width={width}
              height={HEIGHT}
              className="absolute top-0"
              style={{
                left: cue.inMs * PX_PER_MS,
                opacity: mine && cue.role !== mine ? 0.4 : undefined,
              }}
            >
              <rect
                y={8}
                width={width}
                height={HEIGHT - 16}
                fill={cue.role === 'A' ? 'var(--role-a)' : 'var(--role-b)'}
              />
              <text
                x={10}
                y={HEIGHT / 2}
                dominantBaseline="central"
                textLength={width - 20}
                lengthAdjust="spacingAndGlyphs"
                fill="var(--role-ink)"
                fontSize={21}
                fontWeight={700}
              >
                {cue.text}
              </text>
            </svg>
          );
        })}
      </div>
      <div className="absolute inset-y-0 left-[18%] w-1 -translate-x-1/2 bg-[var(--band-bar)]" />
    </div>
  );
}
