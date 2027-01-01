import { LEVEL_STEPS } from '@/features/dubbing/use-mic-level';

import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';

export function MicMeter({ step }: { step: number }) {
  return (
    <div
      role="meter"
      aria-label={m['dub.mic.level']()}
      aria-valuemin={0}
      aria-valuemax={LEVEL_STEPS}
      aria-valuenow={step}
      className="flex h-10 gap-1"
    >
      {Array.from({ length: LEVEL_STEPS }, (_, i) => (
        <span
          key={i}
          className={cn(
            'flex-1 rounded-sm transition-colors duration-75',
            i < step ? 'bg-primary' : 'bg-muted'
          )}
        />
      ))}
    </div>
  );
}
