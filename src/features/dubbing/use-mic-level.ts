import { useEffect, useState } from 'react';

import type { Microphone } from './recorder';

export const LEVEL_STEPS = 16;
const HEARD_LEVEL = 0.1;

/** Live input meter, plus whether we have heard the player yet. */
export function useMicLevel(mic: Microphone | null) {
  const [step, setStep] = useState(0);
  const [heard, setHeard] = useState(false);
  useEffect(() => {
    if (!mic) {
      setStep(0);
      setHeard(false);
      return;
    }
    let loud = 0;
    const timer = setInterval(() => {
      const level = mic.level();
      setStep(Math.round(level * LEVEL_STEPS));
      loud = level > HEARD_LEVEL ? loud + 1 : 0;
      if (loud >= 3) setHeard(true);
    }, 50);
    return () => clearInterval(timer);
  }, [mic]);
  return { step, heard };
}
