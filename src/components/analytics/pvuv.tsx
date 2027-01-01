import { PVUV, PVUV_EXCLUDED_PATHS } from '@/config/analytics';

// Rendered as a native async script so React 19 hoists it into the SSR <head>.
// The script reads its settings from its own tag (document.currentScript) and
// tracks client-side navigation by itself.
export function Pvuv() {
  // Production only: local visits must not count as traffic.
  if (!PVUV || !import.meta.env.PROD) return null;
  return (
    <script
      async
      src={PVUV.src}
      data-site={PVUV.site}
      data-api={PVUV.api}
      data-exclude={PVUV_EXCLUDED_PATHS.join(',')}
    />
  );
}
