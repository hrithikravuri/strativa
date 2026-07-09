import Lenis from 'lenis'
import { bus, state } from './Bus'
import { CHAPTERS } from '../data/content'

/**
 * ScrollDirector (Blueprint §6): Lenis smooth scroll → master progress 0..1.
 * No wheel hijack — pure scrub. Dial warps use lenis.scrollTo.
 */
export class ScrollDirector {
  lenis: Lenis | null = null
  private limit = 1

  constructor() {
    if (!state.reducedMotion) {
      this.lenis = new Lenis({
        smoothWheel: true,
        lerp: 0.08,
        wheelMultiplier: 0.9,
        touchMultiplier: 1.4,
      })
      this.lenis.on('scroll', () => this.read())
    } else {
      window.addEventListener('scroll', () => this.read(), { passive: true })
    }
    window.addEventListener('resize', () => this.measure())
    this.measure()
  }

  private measure(): void {
    this.limit = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
  }

  private read(): void {
    if (state.intro) return // the intro owns t until it hands off
    const y = this.lenis ? this.lenis.scroll : window.scrollY
    const raw = Math.min(1, Math.max(0, y / this.limit))
    state.tRaw = raw
    const idx = CHAPTERS.findIndex((c) => raw >= c.range[0] && raw < c.range[1])
    const chapter = idx === -1 ? CHAPTERS.length - 1 : idx
    if (chapter !== state.chapterIndex) {
      state.chapterIndex = chapter
      bus.emit('chapter', chapter)
    }
  }

  /** advance lenis internal RAF + smooth the master t used by the world */
  update(time: number, dt: number): void {
    if (state.intro) return // Intro drives state.t during the load-in
    this.lenis?.raf(time)
    // extra silk on top of lenis for the camera (Blueprint §5 camera behavior)
    const k = state.reducedMotion ? 1 : 1 - Math.exp(-dt * 6.5)
    state.t += (state.tRaw - state.t) * k
    if (Math.abs(state.tRaw - state.t) < 0.00004) state.t = state.tRaw
  }

  /** anchor to a given progress and resume scroll after the intro hands off */
  release(t = 0): void {
    this.measure()
    const target = t * this.limit
    this.lenis?.scrollTo(target, { immediate: true })
    window.scrollTo(0, target)
  }

  scrollToT(t: number, immediate = false): void {
    const target = t * this.limit
    if (this.lenis && !immediate) {
      bus.emit('warp', t)
      this.lenis.scrollTo(target, {
        duration: 1.4,
        easing: (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
      })
    } else {
      window.scrollTo({ top: target, behavior: immediate ? 'auto' : 'smooth' })
    }
  }
}
