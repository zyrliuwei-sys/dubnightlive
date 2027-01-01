type Mediabunny = typeof import('mediabunny');

/** Firefox and some Linux builds have no native AAC encoder. */
async function prepareAac(mb: Mediabunny, sound: AudioBuffer, bitrate: number) {
  const ready = await mb.canEncodeAudio('aac', {
    numberOfChannels: sound.numberOfChannels,
    sampleRate: sound.sampleRate,
    bitrate,
  });
  if (ready) return;
  const { registerAacEncoder } = await import('@mediabunny/aac-encoder');
  registerAacEncoder();
}

/** One voice as a small M4A, for sending to the other half of a duet. */
export async function encodeVoice(voice: AudioBuffer): Promise<Blob> {
  const mb = await import('mediabunny');
  const bitrate = 96000;
  await prepareAac(mb, voice, bitrate);
  const target = new mb.BufferTarget();
  const output = new mb.Output({
    format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }),
    target,
  });
  const source = new mb.AudioBufferSource({ codec: 'aac', bitrate });
  output.addAudioTrack(source);
  await output.start();
  await source.add(voice);
  source.close();
  await output.finalize();
  if (!target.buffer) throw new Error('Encoding produced no file');
  return new Blob([target.buffer], { type: 'audio/mp4' });
}

/**
 * Puts the finished mix behind the original picture, on the device. The video
 * stream is copied packet by packet (no re-encoding); only the sound is
 * encoded, to AAC. The muxer and the AAC encoder load on first export.
 */
export async function exportMp4(video: Blob, mix: AudioBuffer): Promise<Blob> {
  const mb = await import('mediabunny');
  const bitrate = 128000;
  await prepareAac(mb, mix, bitrate);

  const input = new mb.Input({
    formats: mb.ALL_FORMATS,
    source: new mb.BlobSource(video),
  });
  try {
    const track = await input.getPrimaryVideoTrack();
    const codec = await track?.getCodec();
    if (!track || !codec) throw new Error('The clip has no readable video');

    const target = new mb.BufferTarget();
    const output = new mb.Output({
      format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }),
      target,
    });
    const videoSource = new mb.EncodedVideoPacketSource(codec);
    const audioSource = new mb.AudioBufferSource({
      codec: 'aac',
      bitrate,
    });
    // Phones store upright video sideways plus a rotation flag.
    output.addVideoTrack(videoSource, { rotation: await track.getRotation() });
    output.addAudioTrack(audioSource);
    await output.start();

    const decoderConfig = (await track.getDecoderConfig()) ?? undefined;
    // Some edited files start a few frames before zero, which MP4 can't hold.
    const shift = Math.max(0, -(await track.getFirstTimestamp()));
    const copyPicture = async () => {
      for await (const packet of new mb.EncodedPacketSink(track).packets())
        await videoSource.add(
          shift
            ? packet.clone({ timestamp: packet.timestamp + shift })
            : packet,
          { decoderConfig }
        );
      videoSource.close();
    };
    const encodeSound = async () => {
      await audioSource.add(mix);
      audioSource.close();
    };
    await Promise.all([copyPicture(), encodeSound()]);
    await output.finalize();
    if (!target.buffer) throw new Error('Export produced no file');
    return new Blob([target.buffer], { type: 'video/mp4' });
  } finally {
    input.dispose();
  }
}

export function canShareFile(file: File): boolean {
  return (
    typeof navigator !== 'undefined' &&
    !!navigator.canShare?.({ files: [file] }) &&
    typeof navigator.share === 'function'
  );
}

export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give slow mobile browsers time to pick the file up before it goes away.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
