import { otherRole, type Clip, type RoleId } from '@/features/dubbing/clips';

import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';

/** Everybody here, or one role now and a friend somewhere else for the rest. */
export function RolePicker({
  clip,
  value,
  onChange,
}: {
  clip: Clip;
  value: RoleId | null;
  onChange: (role: RoleId | null) => void;
}) {
  const options: { role: RoleId | null; label: string }[] = [
    { role: null, label: m['dub.duet.both_here']() },
    ...(['A', 'B'] as const).map((role) => ({
      role,
      label: m['dub.duet.only']({
        mine: clip.roles[role],
        theirs: clip.roles[otherRole(role)],
      }),
    })),
  ];
  return (
    <fieldset className="mt-5 max-w-[34rem]">
      <legend className="mb-2 text-base font-bold">
        {m['dub.duet.who']()}
      </legend>
      <div className="border-foreground divide-foreground divide-y-2 border-2">
        {options.map(({ role, label }) => (
          <label
            key={role ?? 'both'}
            className={cn(
              'has-focus-visible:outline-ring flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2 text-base has-focus-visible:outline-3',
              role === value && 'bg-muted font-bold'
            )}
          >
            <input
              type="radio"
              name="who-records"
              checked={role === value}
              onChange={() => onChange(role)}
              className="accent-primary size-5 shrink-0"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
