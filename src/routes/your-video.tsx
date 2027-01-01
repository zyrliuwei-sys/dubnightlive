import { useCallback, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import type { Clip, Cue } from '@/features/dubbing/clips';
import {
  loadOwnMedia,
  openOwnVideo,
  OwnVideoError,
} from '@/features/dubbing/own-video';
import { FileVideo, Loader2 } from 'lucide-react';

import { tDynamic } from '@/core/i18n/dynamic';
import { envConfigs } from '@/config';
import { pageHead } from '@/lib/page-head';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { Studio } from '@/blocks/dubbing/studio';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { BIG, PageShell, TITLE } from '@/components/page-shell';
import { Button } from '@/components/ui/button';

const STEPS = ['pick', 'write', 'record'] as const;

function YourVideoPage() {
  const [video, setVideo] = useState<{ file: File; clip: Clip } | null>(null);
  return (
    <PageShell>
      <Header />
      <main>
        {video ? (
          <OwnStudio
            file={video.file}
            clip={video.clip}
            onReset={() => setVideo(null)}
          />
        ) : (
          <Picker onPick={(file, clip) => setVideo({ file, clip })} />
        )}
        <section className="page-x border-foreground border-t-2 py-16 sm:py-24">
          <h2 className={TITLE}>{m['dub.own.how_title']()}</h2>
          <ol className="mt-10 grid gap-x-16 gap-y-10 md:grid-cols-3">
            {STEPS.map((step) => (
              <li key={step}>
                <h3 className="font-display text-2xl">
                  {tDynamic(`dub.own.how.${step}.title`)}
                </h3>
                <p className="mt-3 text-lg leading-relaxed">
                  {tDynamic(`dub.own.how.${step}.body`)}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <div className="pb-24 lg:pb-0">
        <Footer />
      </div>
    </PageShell>
  );
}

function OwnStudio({
  file,
  clip,
  onReset,
}: {
  file: File;
  clip: Clip;
  onReset: () => void;
}) {
  const [cues, setCues] = useState<Cue[]>([]);
  const load = useCallback(
    (signal: AbortSignal) => loadOwnMedia(file, signal),
    [file]
  );
  return <Studio clip={clip} own={{ load, cues, onCues: setCues, onReset }} />;
}

function Picker({ onPick }: { onPick: (file: File, clip: Clip) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const open = useMutation({
    mutationFn: async (file: File) => ({
      file,
      clip: await openOwnVideo(file, {
        A: m['dub.own.voice_a'](),
        B: m['dub.own.voice_b'](),
      }),
    }),
    onSuccess: ({ file, clip }) => onPick(file, clip),
  });
  const problem =
    open.error &&
    (open.error instanceof OwnVideoError ? open.error.problem : 'unreadable');
  return (
    <section className="page-x pt-10 pb-16 sm:pt-14 sm:pb-24">
      <h1 className="font-display max-w-[76rem] text-4xl leading-none text-balance sm:text-6xl lg:text-7xl">
        {m['dub.own.title']()}
      </h1>
      <p className="mt-6 max-w-[42rem] text-xl">{m['dub.own.intro']()}</p>
      <div
        className={cn(
          'border-foreground mt-8 flex max-w-[60rem] flex-col items-start gap-4 border-3 border-dashed p-6 sm:p-10',
          over && 'bg-muted'
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const file = e.dataTransfer.files[0];
          if (file && !open.isPending) open.mutate(file);
        }}
      >
        <input
          ref={input}
          type="file"
          accept="video/*"
          className="sr-only"
          tabIndex={-1}
          aria-label={m['dub.own.choose']()}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) open.mutate(file);
          }}
        />
        <Button
          className={BIG}
          disabled={open.isPending}
          onClick={() => input.current?.click()}
        >
          {open.isPending ? (
            <Loader2 className="animate-spin" />
          ) : (
            <FileVideo />
          )}
          {open.isPending ? m['dub.own.opening']() : m['dub.own.choose']()}
        </Button>
        <p className="text-base">{m['dub.own.limits']()}</p>
        {problem && (
          <p role="alert" className="border-pen border-2 p-4 text-base">
            {tDynamic(`dub.own.problem.${problem}`)}
          </p>
        )}
      </div>
      <p className="mt-5 max-w-[42rem] text-base">{m['dub.own.rights']()}</p>
    </section>
  );
}

export const Route = createFileRoute('/your-video')({
  head: () =>
    pageHead({
      path: '/your-video',
      title: m['dub.own.meta_title']({ appName: envConfigs.app_name }),
      description: m['dub.own.meta_description'](),
    }),
  component: YourVideoPage,
});
