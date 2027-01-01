import { createFileRoute } from '@tanstack/react-router';
import { duetRoute } from '@/server/duets';

import { getDuetVoice } from '@/modules/duets/service';

const GET = ({
  request,
  params,
}: {
  request: Request;
  params: { id: string };
}) =>
  duetRoute(request, 0, async () => {
    const reply = new URL(request.url).searchParams.get('part') === 'reply';
    return new Response(
      await getDuetVoice(params.id, reply ? 'reply' : 'first'),
      {
        headers: {
          'Content-Type': 'audio/mp4',
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      }
    );
  });

export const Route = createFileRoute('/api/duets/$id/voice')({
  server: { handlers: { GET } },
});
