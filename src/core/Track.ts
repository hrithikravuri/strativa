import { Color } from 'three'
import { Engine } from './Engine'
import { bus, state } from './Bus'

/**
 * Global mood track — fog color/density + grade uniforms keyed over master t.
 * One porcelain world, beginning to end. Three sanctioned excursions:
 *   · the WARMING WALK across the bridge (ch 4) — "lighting becomes warmer,
 *     purple accents become stronger" (brief, verbatim)
 *   · the DARK ACT beneath the waterline (ch 6–8) — navy holographic engine
 *   · the WARM LIFT once the prism earns the spectrum (ch 9+)
 */
interface Key { t: number; fog: number; d: number; vio: number; warm: number }

const KEYS: Key[] = [
  { t: 0.0,   fog: 0xf5f6fa, d: 0.0085, vio: 0,    warm: 0 },    // one page in a white void
  { t: 0.075, fog: 0xf2f1fa, d: 0.0105, vio: 0.08, warm: 0 },    // vortex thickens the air
  { t: 0.098, fog: 0xe9e4f8, d: 0.0165, vio: 0.22, warm: 0 },    // inside the funnel
  { t: 0.112, fog: 0xf4f5f9, d: 0.0095, vio: 0,    warm: 0 },    // exit — the crowd field, clean white
  { t: 0.26,  fog: 0xf4f5f9, d: 0.0098, vio: 0.04, warm: 0 },    // selection — cool precision
  { t: 0.30,  fog: 0xf3f2f8, d: 0.0100, vio: 0.08, warm: 0.06 }, // bridge begins
  { t: 0.385, fog: 0xefe6f4, d: 0.0115, vio: 0.34, warm: 0.30 }, // far shore — warm violet hour
  { t: 0.415, fog: 0xf6f4fa, d: 0.0092, vio: 0.10, warm: 0.16 }, // the board — brilliance returns
  { t: 0.50,  fog: 0xf5f4f9, d: 0.0095, vio: 0.06, warm: 0.12 }, // pull-back
  { t: 0.545, fog: 0xdfe3f2, d: 0.0125, vio: 0.10, warm: 0 },    // approaching the waterline
  { t: 0.575, fog: 0x9aa2d8, d: 0.0200, vio: 0.28, warm: 0 },    // the dive
  { t: 0.60,  fog: 0x141a4a, d: 0.0260, vio: 0.34, warm: 0 },    // beneath — the engine hall
  { t: 0.685, fog: 0x10164a, d: 0.0240, vio: 0.30, warm: 0 },
  { t: 0.735, fog: 0x565e9e, d: 0.0180, vio: 0.18, warm: 0 },    // rising
  { t: 0.762, fog: 0xf1f0f8, d: 0.0100, vio: 0.04, warm: 0.05 }, // breach into light
  { t: 0.786, fog: 0xf6f3f2, d: 0.0095, vio: 0,    warm: 0.28 }, // prism ignition — spectrum earned
  { t: 0.82,  fog: 0xf6f3f1, d: 0.0095, vio: 0,    warm: 0.55 },
  { t: 0.93,  fog: 0xf4f0f3, d: 0.0100, vio: 0,    warm: 0.45 },
  { t: 0.975, fog: 0xf2eff6, d: 0.0135, vio: 0.06, warm: 0.35 }, // hold —
  { t: 1.0,   fog: 0xf1eef6, d: 0.0170, vio: 0.10, warm: 0.28 }, // fade. end.
]

const cA = new Color()
const cB = new Color()

export class MoodTrack {
  private wasSpectrum = false
  private wasDark = false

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

    // These keys were authored for the porcelain world, where vio meant "violet hour" and
    // warm meant "golden hour" — moods painted OVER an already-white frame. In Carbon &
    // Sodium the same two numbers drive a heat flood, and sodium is the only hue there is,
    // so at their original amplitudes (vio 0.34, warm 0.55) they wash the entire world
    // sepia and destroy the scarcity the direction runs on. The RHYTHM is still right —
    // which chapters breathe open and which close down — so keep the curve and cut the
    // gain. Sodium stays a light: it comes from emitters and their bloom, not from a
    // full-frame multiply.
    const FLOOD_GAIN = 0.22
    const WARM_GAIN = 0.30
    const vio = (a.vio + (b.vio - a.vio) * s) * FLOOD_GAIN
    const warm = (a.warm + (b.warm - a.warm) * s) * WARM_GAIN
    this.engine.grade.uViolet.value = vio
    this.engine.grade.uWarm.value = warm
    this.engine.setLightMood(vio, warm)

    // dark act (engine hall) — HUD inverts to stay legible
    const dark = t >= 0.567 && t <= 0.752
    if (dark !== this.wasDark) {
      this.wasDark = dark
      state.darkAct = dark
      bus.emit('darkact', dark)
    }

    // the spectrum is EARNED at the prism split (chapter 9) — nav logo goes polychrome
    const spectrum = t >= 0.786
    if (spectrum !== this.wasSpectrum) {
      this.wasSpectrum = spectrum
      state.spectrum = spectrum
      bus.emit('spectrum', spectrum)
    }
  }
}
