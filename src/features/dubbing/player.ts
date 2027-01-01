/**
 * Plays the silent video with Web Audio tracks locked to it. The picture is
 * the clock: whenever it starts, stalls or jumps, the sound is re-cued from
 * video.currentTime.
 */
export class SyncPlayer {
  onEnded: (() => void) | null = null;
  private readonly voiceGain: GainNode;
  private readonly backingGain: GainNode;
  private readonly partnerGain: GainNode;
  private voice: AudioBuffer | null = null;
  private nodes: AudioBufferSourceNode[] = [];
  private wanted = false;
  private readonly abort = new AbortController();

  constructor(
    private readonly video: HTMLVideoElement,
    private readonly context: AudioContext,
    private readonly backing: AudioBuffer,
    /** The other person's finished recording, in a remote duet. */
    private readonly partner: AudioBuffer | null = null
  ) {
    this.voiceGain = context.createGain();
    this.backingGain = context.createGain();
    this.partnerGain = context.createGain();
    this.voiceGain.connect(context.destination);
    this.backingGain.connect(context.destination);
    this.partnerGain.connect(context.destination);
    const { signal } = this.abort;
    video.addEventListener('playing', () => this.cue(), { signal });
    video.addEventListener('waiting', () => this.silence(), { signal });
    video.addEventListener('pause', () => this.silence(), { signal });
    video.addEventListener(
      'ended',
      () => {
        this.wanted = false;
        this.silence();
        this.onEnded?.();
      },
      { signal }
    );
  }

  setVoice(voice: AudioBuffer | null) {
    this.voice = voice;
    if (this.nodes.length) this.cue();
  }

  setLevels(levels: { voice: number; backing: number; partner: number }) {
    const now = this.context.currentTime;
    this.voiceGain.gain.setTargetAtTime(levels.voice, now, 0.02);
    this.backingGain.gain.setTargetAtTime(levels.backing, now, 0.02);
    this.partnerGain.gain.setTargetAtTime(levels.partner, now, 0.02);
  }

  async play(fromMs?: number) {
    await this.context.resume();
    if (fromMs !== undefined) this.video.currentTime = fromMs / 1000;
    else if (this.video.ended) this.video.currentTime = 0;
    this.wanted = true;
    await this.video.play();
  }

  pause() {
    this.wanted = false;
    this.video.pause();
    this.silence();
  }

  seek(ms: number) {
    this.silence();
    this.video.currentTime = ms / 1000;
    // A playing video fires `playing` again after the jump, which re-cues.
  }

  dispose() {
    this.abort.abort();
    this.pause();
    this.voiceGain.disconnect();
    this.backingGain.disconnect();
    this.partnerGain.disconnect();
  }

  private silence() {
    for (const node of this.nodes) {
      node.stop();
      node.disconnect();
    }
    this.nodes = [];
  }

  private cue() {
    this.silence();
    if (!this.wanted) return;
    const offset = this.video.currentTime;
    for (const [buffer, gain] of [
      [this.backing, this.backingGain],
      [this.voice, this.voiceGain],
      [this.partner, this.partnerGain],
    ] as const) {
      if (!buffer || offset >= buffer.duration) continue;
      const node = this.context.createBufferSource();
      node.buffer = buffer;
      node.connect(gain);
      node.start(0, offset);
      this.nodes.push(node);
    }
  }
}
