import { state } from './Bus'

/**
 * Quality tiers (Blueprint §6 — fallbacks):
 *  T3 full · T2 reduced (no heavy post, half crowd) · T1 lite.
 * Plus an adaptive DPR governor: frame-time steps DPR down before features drop.
 */

export interface QualityProfile {
  tier: 1 | 2 | 3
  maxDPR: number
  crowdCount: number
  swarmCount: number
  bloom: boolean
  smaa: boolean
  particles: number
}

export function detectQuality(): QualityProfile {
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
  const dpr = window.devicePixelRatio || 1
  const cores = navigator.hardwareConcurrency || 4
  const mem = (navigator as any).deviceMemory || 8

  let tier: 1 | 2 | 3 = 3
  if (isMobile || cores <= 4 || mem <= 4) tier = 2
  if ((isMobile && dpr < 2 && cores <= 4) || mem <= 2) tier = 1
  if (state.reducedMotion) tier = Math.min(tier, 2) as 1 | 2

  // explicit override for testing: ?q=1|2|3
  const forced = new URLSearchParams(location.search).get('q')
  if (forced === '1' || forced === '2' || forced === '3') tier = parseInt(forced, 10) as 1 | 2 | 3

  const profiles: Record<number, QualityProfile> = {
    3: { tier: 3, maxDPR: Math.min(dpr, 2), crowdCount: 4200, swarmCount: 2200, bloom: true, smaa: true, particles: 900 },
    2: { tier: 2, maxDPR: Math.min(dpr, 1.75), crowdCount: 1900, swarmCount: 1000, bloom: true, smaa: false, particles: 400 },
    1: { tier: 1, maxDPR: 1, crowdCount: 900, swarmCount: 500, bloom: false, smaa: false, particles: 150 },
  }
  const p = profiles[tier]
  state.quality = tier
  return p
}

/** Frame-time based DPR governor. */
export class DprGovernor {
  private samples: number[] = []
  private cooldown = 0
  current: number
  constructor(private max: number, private apply: (dpr: number) => void) {
    this.current = max
  }
  tick(dtMs: number): void {
    if (this.cooldown > 0) { this.cooldown -= dtMs; return }
    this.samples.push(dtMs)
    if (this.samples.length < 40) return
    const avg = this.samples.reduce((a, b) => a + b, 0) / this.samples.length
    this.samples.length = 0
    if (avg > 22 && this.current > 1) {
      this.current = Math.max(1, this.current - 0.25)
      this.apply(this.current)
      this.cooldown = 1500
    } else if (avg < 12 && this.current < this.max) {
      this.current = Math.min(this.max, this.current + 0.25)
      this.apply(this.current)
      this.cooldown = 3000
    }
  }
}
