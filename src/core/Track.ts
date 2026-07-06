import { Color } from 'three'
import { Engine } from './Engine'
import { bus, state } from './Bus'

/**
 * Global mood track — fog color/density + grade uniforms keyed over master t.
 * One porcelain world, beginning to end. Two sanctioned excursions:
 *   · the PURPLE FLOOD when the key turns (chapter 4 → 5 doorway)
 *   · the WARM LIFT once the prism earns the spectrum (chapter 8+)
 * The final keys ease the world into the closing fade ("Hold. Fade. End.").
 */
interface Key { t: number; fog: number; d: number; vio: number; warm: number }

const KEYS: Key[] = [
  { t: 0.0,   fog: 0xf4f5f9, d: 0.0095, vio: 0,    warm: 0 },
  { t: 0.32,  fog: 0xf4f5f9, d: 0.0100, vio: 0,    warm: 0 },
  { t: 0.352, fog: 0xece7fb, d: 0.0125, vio: 0.12, warm: 0 },   // keyhole glow builds
  { t: 0.372, fog: 0xdccef9, d: 0.0165, vio: 0.5,  warm: 0 },   // the key turns — click
  { t: 0.392, fog: 0xc9b6f4, d: 0.0205, vio: 0.95, warm: 0 },   // PURPLE FLOOD through the door
  { t: 0.412, fog: 0xefe9f8, d: 0.0125, vio: 0.22, warm: 0 },   // inside — the room, calm
  { t: 0.45,  fog: 0xf4f4fa, d: 0.0105, vio: 0,    warm: 0 },
  { t: 0.69,  fog: 0xf6f6fb, d: 0.0100, vio: 0,    warm: 0 },
  { t: 0.712, fog: 0xfbfaff, d: 0.0085, vio: 0,    warm: 0 },   // cube-burst afterglow
  { t: 0.737, fog: 0xf6f3f2, d: 0.0095, vio: 0,    warm: 0.25 },// prism ignition — spectrum earned
  { t: 0.77,  fog: 0xf6f3f1, d: 0.0095, vio: 0,    warm: 0.55 },
  { t: 0.95,  fog: 0xf4f0f3, d: 0.0100, vio: 0,    warm: 0.5 },
  { t: 0.982, fog: 0xf2eff6, d: 0.0140, vio: 0.06, warm: 0.38 },// hold —
  { t: 1.0,   fog: 0xf1eef6, d: 0.0175, vio: 0.10, warm: 0.3 }, // fade. end.
]

const cA = new Color()
const cB = new Color()

export class MoodTrack {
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

    const vio = a.vio + (b.vio - a.vio) * s
    const warm = a.warm + (b.warm - a.warm) * s
    this.engine.grade.uViolet.value = vio
    this.engine.grade.uWarm.value = warm
    this.engine.setLightMood(vio, warm)

    // the spectrum is EARNED at the prism split (chapter 8) — nav logo goes polychrome
    const spectrum = t >= 0.737
    if (spectrum !== this.wasSpectrum) {
      this.wasSpectrum = spectrum
      state.spectrum = spectrum
      bus.emit('spectrum', spectrum)
    }
  }
}
