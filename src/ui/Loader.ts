import { bus, state } from '../core/Bus'

/**
 * Readiness gate for the load-in. There's no visible loading UI any more — the
 * vortex flourish itself is the loader — so this just holds a plain carbon
 * cover over the pre-render, then fades it and emits 'loaded' (which starts the
 * intro flourish). Progress elements are optional.
 *
 * The cover is painted twice on purpose: once inline in index.html <head> (so
 * the very first frame is carbon rather than a flash of UA white) and once by
 * #loader in overlay.css, which is what actually fades out.
 */
export class Loader {
  private el = document.getElementById('loader')
  private pctEl = document.getElementById('loader-pct')
  private fillEl = document.getElementById('loader-fill')
  private p = 0
  private target = 0
  private done = false
  private t0 = performance.now()
  private lastNow = performance.now()

  constructor(private minMs = 600) {}

  /** report actual progress 0..1 */
  set(v: number): void { this.target = Math.max(this.target, Math.min(1, v)) }

  update(_dt: number): void {
    if (this.done) return
    const now = performance.now()
    // wall-clock dt (uncapped) — the gate must converge even at very low frame
    // rates, or the cover sits over the page blocking every interaction
    const realDt = Math.min(2, (now - this.lastNow) / 1000)
    this.lastNow = now
    const elapsed = now - this.t0
    const timeFloor = Math.min(1, elapsed / this.minMs)
    const goal = Math.min(this.target, timeFloor)
    this.p += (goal - this.p) * Math.min(1, realDt * 5)
    if (this.pctEl) this.pctEl.textContent = String(Math.round(this.p * 100))
    if (this.fillEl) this.fillEl.style.width = `${(this.p * 100).toFixed(1)}%`
    if (this.p > 0.985 && this.target >= 1 && elapsed >= this.minMs) this.finish()
  }

  private finish(): void {
    this.done = true
    this.el?.classList.add('done')
    state.loaded = true
    bus.emit('loaded')
    setTimeout(() => this.el?.remove(), 900)
  }
}
