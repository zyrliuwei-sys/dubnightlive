import { envConfigs } from '@/config';
import { m } from '@/paraglide/messages.js';
import { TITLE } from '@/components/page-shell';

export function About() {
  return (
    <section className="page-x border-foreground border-t-2 py-20 sm:py-28">
      <h2 className={TITLE}>{m['dub.about.title']()}</h2>
      <p className="mt-6 max-w-[52rem] text-2xl leading-snug font-bold tracking-[-0.03em] text-balance sm:text-3xl">
        {m['dub.about.lead']()}
      </p>
      <div className="mt-10 max-w-[72rem] space-y-5 text-lg leading-relaxed lg:columns-2 lg:gap-16 lg:space-y-0 lg:[&_p+p]:mt-5">
        <p>{m['dub.about.p1']()}</p>
        <p>{m['dub.about.p2']()}</p>
        <p>{m['dub.about.p3']()}</p>
        <p>{m['dub.about.p4']()}</p>
        <p>{m['dub.about.p5']()}</p>
        <p>{m['dub.about.p6']({ appName: envConfigs.app_name })}</p>
      </div>
    </section>
  );
}
