import { bus, state } from '../core/Bus'

/**
 * Procedural WebAudio bed + one-shot sfx (Blueprint §5 sound — synthesized, no assets).
 * Muted by default; opt-in via HUD toggle. Ducks when panels open.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private bedGain: GainNode | null = null
  private noiseFilter: BiquadFilterNode | null = null
  private droneA: OscillatorNode | null = null

  constructor() {
    bus.on('audio', (on: boolean) => {
      state.audioOn = on
      if (on) this.start()
      this.fadeMaster(on ? 0.5 : 0)
    })
    bus.on('spectrum', (on: boolean) => {
      // the earned spectrum lifts the bed — barely conscious, but felt
      if (!this.ctx) return
      const t = this.ctx.currentTime
      this.noiseFilter?.frequency.linearRampToValueAtTime(on ? 1150 : 900, t + 1.2)
      this.droneA?.frequency.linearRampToValueAtTime(on ? 58.3 : 55, t + 1.5)
    })
    bus.on('panel', (which: string | null) => this.duck(!!which))
    bus.on('dial', (open: boolean) => this.duck(open))
    bus.on('sfx', (name: string) => this.sfx(name))
  }

  private start(): void {
    if (this.ctx) { this.ctx.resume(); return }
    const ctx = new AudioContext()
    this.ctx = ctx
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(ctx.destination)

    this.bedGain = ctx.createGain()
    this.bedGain.gain.value = 0.5
    this.bedGain.connect(this.master)

    // airy noise bed
    const len = ctx.sampleRate * 2
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    let last = 0
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1
      last = (last + 0.02 * white) / 1.02 // pink-ish
      data[i] = last * 3
    }
    const noise = ctx.createBufferSource()
    noise.buffer = buf
    noise.loop = true
    this.noiseFilter = ctx.createBiquadFilter()
    this.noiseFilter.type = 'lowpass'
    this.noiseFilter.frequency.value = 900
    const ng = ctx.createGain()
    ng.gain.value = 0.05
    noise.connect(this.noiseFilter).connect(ng).connect(this.bedGain)
    noise.start()

    // detuned drone pair
    const dg = ctx.createGain()
    dg.gain.value = 0.045
    dg.connect(this.bedGain)
    this.droneA = ctx.createOscillator()
    this.droneA.frequency.value = 55
    const droneB = ctx.createOscillator()
    droneB.frequency.value = 55.6
    this.droneA.connect(dg); droneB.connect(dg)
    this.droneA.start(); droneB.start()
  }

  private fadeMaster(v: number): void {
    if (!this.ctx || !this.master) return
    this.master.gain.linearRampToValueAtTime(v, this.ctx.currentTime + 0.8)
  }

  private duck(on: boolean): void {
    if (!this.ctx || !this.bedGain) return
    this.bedGain.gain.linearRampToValueAtTime(on ? 0.16 : 0.5, this.ctx.currentTime + 0.4)
  }

  private tone(freq: number, dur: number, gain = 0.12, type: OscillatorType = 'sine', when = 0): void {
    if (!this.ctx || !this.master || !state.audioOn) return
    const t = this.ctx.currentTime + when
    const o = this.ctx.createOscillator()
    o.type = type
    o.frequency.value = freq
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(this.master)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  private sfx(name: string): void {
    switch (name) {
      case 'found': this.tone(880, 0.5, 0.1); this.tone(1320, 0.7, 0.07, 'sine', 0.08); break
      case 'stamp': this.tone(90, 0.28, 0.22, 'triangle'); this.tone(58, 0.4, 0.18, 'sine', 0.02); break
      case 'breach': this.tone(220, 0.9, 0.08); this.tone(440, 1.2, 0.05, 'sine', 0.1); break
      case 'prism': [523, 659, 784, 988, 1175].forEach((f, i) => this.tone(f, 0.8, 0.06, 'sine', i * 0.09)); break
      case 'thump': this.tone(48, 0.6, 0.3, 'sine'); break
      case 'key': this.tone(140, 0.2, 0.2, 'square'); this.tone(96, 0.5, 0.22, 'triangle', 0.12); break
      case 'click': this.tone(320, 0.12, 0.16, 'square'); this.tone(180, 0.3, 0.14, 'triangle', 0.04); break
      case 'solve': [392, 494, 587, 784].forEach((f, i) => this.tone(f, 0.7, 0.07, 'sine', i * 0.08)); break
      case 'success': [660, 880, 1100].forEach((f, i) => this.tone(f, 0.6, 0.09, 'sine', i * 0.11)); break
    }
  }
}
