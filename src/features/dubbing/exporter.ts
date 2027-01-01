/**
 * Puts the finished mix behind the original picture, on the device. The video
 * stream is copied packet by packet (no re-encoding); only the sound is
 * encoded, to AAC. The muxer and the AAC encoder load on first export.
 */
export async function exportMp4(
  videoBytes: ArrayBuffer,
  mix: AudioBuffer
): Promise<Blob> {
  const mb = await import('mediabunny');
  // Firefox and some Linux builds have no native AAC encoder.
  const audio = {
    numberOfChannels: mix.numberOfChannels,
    sampleRate: mix.sampleRate,
    bitrate: 128000,
  };
  if (!(await mb.canEncodeAudio('aac', audio))) {
    const { registerAacEncoder } = await import('@mediabunny/aac-encoder');
    registerAacEncoder();
  }

  const input = new mb.Input({
    formats: [mb.MP4],
    source: new mb.BufferSource(videoBytes),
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
      bitrate: audio.bitrate,
    });
    output.addVideoTrack(videoSource);
    output.addAudioTrack(audioSource);
    await output.start();

    const decoderConfig = (await track.getDecoderConfig()) ?? undefined;
    const copyPicture = async () => {
      for await (const packet of new mb.EncodedPacketSink(track).packets())
        await videoSource.add(packet, { decoderConfig });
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
