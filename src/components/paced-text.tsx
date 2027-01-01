import { Fragment, type CSSProperties } from 'react';

import { cn } from '@/lib/utils';

/**
 * The brand's type idea: like a cue on a dubbing strip, each word is as wide
 * as it takes to say. `widths` are font-stretch percentages (50 to 150), one
 * per word; `breakAfter` sets where the line breaks on large screens.
 */
export function PacedText({
  text,
  widths,
  breakAfter,
  className,
}: {
  text: string;
  widths: number[];
  breakAfter?: number;
  className?: string;
}) {
  const words = text.split(' ');
  const lines = breakAfter
    ? [words.slice(0, breakAfter), words.slice(breakAfter)]
    : [words];
  let i = 0;
  return (
    <span className={className}>
      {lines.map((line, n) => (
        <span
          key={n}
          className={cn(breakAfter && 'lg:block lg:whitespace-nowrap')}
        >
          {line.map((word) => {
            const index = i++;
            return (
              <Fragment key={index}>
                <span
                  style={
                    {
                      fontStretch: `${widths[index % widths.length]}%`,
                      '--i': index,
                    } as CSSProperties
                  }
                >
                  {word}
                </span>{' '}
              </Fragment>
            );
          })}
        </span>
      ))}
    </span>
  );
}
