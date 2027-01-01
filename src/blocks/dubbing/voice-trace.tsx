import { useEffect, useRef } from 'react';
import type { Clip } from '@/features/dubbing/clips';
import type { Microphone } from '@/features/dubbing/recorder';

const HEIGHT = 64;
const SLICE = 5;

/** Your voice, drawn in red pen while you record: louder is taller. */
export function VoiceTrace({
  clip,
  mic,
  getMs,
}: {
  clip: Clip;
  mic: Microphone | null;
  getMs: () => number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const read = useRef(getMs);
  read.current = getMs;
  useEffect(() => {
    const el = canvas.current;
    const context = el?.getContext('2d');
    if (!el || !context || !mic) return;
    const ratio = window.devicePixelRatio || 1;
    const width = el.clientWidth;
    el.width = width * ratio;
    el.height = HEIGHT * ratio;
    context.scale(ratio, ratio);
    context.fillStyle = getComputedStyle(el).color;
    const slices = Math.floor(width / SLICE);
    let drawn = -1;
    let peak = 0;
    let frame = 0;
    const tick = () => {
      const ms = read.current();
      if (ms > 0) {
        peak = Math.max(peak, mic.level());
        const slice = Math.min(
          slices - 1,
          Math.floor((ms / clip.durationMs) * slices)
        );
        if (slice > drawn) {
          const size = 4 + Math.min(1, peak) ** 0.62 * (HEIGHT - 4);
          for (let i = drawn + 1; i <= slice; i++) {
            context.beginPath();
            context.roundRect(
              i * SLICE,
              (HEIGHT - size) / 2,
              SLICE - 1,
              size,
              2
            );
            context.fill();
          }
          drawn = slice;
          peak = 0;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [clip, mic]);
  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className="text-pen block w-full"
      style={{ height: HEIGHT }}
    />
  );
}
