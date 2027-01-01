import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

/* Everything the red pen does to the typed page. */

/** A handwritten note in the margin. */
export function PenNote({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <p className={cn('pen -rotate-2 text-4xl sm:text-5xl', className)}>
      {children}
    </p>
  );
}

/** Typed words with a line through them. */
export function Struck({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <del className={cn('struck', className)}>{children}</del>;
}

/** A fast double underline, as wide as its container. */
export function PenUnderline({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 40"
      preserveAspectRatio="none"
      className={cn('text-pen block h-8 w-full', className)}
    >
      <path
        d="M6 22C220 8 420 30 640 16S1010 10 1190 20M300 33C520 24 820 36 1100 27"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}
