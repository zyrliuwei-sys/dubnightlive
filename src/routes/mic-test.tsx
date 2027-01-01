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
import { pageHead } from '@/lib/page-head';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { MicMeter } from '@/blocks/dubbing/mic-meter';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { Button, buttonVariants } from '@/components/ui/button';

const BIG = 'h-12 rounded-xl px-5 text-base font-semibold';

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
    <div className="bg-background text-foreground flex min-h-dvh flex-col">
      <Header />
      <main className="mx-auto grid w-full max-w-[89rem] flex-1 gap-14 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-20 lg:px-10">
        <div>
          <h1 className="font-display text-4xl leading-[1.02] font-extrabold tracking-[-0.02em] text-balance sm:text-6xl lg:text-8xl">
            {m['dub.mictest.title']()}
          </h1>
          <p className="text-muted-foreground mt-5 max-w-[34rem] text-lg sm:text-xl">
            {m['dub.mictest.description']()}
          </p>
          <div className="bg-card mt-8 rounded-xl p-5 sm:p-8">
            <p role="status" className="mb-3 font-semibold">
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
            <dl className="mt-8 grid grid-cols-[1fr_auto] gap-y-2">
              {(['record', 'share'] as const).map((key) => (
                <div key={key} className="contents">
                  <dt>{tDynamic(`dub.mictest.${key}`)}</dt>
                  <dd className="text-muted-foreground">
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
            className={cn(
              buttonVariants({ variant: 'secondary' }),
              BIG,
              'mt-8'
            )}
          >
            {m['dub.mictest.play']()}
          </Link>
        </div>
        <section className="lg:pt-4">
          <h2 className="font-display text-2xl leading-tight font-extrabold tracking-tight sm:text-4xl">
            {m['dub.mictest.fix_title']()}
          </h2>
          <dl className="mt-6 space-y-6">
            {(['permission', 'browser', 'device', 'busy'] as const).map(
              (fix) => (
                <div key={fix}>
                  <dt className="font-display text-lg font-bold font-stretch-125%">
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
    </div>
  );
}

export const Route = createFileRoute('/mic-test')({
  head: () =>
    pageHead({
      path: '/mic-test',
      title: m['dub.mictest.title'](),
      description: m['dub.mictest.description'](),
    }),
  component: MicTestPage,
});
