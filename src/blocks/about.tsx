import { m } from '@/paraglide/messages.js';

export function About() {
  return (
    <section className="px-4 pb-20 sm:px-6 sm:pb-28 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <h2 className="font-display text-3xl leading-[1.05] font-extrabold tracking-tight sm:text-5xl">
          {m['dub.about.title']()}
        </h2>
        <p className="mt-6 max-w-[46rem] text-2xl leading-snug font-medium text-balance sm:text-3xl">
          {m['dub.about.lead']()}
        </p>
        <div className="text-muted-foreground mt-8 space-y-5 text-lg leading-relaxed lg:columns-2 lg:gap-14 lg:space-y-0 lg:[&_p+p]:mt-5">
          <p>{m['dub.about.p1']()}</p>
          <p>{m['dub.about.p2']()}</p>
          <p>{m['dub.about.p3']()}</p>
          <p>{m['dub.about.p4']()}</p>
        </div>
      </div>
    </section>
  );
}
