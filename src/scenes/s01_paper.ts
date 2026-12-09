import { AdditiveBlending, CylinderGeometry, DoubleSide, Mesh, MeshBasicMaterial } from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { state } from '../core/Bus'
import { PaperVortex } from '../actors/PaperVortex'
import {
  makeContactShadow, makeFloor, makeGradientText, makeHazeCard, makeMist, makeText, C,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { PAGE, HERO_STATS } from '../data/content'

/**
 * S1 · THE PAGE — "One Opportunity" (0–10%).
 * A vast white void. One sheet of paper. The camera drifts closer; as the
 * visitor scrolls, dozens → hundreds → thousands of sheets spiral around the
 * original page into an enormous vortex — and the camera follows them in.
 */
export class PaperStation extends Station {
  private vortex!: PaperVortex
  private godray!: Mesh
  private skirt!: Mesh
  private floor!: ReturnType<typeof makeFloor>

  build(): void {
    // structure only — nothing has been found yet, so no sodium anywhere in this chapter
    this.floor = makeFloor(260, { grid: 0.10, cell: 1.8, glow: C.smoke })
    this.group.add(this.floor)

    this.vortex = new PaperVortex(this.engine.q.swarmCount)
    this.group.add(this.vortex.mesh, this.vortex.hero, this.vortex.motes)

    // soft grounding under the one page
    const shadow = makeContactShadow(2.6, 0.20)
    this.group.add(shadow)

    // god-ray core of the coming funnel (invisible until the storm gathers)
    const core = new CylinderGeometry(0.8, 2.6, 27, 24, 1, true)
    this.godray = new Mesh(core, new MeshBasicMaterial({
      // a shaft of plain light, not a hue — bone additive at 0.11 sits under the bloom threshold
      color: C.bone, transparent: true, opacity: 0, blending: AdditiveBlending,
      side: DoubleSide, depthWrite: false, fog: false,
    } as any))
    this.godray.position.y = 13.5
    // Not added: additive bone over carbon reads as a solid grey slab behind the vortex
    // rather than as a shaft of light. Left constructed so the scene's opacity animation
    // keeps working untouched; it simply never reaches the graph.
    this.godray.visible = false

    // debris skirt sliding on the floor once the vortex is alive
    this.skirt = new Mesh(
      new CylinderGeometry(5.2, 6.8, 0.9, 40, 1, true),
      new MeshBasicMaterial({
        color: C.smoke, transparent: true, opacity: 0, blending: AdditiveBlending,
        side: DoubleSide, depthWrite: false, fog: false,
      } as any),
    )
    this.skirt.position.y = 0.45
    this.group.add(this.skirt)

    // atmosphere: distant haze bands + ground mist
    // haze cards are ADDITIVE now — they are light added to the air, so they are dim smoke,
    // never a near-white film (which on carbon would only kill whatever it crosses)
    for (const [z, y, o] of [[-44, 12, 0.38], [-30, 6, 0.24]] as const) {
      const hz = makeHazeCard(C.smoke, 170, 60, o)
      hz.position.set(4, y, z)
      this.group.add(hz)
    }
    const mist = makeMist(120, C.slate, 0.2)
    ;(this as any).mist = mist
    this.group.add(mist)
    // (no typography here — the vortex is the wordless load-in)
  }

  camera(l: number, out: CamPose): void {
    if (l < 0.38) {
      // slow, reverent approach to the one page
      const u = l / 0.38
      const e = u * u * (3 - 2 * u)
      this.w(0.6 - 1.8 * e, 4.4 - 0.5 * e, 15.5 - 7.9 * e, out.pos)
      this.w(0, 3.6, 0, out.look)
      out.fov = 42 + 2 * e
      out.roll = 0.008 * (1 - e)
    } else if (l < 0.76) {
      // the sheets gather — pull back and rise to witness the enormity
      const u = (l - 0.38) / 0.38
      const e = u * u * (3 - 2 * u)
      const ang = -0.5 * Math.PI + e * 0.85 * Math.PI
      const r = 7.6 + 19.6 * e
      this.w(Math.cos(ang) * r, 3.9 + 7.6 * e, Math.sin(ang) * r + 8 * (1 - e), out.pos)
      this.w(0, 3.6 + 6.4 * e, 0, out.look)
      out.fov = 44 + 3 * Math.sin(e * Math.PI)
      out.roll = 0.02 * Math.sin(e * Math.PI)
    } else {
      // the plunge — spiral straight down the throat, all the way to the base
      const u = (l - 0.76) / 0.24
      const e = u * u * (3 - 2 * u)
      const ang = 0.35 * Math.PI + e * 0.75 * Math.PI // keep orbiting as we descend
      const r = 27.2 * (1 - e) + 0.7                  // spiral inward to dead center
      this.w(Math.cos(ang) * r, 11.5 - 10.6 * e, Math.sin(ang) * r, out.pos) // y 11.5 → 0.9
      this.w(0, 10 - 10.8 * e, 0, out.look)           // look drops through the base (→ -0.8)
      out.fov = 46 + 20 * e                           // widen as we punch through
      out.roll = -0.05 * e
    }
  }

  update(dt: number, time: number, l: number): void {
    // dozens → hundreds → thousands
    const spawn = smooth(0.36, 0.80, l)
    const accel = smooth(0.76, 0.97, l)
    // during the load-in the vortex drifts very slowly & majestically; it only
    // reaches full speed as the camera dives through the funnel (accel → 1)
    const vdt = state.intro ? dt * (0.18 + 0.82 * accel) : dt
    this.vortex.update(vdt, time, spawn, accel)

    // hero page hands its solitude to the storm (stays, but the world grows)
    this.vortex.motes.visible = l < 0.6

    ;(this.godray.material as MeshBasicMaterial).opacity = 0.11 * spawn * (1 - accel * 0.4)
    this.godray.rotation.y = time * 0.2
    this.skirt.rotation.y = time * 0.12
    ;(this.skirt.material as MeshBasicMaterial).opacity = 0.15 * spawn

    // the plunge pierces the veil — aberration + a breath of white at the seam
    if (l > 0.985) {
      this.engine.aberrate(0.5)
      this.engine.flash(0.28)
    }

    ;(this.floor as any).uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time
  }
}

const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

export function addPaperBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'hero',
    range: [0, 0.045],
    style: { left: '6vw', bottom: '9vh', maxWidth: '440px' },
    html: `
      <div class="kicker">${PAGE.kicker}</div>
      <h1 class="m-only" style="font-size: clamp(30px, 7.6vw, 48px)">EVERY JOURNEY BEGINS<br><span class="g">WITH ONE OPPORTUNITY.</span></h1>
      <p class="lead">${PAGE.lead}</p>
      <div class="cta-row">
        <a class="btn primary" href="#contact" data-jump="0.952">${PAGE.ctaPrimary} <span class="arr">→</span></a>
        <a class="btn ghost" href="#search" data-jump="0.115">${PAGE.ctaGhost} <span class="arr">→</span></a>
      </div>
      <div class="stat-chips">
        ${HERO_STATS.map((s) => `<div class="chip"><div class="num" data-count="${s.num}">0<em>${s.suffix}</em></div><div class="lbl">${s.label}</div></div>`).join('')}
      </div>
    `,
    onToggle: (on) => { if (on) animateCounters() },
  })
}

let counted = false
function animateCounters(): void {
  if (counted) return
  counted = true
  document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
    const target = parseInt(el.dataset.count!, 10)
    const suffix = el.querySelector('em')?.outerHTML ?? ''
    const t0 = performance.now()
    const dur = 1400
    const tick = (now: number) => {
      const u = Math.min(1, (now - t0) / dur)
      const v = Math.round(target * (1 - Math.pow(1 - u, 3)))
      el.innerHTML = `${v}${suffix}`
      if (u < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}
