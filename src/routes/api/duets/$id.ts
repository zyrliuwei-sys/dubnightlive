import { createFileRoute } from '@tanstack/react-router';
import { duetRoute } from '@/server/duets';

import { getDuet, removeExpiredDuets } from '@/modules/duets/service';
import { respData } from '@/lib/resp';

const GET = ({
  request,
  params,
}: {
  request: Request;
  params: { id: string };
}) =>
  duetRoute(request, 0, async () => {
    await removeExpiredDuets();
    return respData(await getDuet(params.id), {
      headers: { 'Cache-Control': 'no-store' },
    });
  });

export const Route = createFileRoute('/api/duets/$id')({
  server: { handlers: { GET } },
});
