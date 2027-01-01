import type { RoleId } from '@/features/dubbing/clips';

import { cn } from '@/lib/utils';

/** Role letter in the role's color. Always shown next to the role's name. */
export function RoleBadge({
  role,
  className,
}: {
  role: RoleId;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-7 shrink-0 items-center justify-center border-2 border-[var(--ink)] text-base font-bold text-[var(--role-ink)]',
        role === 'A' ? 'bg-[var(--role-a)]' : 'bg-[var(--role-b)]',
        className
      )}
    >
      {role}
    </span>
  );
}
