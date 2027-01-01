import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

/** Shell for every public page: typed like a script, `.script` in globals.css. */
export function PageShell({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'script bg-background text-foreground relative flex min-h-dvh flex-col',
        className
      )}
    >
      {children}
    </div>
  );
}

/** Class names shared by the large buttons on public pages. */
export const BIG =
  'h-14 rounded-none border-2 bg-clip-border px-6 text-lg font-bold [&_svg]:size-5!';

/** Section titles on public pages. */
export const TITLE =
  'font-display text-[2rem] leading-none text-balance sm:text-5xl lg:text-6xl';
