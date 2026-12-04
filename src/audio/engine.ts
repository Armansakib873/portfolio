/**
 * WebAudio engine (plan 6.7). Every sound is synthesized: no files to load,
 * no licenses. One AudioContext, created only inside a user gesture (browser
 * autoplay policy): master gain → gentle compressor → speakers.
 */
export type AudioState = 'locked' | 'off' | 'running';

class Engine {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  noise: AudioBuffer | null = null;
  private enabled = false;
  private listeners = new Set<(s: AudioState) => void>();

  get state(): AudioState {
    if (!this.ctx) return 'locked';
    return this.enabled ? 'running' : 'off';
  }

  onChange(l: (s: AudioState) => void): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  private emit() {
    for (const l of this.listeners) l(this.state);
  }

  /** Must be called synchronously inside a user gesture (click / key). */
  unlock(): void {
    if (this.ctx || typeof AudioContext === 'undefined') {
      void this.ctx?.resume();
      return;
    }
    const ctx = new AudioContext();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 4;
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(comp).connect(ctx.destination);
    // Two seconds of white noise, reused by every noisy voice.
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.ctx = ctx;
    this.master = master;
    this.noise = noise;
    void ctx.resume();
    this.emit();
  }

  setEnabled(on: boolean): void {
    if (!this.ctx || !this.master || on === this.enabled) return;
    this.enabled = on;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(on ? 0.8 : 0, t, 0.25);
    if (on) void this.ctx.resume();
    this.emit();
  }

  /** True when sounds should actually be produced. */
  get live(): boolean {
    return this.enabled && !!this.ctx && this.ctx.state === 'running';
  }

  /** Pause/resume with tab visibility. */
  suspend(hidden: boolean): void {
    if (!this.ctx) return;
    void (hidden ? this.ctx.suspend() : this.enabled ? this.ctx.resume() : undefined);
  }
}

export const audio = new Engine();
