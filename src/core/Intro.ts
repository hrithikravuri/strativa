import { state } from './Bus'

/**
 * The load-in IS Chapter 01, played as a tunnel into the experience:
 *   loading veil → the paper vortex gathers and spins slowly → the camera
 *   dives through the funnel → and lands on Chapter 02 (the crowd / search).
 *
 * It drives the master scroll value `state.t` directly. Chapter 01 lives in
 * t∈[0,0.10]; the intro carries just past that boundary so the visitor emerges
 * over the crowd, then takes control and scrolls forward from there.
 */
export class Intro {
  onDone?: () => void
  private p = 0
  private running = false
  private dur = 6.4 // a very slow, unhurried spin before the dive
  /** where the intro deposits the visitor — early Chapter 02, the crowd reveal */
  private landT = 0.104

  /** called once assets are ready (fonts + first frame + min dwell) */
  begin(): void {
    if (state.reducedMotion) { this.finishAt(0); return } // no motion → start at the top, scroll normally
    this.running = true
    this.p = 0
  }

  update(dt: number): void {
    if (!state.intro) return
    if (!this.running) { state.t = 0; state.tRaw = 0; return } // hold the lone page behind the veil
    this.p = Math.min(1, this.p + dt / this.dur)
    const t = this.curve(this.p)
    state.t = t
    state.tRaw = t
    if (this.p >= 1) this.finishAt(this.landT)
  }

  private finishAt(t: number): void {
    state.intro = false
    state.t = t
    state.tRaw = t
    this.running = false
    this.onDone?.()
  }

  /** monotonic: hold → very slow gather & spin → deliberate plunge to the
   *  bottom of the funnel → punch through into Chapter 02 */
  private curve(p: number): number {
    const G = 0.062 // end of the slow gather   (local l ≈ 0.62, vortex fully formed)
    const B = 0.10  // bottom of the funnel      (local l = 1.0)
    if (p < 0.10) return 0                                      // hold behind the veil
    if (p < 0.58) return G * ease((p - 0.10) / 0.48)            // very slow gather + spin
    if (p < 0.94) return G + (B - G) * ease((p - 0.58) / 0.36)  // steady plunge — all the way down
    return B + (this.landT - B) * ((p - 0.94) / 0.06)           // punch through into Chapter 02
  }
}

const ease = (x: number): number => x * x * (3 - 2 * x)
