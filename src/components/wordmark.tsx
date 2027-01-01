import { envConfigs } from '@/config';
import { cn } from '@/lib/utils';

/** The app name in the display face. */
export function Wordmark({
  name = envConfigs.app_name,
  className,
}: {
  name?: string;
  className?: string;
}) {
  return (
    <span
      className={cn('font-display leading-none whitespace-nowrap', className)}
    >
      {name}
    </span>
  );
}
