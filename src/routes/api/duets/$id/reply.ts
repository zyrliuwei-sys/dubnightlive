import { createFileRoute } from '@tanstack/react-router';
import { duetRoute, readVoiceForm } from '@/server/duets';

import { answerDuet } from '@/modules/duets/service';
import { respOk } from '@/lib/resp';

const POST = ({
  request,
  params,
}: {
  request: Request;
  params: { id: string };
}) =>
  duetRoute(request, 3000, async () => {
    await answerDuet(params.id, (await readVoiceForm(request)).voice);
    return respOk();
  });

export const Route = createFileRoute('/api/duets/$id/reply')({
  server: { handlers: { POST } },
});
