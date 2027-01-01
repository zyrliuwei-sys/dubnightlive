import { createFileRoute, redirect } from '@tanstack/react-router';

// The game is free, so there are no plans to show. Restore the template's
// pricing page here (<Pricing /> in src/blocks/pricing.tsx) when that changes.
export const Route = createFileRoute('/pricing')({
  beforeLoad: () => {
    throw redirect({ to: '/' });
  },
});
