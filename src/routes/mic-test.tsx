import { useEffect, useRef, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { canShareFile } from '@/features/dubbing/exporter';
import { canRecord } from '@/features/dubbing/media';
import {
  MicError,
  Microphone,
  type MicErrorKind,
} from '@/features/dubbing/recorder';
import { useMicLevel } from '@/features/dubbing/use-mic-level';
import { Mic, Square } from 'lucide-react';

import { tDynamic } from '@/core/i18n/dynamic';
import { Link } from '@/core/i18n/navigation';
import { envConfigs } from '@/config';
import { pageHead } from '@/lib/page-head';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { MicMeter } from '@/blocks/dubbing/mic-meter';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { BIG, PageShell } from '@/components/page-shell';
import { Button, buttonVariants } from '@/components/ui/button';

function MicTestPage() {
  const [mic, setMic] = useState<Microphone | null>(null);
  const [problem, setProblem] = useState<
    `mic-${MicErrorKind}` | 'unsupported' | null
  >(null);
  const [support, setSupport] = useState<{
    record: boolean;
    share: boolean;
  } | null>(null);
  const release = useRef<(() => void) | null>(null);
  const { step, heard } = useMicLevel(mic);

  const stop = () => {
    release.current?.();
    release.current = null;
    setMic(null);
  };
  const start = async () => {
    setProblem(null);
    if (!canRecord()) return setProblem('unsupported');
    const context = new AudioContext();
    let cancelled = false;
    release.current = () => {
      cancelled = true;
      void context.close();
    };
    try {
      const opened = await Microphone.open(context);
      if (cancelled) return opened.close();
      opened.onLost = stop;
      release.current = () => {
        opened.close();
        void context.close();
      };
      setMic(opened);
    } catch (error) {
      void context.close();
      release.current = null;
      setProblem(`mic-${error instanceof MicError ? error.kind : 'failed'}`);
    }
  };

  useEffect(() => {
    setSupport({
      record: canRecord(),
      share: canShareFile(new File([''], 'dub.mp4', { type: 'video/mp4' })),
    });
    const onHidden = () => {
      if (document.hidden) stop();
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      release.current?.();
      release.current = null;
    };
  }, []);

  return (
    <PageShell>
      <Header />
      <main className="lg:page-x grid flex-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="max-lg:page-x py-12 sm:py-16 lg:pr-16">
          <h1 className="font-display text-4xl leading-none text-balance sm:text-7xl">
            {m['dub.mictest.headline']()}
          </h1>
          <p className="mt-5 max-w-[34rem] text-lg sm:text-xl">
            {m['dub.mictest.description']()}
          </p>
          <div className="border-foreground mt-8 border-3 p-5 sm:p-8">
            <p role="status" className="mb-3 text-lg font-bold">
              {mic && heard
                ? m['dub.mic.heard']()
                : m['dub.mic.say_something']()}
            </p>
            <MicMeter step={step} />
            <Button
              className={cn(BIG, 'mt-5 w-full')}
              variant={mic ? 'outline' : 'default'}
              onClick={mic ? stop : start}
            >
              {mic ? <Square /> : <Mic />}
              {mic ? m['dub.mictest.stop']() : m['dub.mictest.start']()}
            </Button>
            {problem && (
              <p role="alert" className="mt-4 text-sm leading-relaxed">
                {tDynamic(`dub.notice.${problem}`)}
              </p>
            )}
          </div>
          {support && (
            <h2 className="mt-8 text-lg font-bold">
              {m['dub.mictest.support']()}
            </h2>
          )}
          {support && (
            <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-6 gap-y-2 text-lg">
              {(['record', 'share'] as const).map((key) => (
                <div key={key} className="contents">
                  <dt>{tDynamic(`dub.mictest.${key}`)}</dt>
                  <dd className="font-bold">
                    {support[key]
                      ? m['dub.mictest.yes']()
                      : m['dub.mictest.no']()}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <Link
            href="/#clips"
            className={cn(buttonVariants({ variant: 'outline' }), BIG, 'mt-8')}
          >
            {m['dub.mictest.play']()}
          </Link>
        </div>
        <section className="max-lg:page-x border-foreground py-12 max-lg:border-t-2 sm:py-16 lg:border-l-2 lg:pl-14">
          <h2 className="font-display text-3xl leading-none text-balance sm:text-4xl">
            {m['dub.mictest.fix_title']()}
          </h2>
          <dl className="mt-6 space-y-6">
            {(['permission', 'browser', 'device', 'busy'] as const).map(
              (fix) => (
                <div key={fix}>
                  <dt className="text-xl font-bold">
                    {tDynamic(`dub.mictest.fix.${fix}.title`)}
                  </dt>
                  <dd className="text-muted-foreground mt-1.5 max-w-[36rem] text-lg leading-relaxed">
                    {tDynamic(`dub.mictest.fix.${fix}.body`)}
                  </dd>
                </div>
              )
            )}
          </dl>
        </section>
      </main>
      <Footer />
    </PageShell>
  );
}

export const Route = createFileRoute('/mic-test')({
  head: () =>
    pageHead({
      path: '/mic-test',
      title: m['dub.mictest.meta_title']({ appName: envConfigs.app_name }),
      description: m['dub.mictest.meta_description'](),
    }),
  component: MicTestPage,
});
