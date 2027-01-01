import { createFileRoute } from '@tanstack/react-router';
import { duetRoute } from '@/server/duets';

import { deleteDuet } from '@/modules/duets/service';
import { respOk } from '@/lib/resp';

// POST, so the owner token travels in the body and never in a URL.
const POST = ({
  request,
  params,
}: {
  request: Request;
  params: { id: string };
}) =>
  duetRoute(request, 1000, async () => {
    const body = await request.json().catch(() => null);
    await deleteDuet(params.id, String(body?.ownerToken ?? ''));
    return respOk();
  });

export const Route = createFileRoute('/api/duets/$id/delete')({
  server: { handlers: { POST } },
});
