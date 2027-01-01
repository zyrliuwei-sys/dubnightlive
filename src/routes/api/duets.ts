import { createFileRoute } from '@tanstack/react-router';
import { getClip } from '@/features/dubbing/clips';
import { lineLimit } from '@/features/dubbing/rewrites';
import { duetRoute, readVoiceForm } from '@/server/duets';

import {
  createDuet,
  DuetError,
  removeExpiredDuets,
} from '@/modules/duets/service';
import { respData } from '@/lib/resp';

const POST = ({ request }: { request: Request }) =>
  duetRoute(request, 5000, async () => {
    const { form, voice } = await readVoiceForm(request);
    const clip = getClip(String(form.get('clipId')));
    const role = form.get('role');
    if (!clip || (role !== 'A' && role !== 'B'))
      throw new DuetError('That scene does not exist.', 400);
    let lines: unknown;
    try {
      lines = JSON.parse(String(form.get('lines')));
    } catch {
      lines = null;
    }
    if (!Array.isArray(lines))
      throw new DuetError('The script could not be read.', 400);
    const script = clip.cues.map((cue, i) =>
      typeof lines[i] === 'string' ? lines[i].slice(0, lineLimit(cue)) : ''
    );
    await removeExpiredDuets();
    return respData(
      await createDuet({
        clipId: clip.id,
        clipVersion: clip.version,
        role,
        lines: script,
        voice,
      })
    );
  });

export const Route = createFileRoute('/api/duets')({
  server: { handlers: { POST } },
});
