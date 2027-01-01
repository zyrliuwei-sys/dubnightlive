import { DuetError, MAX_VOICE_BYTES } from '@/modules/duets/service';
import { enforceMinIntervalRateLimit } from '@/lib/rate-limit';
import { respErr } from '@/lib/resp';

/** Form fields around the recording are tiny. */
const MAX_BODY = MAX_VOICE_BYTES + 16 * 1024;

/** The form with its recording, refused before buffering when oversized. */
export async function readVoiceForm(request: Request) {
  const declared = Number(request.headers.get('content-length'));
  if (!declared) throw new DuetError('Missing recording size.', 411);
  if (declared > MAX_BODY)
    throw new DuetError('That recording is too large.', 413);
  const form = await request.formData().catch(() => null);
  const file = form?.get('voice');
  if (!form || !(file instanceof File))
    throw new DuetError('The recording is missing.', 400);
  return { form, voice: new Uint8Array(await file.arrayBuffer()) };
}

/** Per-IP limit plus one place that turns failures into safe messages. */
export async function duetRoute(
  request: Request,
  intervalMs: number,
  run: () => Promise<Response>
): Promise<Response> {
  const limited = enforceMinIntervalRateLimit(request, {
    intervalMs,
    keyPrefix: 'duet',
  });
  if (limited) return limited;
  try {
    return await run();
  } catch (error) {
    if (error instanceof DuetError)
      return respErr(error.message, { status: error.status });
    console.error('Duet request failed', error);
    return respErr('Something went wrong. Please try again.', { status: 500 });
  }
}
