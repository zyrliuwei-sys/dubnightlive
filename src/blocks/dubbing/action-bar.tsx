import type { ReactNode } from 'react';

/** Pinned within thumb reach on phones, in the flow on larger screens. */
export function ActionBar({
  inline = false,
  children,
}: {
  /** In the flow on phones too, where more page follows. */
  inline?: boolean;
  children: ReactNode;
}) {
  if (inline)
    return (
      <div className="flex gap-2 max-sm:*:px-2.5 max-sm:*:text-[0.95rem]">
        {children}
      </div>
    );
  return (
    <div className="bg-background fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t-2 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] max-sm:*:px-2.5 max-sm:*:text-[0.95rem] lg:static lg:mt-6 lg:border-0 lg:bg-transparent lg:p-0">
      {children}
    </div>
  );
}
