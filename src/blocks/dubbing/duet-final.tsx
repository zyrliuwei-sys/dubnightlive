import { useEffect, useState } from 'react';
import type { Clip } from '@/features/dubbing/clips';
import { loadDuetVoice, type DuetInfo } from '@/features/dubbing/duet';
import { canShareFile, exportMp4, saveFile } from '@/features/dubbing/exporter';
import { loadClipMedia, releaseClipMedia } from '@/features/dubbing/media';
import { renderMix } from '@/features/dubbing/mixer';
import { Download, Loader2, Share2 } from 'lucide-react';

import { Link } from '@/core/i18n/navigation';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { BIG } from '@/components/page-shell';
import { Button, buttonVariants } from '@/components/ui/button';

/** Both halves are in. The video is put together here, on this device. */
export function DuetFinal({ clip, duet }: { clip: Clip; duet: DuetInfo }) {
  const [file, setFile] = useState<{ file: File; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    setFailed(false);
    (async () => {
      const [media, first, reply] = await Promise.all([
        loadClipMedia(clip, controller.signal),
        loadDuetVoice(duet.id, 'first', clip.durationMs),
        loadDuetVoice(duet.id, 'reply', clip.durationMs),
      ]);
      try {
        const mix = await renderMix({
          voice: first.getChannelData(0) as Float32Array<ArrayBuffer>,
          partner: reply,
          backing: media.backing,
          voiceLevel: 1,
          backingLevel: 0.7,
          durationMs: clip.durationMs,
        });
        const blob = await exportMp4(media.video, mix);
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setFile({
          file: new File([blob], `${clip.id}-duet.mp4`, { type: 'video/mp4' }),
          url,
        });
      } finally {
        releaseClipMedia(media);
      }
    })().catch((error) => {
      if (controller.signal.aborted) return;
      console.error('Duet could not be put together', error);
      setFailed(true);
    });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
      setFile(null);
    };
  }, [attempt, clip, duet.id]);

  return (
    <section className="page-x pt-6 pb-16">
      <h1 className="font-display text-4xl leading-none text-balance lg:text-5xl">
        {m['dub.duet.done_title']({ title: clip.title })}
      </h1>
      <p className="mt-3 max-w-[40rem] text-lg">{m['dub.duet.done_body']()}</p>
      <div className="border-foreground relative mt-6 aspect-video max-w-[60rem] border-3 bg-[var(--band)]">
        {file ? (
          <video
            src={file.url}
            controls
            playsInline
            className="size-full"
            aria-label={clip.title}
          />
        ) : (
          <p
            role={failed ? 'alert' : 'status'}
            className="absolute inset-0 flex flex-wrap content-center items-center justify-center gap-3 p-6 text-center text-white"
          >
            {failed ? (
              <>
                {m['dub.duet.done_failed']()}
                <Button
                  variant="outline"
                  className={BIG}
                  onClick={() => setAttempt((n) => n + 1)}
                >
                  {m['dub.studio.retry_load']()}
                </Button>
              </>
            ) : (
              <>
                <Loader2 className="size-5 animate-spin" />
                {m['dub.duet.mixing']()}
              </>
            )}
          </p>
        )}
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button
          className={BIG}
          disabled={!file}
          onClick={() => file && saveFile(file.file, file.file.name)}
        >
          <Download />
          {m['dub.studio.download']()}
        </Button>
        {file && canShareFile(file.file) && (
          <Button
            variant="outline"
            className={BIG}
            onClick={() =>
              void navigator
                .share({ files: [file.file], title: clip.title })
                .catch(() => {})
            }
          >
            <Share2 />
            {m['dub.studio.share']()}
          </Button>
        )}
        <Link
          href="/#clips"
          className={cn(buttonVariants({ variant: 'ghost' }), BIG)}
        >
          {m['dub.studio.play_another']()}
        </Link>
      </div>
    </section>
  );
}
