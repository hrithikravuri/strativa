import { state } from './Bus'

/**
 * The load-in IS Chapter 01. Rather than a DOM spinner, the real paper vortex
 * plays as an autoplay flourish: a lone sheet → the storm of possibilities
 * gathers and the camera pulls back to reveal its scale → it settles back to
 * the one page, and control is handed to the visitor.
 *
 * It drives the master scroll value `state.t` directly (Chapter 01 lives in
 * t∈[0,0.10]), so the actual scene code renders it — no duplicate animation.
 */
export class Intro {
  onDone?: () => void
  private p = 0
  private running = false
  private dur = 2.6
  /** how deep into Chapter 01 the flourish reaches (hundreds of sheets) */
  private peak = 0.066 // ≈ local l 0.66

  /** called once assets are ready (fonts + first frame + min dwell) */
  begin(): void {
    if (state.reducedMotion) { this.finish(); return }
    this.running = true
    this.p = 0
  }

  update(dt: number): void {
    if (!state.intro) return
    if (!this.running) { state.t = 0; state.tRaw = 0; return } // hold the lone page behind the veil
    this.p = Math.min(1, this.p + dt / this.dur)
    const t = this.curve(this.p) * this.peak
    state.t = t
    state.tRaw = t
    if (this.p >= 1) this.finish()
  }

  private finish(): void {
    state.intro = false
    state.t = 0
    state.tRaw = 0
    this.running = false
    this.onDone?.()
  }

  /** 0 → 1 → 0 : gather the storm, then settle to the one opportunity */
  private curve(p: number): number {
    if (p < 0.12) return 0
    if (p < 0.58) return ease((p - 0.12) / 0.46)
    return 1 - ease((p - 0.58) / 0.42)
  }
}

const ease = (x: number): number => x * x * (3 - 2 * x)
