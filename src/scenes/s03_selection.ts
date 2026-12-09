import {
  AdditiveBlending, CanvasTexture, CylinderGeometry, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus, state } from '../core/Bus'
import { Crowd } from '../actors/Crowd'
import { Claw } from '../actors/Claw'
import { Protagonist } from '../actors/Protagonist'
import {
  makeFloor, makeGradientText, makeHazeCard, makeMist, makeShadowCatcher, makeText, C,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { SELECTION } from '../data/content'

const CLAW_HIGH = 24
const CLAW_GRIP = 1.7
const LIFT = 8.6

/**
 * S3 · THE SELECTION — "Precision over Probability" (19.5–28.5%).
 * A chrome claw descends from the white sky — deliberate, elegant, exact —
 * closes gently around the highlighted candidate, and lifts only them while
 * the crowd dissolves into the haze.
 */
export class SelectionStation extends Station {
  private crowd!: Crowd
  private claw!: Claw
  private protagonist!: Protagonist
  private godray!: Mesh
  private ring!: Mesh
  private floor!: ReturnType<typeof makeFloor>
  private gripped = false

  build(): void {
    this.floor = makeFloor(240, { grid: 0.3, cell: 1.35, glow: C.violet })
    ;(this.floor as any).uniforms.uSquare.value.set(0, 0, 1.35, 0.9)
    this.group.add(this.floor)
    this.group.add(makeShadowCatcher(140, 0.13))

    this.crowd = new Crowd(Math.round(this.engine.q.crowdCount * 0.55), 74, 3.6, 12)
    const cm = this.crowd.mesh.material as MeshStandardMaterial
    cm.transparent = true
    const sm = (this.crowd.shadows.material as MeshBasicMaterial)
    this.group.add(this.crowd.group)

    this.protagonist = new Protagonist(1.04)
    this.group.add(this.protagonist.group)

    // dashed focus ring under the chosen one (carried from the search)
    const rc = document.createElement('canvas')
    rc.width = rc.height = 512
    const rx = rc.getContext('2d')!
    rx.strokeStyle = 'rgba(139,92,246,0.9)'
    rx.lineWidth = 10
    rx.setLineDash([34, 22])
    rx.beginPath(); rx.arc(256, 256, 225, 0, Math.PI * 2); rx.stroke()
    this.ring = new Mesh(new PlaneGeometry(5.2, 5.2), new MeshBasicMaterial({
      map: new CanvasTexture(rc), transparent: true, opacity: 0.9, depthWrite: false, fog: false,
    } as any))
    this.ring.rotation.x = -Math.PI / 2
    this.ring.position.y = 0.03
    this.ring.renderOrder = 2
    this.group.add(this.ring)

    // ——— the claw, waiting in the sky ———
    this.claw = new Claw()
    this.claw.group.position.y = CLAW_HIGH
    this.claw.group.scale.setScalar(0.5) // Scale down to pinch the head perfectly
    this.claw.group.traverse((o) => { (o as Mesh).castShadow = true })
    this.group.add(this.claw.group)

    // god-ray column announcing the descent
    this.godray = new Mesh(
      new CylinderGeometry(0.9, 3.4, 22, 32, 1, true),
      new MeshBasicMaterial({
        color: 0xd9d2ff, transparent: true, opacity: 0, blending: AdditiveBlending,
        side: 2, depthWrite: false, fog: false,
      } as any),
    )
    this.godray.position.y = 11
    this.group.add(this.godray)

    // atmosphere
    const haze = makeHazeCard(0xe7e5f6, 170, 48, 0.5)
    haze.position.set(-4, 9, -48)
    this.group.add(haze)
    const mist = makeMist(110, 0xffffff, 0.2)
    ;(this as any).mist = mist
    this.group.add(mist)

    // ——— 3D type ———
    const t1 = makeText('PRECISION', { size: 2.6, color: C.ink })
    t1.position.set(0.5, 10.6, -22)
    t1.curveRadius = 24
    const t2 = makeGradientText('OVER PROBABILITY.', { size: 1.5 })
    t2.position.set(1, 8.3, -23)
    t2.curveRadius = 24
    ;(this as any).typeNodes = [t1, t2]
    this.group.add(t1, t2)
  }

  camera(l: number, out: CamPose): void {
    if (l < 0.52) {
      // low reverent hold on the chosen one; tilt up as the claw descends
      const u = l / 0.52
      const e = u * u * (3 - 2 * u)
      const ang = -1.9 + e * 0.55
      const r = 8.8 - 1.4 * e
      this.w(Math.cos(ang) * r, 1.6 + 2.7 * e, -Math.sin(ang) * r, out.pos)
      this.w(0, 1.2 + 2.7 * e, 0, out.look)
      out.fov = 44
      out.roll = 0.012 * (1 - e)
    } else {
      // rise with the lift — the one, held against the sky
      const u = (l - 0.52) / 0.48
      const e = u * u * (3 - 2 * u)
      this.w(-6.2 - 1.6 * e, 4.3 + 4.6 * e, 8.8 + 2.2 * e, out.pos)
      this.w(0, 2.8 + 5.6 * e, 0, out.look)
      out.fov = 44 + 3 * e
      out.roll = -0.012 * e
    }
  }

  update(dt: number, time: number, l: number): void {
    // ——— beats ———
    const descend = smooth(0.10, 0.50, l)
    const grip = smooth(0.50, 0.60, l)
    const lift = smooth(0.63, 0.95, l)

    // deliberate descent with a soft settle
    const clawY = CLAW_HIGH - (CLAW_HIGH - CLAW_GRIP) * descend + lift * LIFT
    this.claw.group.position.y = clawY
    this.claw.setGrip(grip)

    if (grip > 0.85 && !this.gripped) {
      this.gripped = true
      this.engine.flash(0.16)
      this.engine.aberrate(0.25)
      bus.emit('sfx', 'stamp')
      ;(this.floor as any).uniforms.uRipple.value.set(0, 0, time, 1.0)
    }
    if (grip < 0.3) this.gripped = false

    // only the selected one rises
    this.protagonist.group.position.y = lift * LIFT
    this.protagonist.setIntensity(1.05 + grip * 0.4 + Math.sin(time * 2.6) * 0.08)
    this.protagonist.update(time)
    this.protagonist.syncGradient()

    // the crowd bows out of the story
    const fade = smooth(0.60, 0.9, l)
    const cm = this.crowd.mesh.material as MeshStandardMaterial
    cm.opacity = 1 - fade * 0.65
    ;(this.crowd.shadows.material as MeshBasicMaterial).opacity = 1 - fade * 0.9
    this.crowd.update(time, state.reducedMotion ? 0 : 1 - fade)

    // god-ray blooms with the descent, hands off to the lift
    ;(this.godray.material as MeshBasicMaterial).opacity = 0.09 * descend * (1 - fade * 0.5)
    ;(this.ring.material as MeshBasicMaterial).opacity = 0.9 * (1 - fade)
    this.ring.rotation.z = time * 0.12
    ;(this.floor as any).uniforms.uSquare.value.w = 0.9 * (1 - fade)

    const wide = innerWidth / innerHeight > 0.9
    for (const t of (this as any).typeNodes) t.visible = wide

    ;(this.floor as any).uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time
  }
}

const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

export function addSelectionBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'selection',
    range: [0.202, 0.262],
    style: { left: '6vw', top: '17vh', maxWidth: '430px' },
    html: `
      <div class="kicker">${SELECTION.kicker}</div>
      <h2 class="m-only" style="font-size: clamp(30px, 7.6vw, 46px)">${SELECTION.h[0]}<br>${SELECTION.h[1]} <span class="g">${SELECTION.h[2]}</span></h2>
      <p class="lead">${SELECTION.lead}</p>
    `,
    parallax: 20,
  })
}
