import { useEffect, useState, type RefObject } from 'react';

/**
 * Downloads a short video whole and returns a local URL for it, or undefined
 * until it is ready. iOS Safari only plays remote video from servers that
 * answer byte-range requests, which not every host (or Worker) does.
 */
export function useVideoFile(url: string | null): string | undefined {
  const [file, setFile] = useState<{ url: string; src: string }>();
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    let local: string | undefined;
    fetch(url, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`${url}: ${res.status}`);
        const blob = new Blob([await res.arrayBuffer()], { type: 'video/mp4' });
        if (controller.signal.aborted) return;
        local = URL.createObjectURL(blob);
        setFile({ url, src: local });
      })
      .catch(() => {
        // Let the browser try (and report) the original address itself.
        if (!controller.signal.aborted) setFile({ url, src: url });
      });
    return () => {
      controller.abort();
      if (local) URL.revokeObjectURL(local);
    };
  }, [url]);
  return file && file.url === url ? file.src : undefined;
}

/** True once the element has come near the screen. */
export function useNearScreen(ref: RefObject<Element | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: '100px' }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return near;
}
