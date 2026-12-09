import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CylinderGeometry, Group, Mesh,
  MeshBasicMaterial, Points, PointsMaterial, TorusGeometry,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus } from '../core/Bus'
import { Protagonist } from '../actors/Protagonist'
import { makeWater } from '../actors/Water'
import { chrome, glass, makeHazeCard, makeText, C, FONT_MONO } from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { ASCENT } from '../data/content'

const Y_START = -28
const Y_END = 4.5
const FLOOR_YS = [-24, -18, -12, -6, 0]

/**
 * S8 · THE ASCENT — "Mission & Vision" (69.5–76.5%).
 * Glass capsule rises through dark water, floors ping, breach into light.
 * Mission/vision plateaus are baked into the speed profile (scrub-safe).
 */
export class AscentStation extends Station {
  private capsule = new Group()
  private protagonist!: Protagonist
  private water!: Mesh
  private bubbles!: Points
  private rings: Mesh[] = []
  private floorLabels: any[] = []
  private yLUT: number[] = []
  private floorEl: HTMLElement | null = null
  private breached = false

  build(): void {
    // speed profile with plateaus at mission (u≈0.5) & vision (u≈0.82)
    const N = 256
    let acc = 0
    const speeds: number[] = []
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1)
      const s = 1 - 0.82 * gauss(u, 0.5, 0.055) - 0.82 * gauss(u, 0.82, 0.05)
      speeds.push(s)
      acc += s
    }
    let run = 0
    for (let i = 0; i < N; i++) {
      this.yLUT.push(Y_START + (run / acc) * (Y_END - Y_START))
      run += speeds[i]
    }

    // ——— shaft ———
    const shaft = new Mesh(new CylinderGeometry(4.0, 4.0, 46, 40, 1, true), glass(0.06))
    shaft.position.y = -11
    this.group.add(shaft)

    for (let i = 0; i < 12; i++) {
      // shaft rings are the floors going by — structure, rhythm by value: every third reads
      const ring = new Mesh(new TorusGeometry(4.02, 0.05, 10, 48), new MeshBasicMaterial({
        color: i % 3 === 0 ? C.bone : C.smoke, transparent: true, opacity: 0.6,
        blending: AdditiveBlending, fog: false, toneMapped: false,
      } as any))
      ring.rotation.x = Math.PI / 2
      ring.position.y = -30 + i * 3.2
      this.rings.push(ring)
      this.group.add(ring)
    }

    // floor labels on the shaft wall
    ASCENT.floors.forEach((f, i) => {
      const t = makeText(f, { size: 0.5, font: FONT_MONO, color: C.smoke, letterSpacing: 0.28, anchorX: 'left' })
      t.position.set(4.6, FLOOR_YS[i] + 0.8, 0)
      ;(t.material as any).fog = false
      this.floorLabels.push(t)
      this.group.add(t)
    })

    // ——— capsule ———
    const capShell = new Mesh(new CylinderGeometry(1.7, 1.7, 3.6, 32, 1, true), glass(0.1))
    const capTop = new Mesh(new CylinderGeometry(1.85, 1.7, 0.3, 32), chrome())
    capTop.position.y = 1.95
    const capBot = new Mesh(new CylinderGeometry(1.7, 1.85, 0.3, 32), chrome())
    capBot.position.y = -1.95
    // the capsule's running light. Ember, not sodium: the vessel is trim, and the only thing
    // in this shaft allowed to actually burn is the figure riding inside it.
    const halo = new Mesh(new TorusGeometry(1.78, 0.05, 10, 48), new MeshBasicMaterial({
      color: C.ember, blending: AdditiveBlending, transparent: true, opacity: 0.9, fog: false,
      toneMapped: false,
    } as any))
    halo.rotation.x = Math.PI / 2
    halo.position.y = -1.7
    this.capsule.add(capShell, capTop, capBot, halo)

    this.protagonist = new Protagonist(1.35)
    this.protagonist.group.position.y = -1.8
    this.capsule.add(this.protagonist.group)
    this.group.add(this.capsule)

    // ——— water + bubbles ———
    this.water = makeWater(280)
    this.group.add(this.water)

    // ——— V2: sibling shafts in the deep — the Engine is a complex, not a room ———
    for (const [x, z] of [[-16, -12], [14, -18], [-9, -26]] as const) {
      const sib = new Mesh(new CylinderGeometry(2.6, 2.6, 42, 18, 1, true), glass(0.05))
      sib.position.set(x, -13, z)
      this.group.add(sib)
    }
    const deepGlow = makeHazeCard(C.slate, 160, 80, 0.236)
    deepGlow.position.set(0, -14, -55)
    this.group.add(deepGlow)

    const N2 = this.engine.q.particles
    const bg = new BufferGeometry()
    const bpos = new Float32Array(N2 * 3)
    for (let i = 0; i < N2; i++) {
      const a = Math.random() * Math.PI * 2
      const r = 2.4 + Math.random() * 4
      bpos[i * 3] = Math.cos(a) * r
      bpos[i * 3 + 1] = Y_START + Math.random() * 30
      bpos[i * 3 + 2] = Math.sin(a) * r
    }
    bg.setAttribute('position', new BufferAttribute(bpos, 3))
    this.bubbles = new Points(bg, new PointsMaterial({
      color: C.smoke, size: 0.1, transparent: true, opacity: 0.5, depthWrite: false,
    }))
    this.group.add(this.bubbles)
  }

  private capsuleY(l: number): number {
    const f = l * (this.yLUT.length - 1)
    const i = Math.floor(f)
    const u = f - i
    const a = this.yLUT[Math.min(i, this.yLUT.length - 1)]
    const b = this.yLUT[Math.min(i + 1, this.yLUT.length - 1)]
    return a + (b - a) * u
  }

  camera(l: number, out: CamPose): void {
    const y = this.capsuleY(l)
    const a = 0.35 + l * 1.9
    this.w(Math.cos(a) * 7.8, y + 2.1, Math.sin(a) * 7.8, out.pos)
    this.w(0, y + 0.4, 0, out.look)
    out.fov = 46
  }

  update(dt: number, time: number, l: number): void {
    const y = this.capsuleY(l)
    this.capsule.position.y = y
    this.capsule.rotation.y = time * 0.06

    ;(this.water as any).uniforms.uTime.value = time

    // breach pulse
    const near = Math.exp(-Math.abs(y) / 1.0)
    if (near > 0.3 && l > 0.5) {
      this.engine.flash(near * 0.5)
      this.engine.aberrate(near * 0.7)
      if (!this.breached) { this.breached = true; bus.emit('sfx', 'breach') }
    } else if (l < 0.4) this.breached = false

    this.protagonist.setIntensity(1.0 + Math.sin(time * 2.4) * 0.1)
    this.protagonist.update(time)
    this.protagonist.syncGradient()

    // bubbles drift down relative to rising capsule
    const p = this.bubbles.geometry.attributes.position as BufferAttribute
    for (let i = 0; i < p.count; i++) {
      let by = p.getY(i) + dt * 0.7
      if (by > -0.3) by = Y_START
      p.setY(i, by)
    }
    p.needsUpdate = true

    // rings pulse as capsule passes
    for (const r of this.rings) {
      const d = Math.abs(r.position.y - y)
      ;(r.material as MeshBasicMaterial).opacity = 0.25 + Math.exp(-d * 0.8) * 0.75
    }

    // DOM floor indicator
    if (!this.floorEl) this.floorEl = document.getElementById('blk-ascent-floors')
    if (this.floorEl) {
      let fi = 0
      FLOOR_YS.forEach((fy, i) => { if (y > fy - 3) fi = i })
      this.floorEl.querySelectorAll('.fl').forEach((el, i) => el.classList.toggle('fl-active', i === fi))
    }
  }
}

const gauss = (x: number, c: number, w: number) => Math.exp(-((x - c) * (x - c)) / (2 * w * w))

export function addAscentBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'ascent-floors',
    range: [0.702, 0.758],
    className: 'light',
    style: { right: '7vw', top: '50%', transform: 'translateY(-50%)' },
    html: `<div class="floor-indicator">${ASCENT.floors.map((f) => `<div class="fl">${f}</div>`).join('')}</div>`,
  })
  blocks.add({
    id: 'mission',
    range: [0.714, 0.734],
    className: 'light',
    style: { left: '6vw', top: '38vh', maxWidth: '430px' },
    html: `
      <div class="kicker" style="color:#78736a">${ASCENT.mission.k}</div>
      <h2 style="font-size: clamp(24px, 2.4vw, 34px); text-transform: none; line-height: 1.25; font-family: var(--font-text); font-weight: 650">${ASCENT.mission.t}</h2>
    `,
  })
  blocks.add({
    id: 'vision',
    range: [0.740, 0.758],
    style: { left: '6vw', top: '40vh', maxWidth: '430px' },
    html: `
      <div class="kicker" style="color:#78736a">${ASCENT.vision.k}</div>
      <h2 style="font-size: clamp(26px, 2.8vw, 38px)">${ASCENT.vision.t}</h2>
    `,
  })
}
