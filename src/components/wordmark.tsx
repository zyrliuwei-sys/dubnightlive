import { envConfigs } from '@/config';
import { cn } from '@/lib/utils';

const WIDTHS = [70, 150, 95];

/** The app name set in paced type: one width per capitalized word. */
export function Wordmark({
  name = envConfigs.app_name,
  className,
}: {
  name?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'font-display leading-none font-extrabold whitespace-nowrap',
        className
      )}
    >
      {name.split(/(?=[A-Z])/).map((part, i) => (
        <span key={i} style={{ fontStretch: `${WIDTHS[i % WIDTHS.length]}%` }}>
          {part}
        </span>
      ))}
    </span>
  );
}
