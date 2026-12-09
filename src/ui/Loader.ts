import { bus, state } from '../core/Bus'

/** S0 — "Gathering Light". Real readiness gates + minimum dwell for the moment to land. */
export class Loader {
  private el = document.getElementById('loader')!
  private pctEl = document.getElementById('loader-pct')!
  private fillRect = document.getElementById('fillrect')!
  private p = 0
  private target = 0
  private done = false
  private t0 = performance.now()

  constructor(private minMs = 1600) {}

  /** report actual progress 0..1 */
  set(v: number): void { this.target = Math.max(this.target, Math.min(1, v)) }

  update(dt: number): void {
    if (this.done) return
    const elapsed = performance.now() - this.t0
    const timeFloor = Math.min(1, elapsed / this.minMs)
    const goal = Math.min(this.target, timeFloor)
    this.p += (goal - this.p) * Math.min(1, dt * 5)
    const pct = Math.round(this.p * 100)
    this.pctEl.textContent = String(pct)
    this.fillRect.setAttribute('y', String(100 - this.p * 100))
    if (this.p > 0.985 && this.target >= 1 && elapsed >= this.minMs) this.finish()
  }

  private finish(): void {
    this.done = true
    this.pctEl.textContent = '100'
    this.fillRect.setAttribute('y', '0')
    setTimeout(() => {
      this.el.classList.add('done')
      state.loaded = true
      bus.emit('loaded')
      setTimeout(() => this.el.remove(), 1200)
    }, 280)
  }
}
