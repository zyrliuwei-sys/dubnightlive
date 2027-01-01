import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { getClip, otherRole } from '@/features/dubbing/clips';
import {
  deleteDuet,
  forgetOwner,
  loadDuetVoice,
  ownerToken,
  type DuetInfo,
} from '@/features/dubbing/duet';
import { Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Link } from '@/core/i18n/navigation';
import { ApiError, apiGet } from '@/lib/api-client';
import { pageHead } from '@/lib/page-head';
import { cn } from '@/lib/utils';
import { m } from '@/paraglide/messages.js';
import { useConfirm } from '@/hooks/use-confirm';
import { DuetFinal } from '@/blocks/dubbing/duet-final';
import { LinkBox } from '@/blocks/dubbing/invite';
import { Studio } from '@/blocks/dubbing/studio';
import { Footer } from '@/blocks/footer';
import { Header } from '@/blocks/header';
import { BIG, PageShell } from '@/components/page-shell';
import { Button, buttonVariants } from '@/components/ui/button';

function DuetPage() {
  const { id } = Route.useParams();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => setToken(ownerToken(id)), [id]);
  const key = ['duet', id];
  const query = useQuery({
    queryKey: key,
    queryFn: () => apiGet<DuetInfo>(`/api/duets/${id}`),
    retry: (count, error) => !(error instanceof ApiError) && count < 2,
    // Never swap the page under somebody who is recording.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: Infinity,
    // Only the inviter, who has nothing to do but wait, keeps checking.
    refetchInterval: (q) => (token && !q.state.data?.done ? 15_000 : false),
  });
  const duet = query.data;
  const clip = duet && getClip(duet.clipId);
  const known = clip && clip.version === duet.clipVersion ? clip : undefined;
  const answering = !!known && !duet!.done && !token;
  const voice = useQuery({
    queryKey: ['duet-voice', id],
    queryFn: () => loadDuetVoice(id, 'first', known!.durationMs),
    enabled: answering,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: Infinity,
  });

  let body;
  if (query.isPending) body = <Waiting />;
  else if (query.isError || !duet || !known || (answering && voice.isError))
    body = (
      <section className="page-x py-20">
        <h1 className="font-display text-4xl leading-none sm:text-5xl">
          {m['dub.duet.gone_title']()}
        </h1>
        <p role="alert" className="mt-5 max-w-[36rem] text-lg">
          {m['dub.duet.gone_body']()}
        </p>
        <div className="mt-7 flex flex-wrap gap-2">
          <Link href="/#clips" className={cn(buttonVariants(), BIG)}>
            {m['dub.mictest.play']()}
          </Link>
          <Button
            variant="outline"
            className={BIG}
            onClick={() => {
              void query.refetch();
              if (answering) void voice.refetch();
            }}
          >
            {m['dub.studio.retry_load']()}
          </Button>
        </div>
      </section>
    );
  else if (duet.done) body = <DuetFinal clip={known} duet={duet} />;
  else if (token)
    body = (
      <section className="page-x py-12 sm:py-20">
        <h1 className="font-display text-4xl leading-none text-balance sm:text-5xl">
          {m['dub.duet.wait_title']({
            theirs: known.roles[otherRole(duet.role)],
          })}
        </h1>
        <p className="mt-5 max-w-[36rem] text-lg">
          {m['dub.duet.wait_body']()}
        </p>
        <LinkBox id={id} />
      </section>
    );
  else if (voice.data)
    body = (
      <Studio
        clip={known}
        duet={{
          id,
          mine: otherRole(duet.role),
          partner: voice.data,
          lines: duet.lines,
          onSent: () => void queryClient.invalidateQueries({ queryKey: key }),
        }}
      />
    );
  else body = <Waiting />;

  return (
    <PageShell>
      <Header />
      <main>
        {body}
        {token && duet && (
          <DeleteDuet
            id={id}
            token={token}
            onDeleted={() => {
              setToken(null);
              queryClient.removeQueries({ queryKey: ['duet-voice', id] });
              void queryClient.resetQueries({ queryKey: key });
            }}
          />
        )}
      </main>
      <div className="pb-24 lg:pb-0">
        <Footer />
      </div>
    </PageShell>
  );
}

function Waiting() {
  return (
    <p role="status" className="page-x flex items-center gap-3 py-24 text-lg">
      <Loader2 className="size-5 animate-spin" />
      {m['dub.duet.loading']()}
    </p>
  );
}

function DeleteDuet({
  id,
  token,
  onDeleted,
}: {
  id: string;
  token: string;
  onDeleted: () => void;
}) {
  const { confirm, dialog } = useConfirm();
  const remove = useMutation({
    mutationFn: () => deleteDuet(id, token),
    onSuccess: () => {
      forgetOwner(id);
      toast.success(m['dub.duet.deleted']());
      onDeleted();
    },
    onError: (error: Error) => toast.error(error.message),
  });
  return (
    <div className="page-x pb-12">
      <Button
        variant="ghost"
        className={BIG}
        disabled={remove.isPending}
        onClick={async () => {
          if (
            await confirm({
              title: m['dub.duet.delete_title'](),
              description: m['dub.duet.delete_body'](),
              confirmLabel: m['dub.duet.delete'](),
              destructive: true,
            })
          )
            remove.mutate();
        }}
      >
        <Trash2 />
        {m['dub.duet.delete']()}
      </Button>
      {dialog}
    </div>
  );
}

export const Route = createFileRoute('/duet/$id')({
  head: ({ params }) =>
    pageHead({
      path: `/duet/${params.id}`,
      title: m['dub.duet.meta_title'](),
      description: m['dub.duet.meta_description'](),
      index: false,
    }),
  component: DuetPage,
});
