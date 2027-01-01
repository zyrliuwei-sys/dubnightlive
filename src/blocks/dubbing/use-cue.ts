import { useEffect, useRef, useState } from 'react';
import type { Clip, Cue } from '@/features/dubbing/clips';
import { cueAt } from '@/features/dubbing/timeline';

/** Current and next line, re-rendering only when one of them changes. */
export function useCue(clip: Clip, getMs: () => number) {
  const read = useRef(getMs);
  read.current = getMs;
  const [cue, setCue] = useState<{ current: Cue | null; next: Cue | null }>({
    current: null,
    next: clip.cues[0] ?? null,
  });
  const progressRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const { current, next, progress } = cueAt(clip.cues, read.current());
      setCue((was) =>
        was.current === current && was.next === next ? was : { current, next }
      );
      if (progressRef.current)
        progressRef.current.style.transform = `scaleX(${progress})`;
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [clip]);
  return { ...cue, progressRef };
}
