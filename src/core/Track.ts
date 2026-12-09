import { Color } from 'three'
import { Engine } from './Engine'
import { bus, state } from './Bus'

/** Global mood track — fog color/density + grade uniforms keyed over master t (Blueprint §5). */
interface Key { t: number; fog: number; d: number; dark: number; warm: number }

const KEYS: Key[] = [
  { t: 0.0,   fog: 0xf4f5f9, d: 0.0095, dark: 0, warm: 0 },
  { t: 0.10,  fog: 0xf4f5f9, d: 0.010, dark: 0, warm: 0 },
  { t: 0.16,  fog: 0xdfe2f2, d: 0.015, dark: 0, warm: 0 },   // storm dims
  { t: 0.215, fog: 0xcfd3ec, d: 0.019, dark: 0, warm: 0 },   // approach waterline
  { t: 0.235, fog: 0x0a0e2e, d: 0.036, dark: 1, warm: 0 },   // submerged
  { t: 0.42,  fog: 0x070a1f, d: 0.026, dark: 1, warm: 0 },   // engine hall — architecture must read
  { t: 0.455, fog: 0x101534, d: 0.028, dark: 0.85, warm: 0 },// rising, glow above
  { t: 0.472, fog: 0xf4f5f9, d: 0.012, dark: 0, warm: 0 },   // breach!
  { t: 0.60,  fog: 0xf4f5f9, d: 0.010, dark: 0, warm: 0 },
  { t: 0.645, fog: 0xf6f3f2, d: 0.0095, dark: 0, warm: 0.55 },// prism ignition warms world
  { t: 0.90,  fog: 0xf6f2ee, d: 0.0095, dark: 0, warm: 0.55 },
  { t: 0.94,  fog: 0xf1eef7, d: 0.011, dark: 0, warm: 0.4 }, // key room, calm
  { t: 1.0,   fog: 0xf1eef7, d: 0.011, dark: 0, warm: 0.4 },
]

const cA = new Color()
const cB = new Color()

export class MoodTrack {
  private wasDark = false
  private wasSpectrum = false

  constructor(private engine: Engine) {}

  update(): void {
    const t = state.t
    let i = 0
    while (i < KEYS.length - 2 && KEYS[i + 1].t < t) i++
    const a = KEYS[i]
    const b = KEYS[i + 1]
    const u0 = (t - a.t) / Math.max(b.t - a.t, 1e-5)
    const u = Math.min(1, Math.max(0, u0))
    const s = u * u * (3 - 2 * u)

    cA.setHex(a.fog); cB.setHex(b.fog)
    cA.lerp(cB, s)
    this.engine.fog.color.copy(cA)
    ;(this.engine.scene.background as Color).copy(cA)
    this.engine.fog.density = a.d + (b.d - a.d) * s

    const dark = a.dark + (b.dark - a.dark) * s
    const warm = a.warm + (b.warm - a.warm) * s
    this.engine.grade.uDark.value = dark
    this.engine.grade.uWarm.value = warm
    this.engine.setLightMood(dark, warm)

    const isDark = dark > 0.5
    if (isDark !== this.wasDark) {
      this.wasDark = isDark
      state.darkAct = isDark
      bus.emit('darkact', isDark)
    }
    const spectrum = t >= 0.62
    if (spectrum !== this.wasSpectrum) {
      this.wasSpectrum = spectrum
      state.spectrum = spectrum
      bus.emit('spectrum', spectrum)
    }
  }
}
