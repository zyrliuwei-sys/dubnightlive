// Explicitly trusted script hosts travel with the template into new projects.
// Keep this in deployment-owned code: admin settings must not grant trust to JS.
export const TRUSTED_PLAUSIBLE_SCRIPT_HOSTS = [
  'plausible.io',
  'stats.cadcraft.org',
] as const;

/** PVUV visit statistics (https://www.pvuv.ai). Set to null to turn it off. */
export const PVUV: { src: string; site: string; api: string } | null = {
  src: 'https://www.pvuv.ai/f.js',
  site: 'fGs4YPCH',
  api: 'https://in.pvuv.ai',
};

/**
 * Pages PVUV never reports. It sends full URLs and button labels, so keep out
 * the admin panel, the auth pages whose links carry one-time tokens, and
 * invites, where the link itself opens somebody's recording.
 */
export const PVUV_EXCLUDED_PATHS = [
  '/admin*',
  '/auth-callback*',
  '/duet*',
  '/redeem-invite*',
  '/reset-password*',
  '/verify-email*',
] as const;
