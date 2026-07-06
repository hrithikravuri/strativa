import {
  BoxGeometry, CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry,
  SRGBColorSpace,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus } from '../core/Bus'
import {
  makeFloor, makeGradientText, makeHazeCard, makeMist, makeShadowCatcher, makeText,
  porcelain, violetGlass, C, FONT_MONO,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { MOMENTUM_STATS, STORY } from '../data/content'

const N_DOM = 24
const KEYSTONES = [5, 10, 15, 20]
const IMPACTS = ['GROWTH', 'PROJECTS', 'INNOVATION', 'TRANSFORMATION']

/** S-curve the run follows */
function curve(s: number): { x: number; z: number; tx: number; tz: number } {
  const x = -6 + s * 52
  const z = Math.sin(s * Math.PI * 1.55) * 7.5
  const dx = 52
  const dz = Math.cos(s * Math.PI * 1.55) * Math.PI * 1.55 * 7.5
  const len = Math.hypot(dx, dz)
  return { x, z, tx: dx / len, tz: dz / len }
}

/**
 * CH 9 · MOMENTUM — the domino (81.5–91%).
 * The prism's nine colors edge-light a run of porcelain monoliths. One decision
 * tips the first; GROWTH · PROJECTS · INNOVATION · TRANSFORMATION rise in its wake,
 * and the counters ride the wave.
 */
export class MomentumStation extends Station {
  private dominoes: Group[] = []
  private panes: Array<{ g: Group; idx: number }> = []
  private floor!: any
  private thumped = false
  private counted = false

  build(): void {
    this.floor = makeFloor(300, { grid: 0.2, cell: 2.6, circuit: 0.5, glow: C.violet }) as any
    this.group.add(this.floor)
    this.group.add(makeShadowCatcher(180, 0.15))

    const dGeo = new BoxGeometry(0.5, 4.4, 2.4)
    dGeo.translate(0, 2.2, 0) // pivot at base
    const edgeGeo = new PlaneGeometry(0.14, 4.2)
    edgeGeo.translate(0, 2.1, 0)

    for (let i = 0; i < N_DOM; i++) {
      const s = i / (N_DOM - 1)
      const { x, z, tx, tz } = curve(s)
      const g = new Group()
      // the whole run carries the spectrum — strong at the start of the chain,
      // easing toward porcelain, every monolith still colour-tagged
      const lead = i < 8
      const col = new Color(C.spectrum[(1 + i) % 9])
      const body2 = col.clone().lerp(new Color(0xfbfcff), lead ? 0 : 0.72)
      const bodyMat = porcelain({ color: body2.getHex(), roughness: lead ? 0.3 : 0.25 })
      bodyMat.emissive.copy(col)
      bodyMat.emissiveIntensity = lead ? 0.34 : 0.08
      const body = new Mesh(dGeo, bodyMat)
      g.add(body)

      // spectrum edge light — glowing rims on both faces
      const rimMat = new MeshBasicMaterial({ color: new Color(C.spectrum[i % 9]), fog: false, toneMapped: false } as any)
      for (const fx of [0.26, -0.26]) {
        for (const fz of [1.06, -1.06]) {
          const rim = new Mesh(edgeGeo, rimMat)
          rim.position.set(fx, 0, fz)
          rim.rotation.y = Math.PI / 2
          rim.scale.x = 2.4
          g.add(rim)
        }
      }

      if (i === 0) {
        // the S-branded first domino — the decision itself
        const c = document.createElement('canvas')
        c.width = c.height = 256
        const x2 = c.getContext('2d')!
        const grad = x2.createLinearGradient(40, 40, 210, 210)
        grad.addColorStop(0, '#4f46e5'); grad.addColorStop(1, '#8b5cf6')
        x2.fillStyle = grad
        x2.font = '900 190px Arial'
        x2.textAlign = 'center'; x2.textBaseline = 'middle'
        x2.fillText('S', 128, 142)
        const tex = new CanvasTexture(c)
        tex.colorSpace = SRGBColorSpace
        const face = new Mesh(new PlaneGeometry(1.9, 3.6), new MeshBasicMaterial({ map: tex, transparent: true, fog: false } as any))
        face.position.set(-0.26, 2.2, 0)
        face.rotation.y = -Math.PI / 2
        g.add(face)
      }

      g.position.set(x, 0, z)
      g.rotation.y = -Math.atan2(tz, tx)
      g.children.forEach((ch) => { ch.castShadow = true })
      this.dominoes.push(g)
      this.group.add(g)
    }

    // depth dressing: a second run on the horizon, half fallen
    const farMat = porcelain({ color: 0xeceef7, roughness: 0.5 })
    for (let i = 0; i < 10; i++) {
      const fd = new Mesh(new BoxGeometry(0.5, 4.4, 2.4), farMat)
      fd.position.set(-10 + i * 6.5, 2.2, -34 - (i % 3) * 5)
      fd.rotation.y = 0.3
      fd.rotation.z = i < 5 ? 0 : -1.2
      this.group.add(fd)
    }
    const hz1 = makeHazeCard(0xf0e6e0, 220, 60, 0.55)
    hz1.position.set(30, 10, -60)
    this.group.add(hz1)
    const mist = makeMist(150, 0xfff6f0, 0.18)
    ;(this as any).mist = mist
    this.group.add(mist)

    // ——— impact panes rise behind the keystones ———
    IMPACTS.forEach((word, k) => {
      const i = KEYSTONES[k]
      const s = i / (N_DOM - 1)
      const { x, z, tx, tz } = curve(s)
      const g = new Group()
      const pane = new Mesh(new PlaneGeometry(7.4, 4.2), violetGlass(0.42))
      ;(pane.material as any).side = 2
      const title = makeText(word, { size: 0.78, color: C.ink, anchorX: 'center' })
      title.position.set(0, 0.55, 0.05)
      const num = makeText(`0${k + 1}`, { size: 0.9, color: C.spectrum[i % 9], opacity: 0.9 })
      num.position.set(-3.0, 1.3, 0.05)
      const sub = makeText('SET IN MOTION', {
        size: 0.26, font: FONT_MONO, color: 0x3c4468, letterSpacing: 0.3,
      })
      sub.position.set(0, -0.55, 0.05)
      g.add(pane, title, num, sub)
      const px = x - tz * 7.2
      const pz = z + tx * 7.2
      g.position.set(px, -5.5, pz)
      g.lookAt(this.ox + x, 2, z)
      g.rotateY(Math.PI) // text faces the camera side, not the run
      this.group.add(g)
      this.panes.push({ g, idx: i })
    })

    // ——— type painted on the floor along the run ———
    const t1 = makeText(STORY.momentum.lines[0], { size: 2.6, color: C.ink, opacity: 0.5 })
    t1.rotation.set(-Math.PI / 2, 0, 0.42)
    t1.position.set(4, 0.05, 13)
    const t2 = makeGradientText(STORY.momentum.lines[1], { size: 2.6 }, C.signal, 0xf97316)
    t2.rotation.set(-Math.PI / 2, 0, -0.5)
    t2.position.set(28, 0.05, -10)
    ;(t2 as any).fillOpacity = 0.75
    this.group.add(t1, t2)
  }

  /** rotation progress of domino i at scroll l */
  private fallAt(i: number, l: number): number {
    const start = 0.06 + (i / N_DOM) * 0.68
    const u = Math.min(1, Math.max(0, (l - start) / 0.09))
    return u * u * (2.2 - 1.2 * u) // fast-in, settle
  }

  camera(l: number, out: CamPose): void {
    const s = Math.min(1, l * 1.06)
    const back = curve(Math.max(0, s - 0.09))
    const { tx, tz } = curve(s)
    // opposite side from the panes, raised — racing the run
    this.w(back.x + tz * 6.2, 4.8 + l * 1.6, back.z - tx * 6.2, out.pos)
    const ahead = curve(Math.min(1, s + 0.13))
    this.w(ahead.x, 1.7, ahead.z, out.look)
    out.fov = 50 + 8 * l
    out.roll = -0.02 * Math.sin(l * Math.PI)
  }

  update(dt: number, time: number, l: number): void {
    this.floor.uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time

    this.dominoes.forEach((g, i) => {
      const f = this.fallAt(i, l)
      g.rotation.z = -f * 1.35
    })

    // panes rise as their keystone falls
    this.panes.forEach(({ g, idx }) => {
      const f = this.fallAt(idx, l)
      const target = f > 0.55 ? 2.2 : -5.5
      g.position.y += (target - g.position.y) * Math.min(1, dt * 3.2)
    })

    // final thump → hands the story to the monogram
    const lastF = this.fallAt(N_DOM - 1, l)
    if (lastF > 0.9 && !this.thumped) {
      this.thumped = true
      this.engine.flash(0.3)
      bus.emit('sfx', 'thump')
      const end = curve(1)
      this.floor.uniforms.uRipple.value.set(end.x, end.z, time, 1.2)
    }
    if (lastF < 0.5) this.thumped = false

    // counters fire once the cascade is rolling
    if (l > 0.22 && !this.counted) {
      this.counted = true
      document.querySelectorAll<HTMLElement>('#blk-momentum-counters [data-count2]').forEach((el) => {
        const target = parseInt(el.dataset.count2!, 10)
        const suffix = el.dataset.suffix ?? ''
        const t0 = performance.now()
        const tick = (now: number) => {
          const u = Math.min(1, (now - t0) / 1500)
          el.textContent = `${Math.round(target * (1 - Math.pow(1 - u, 3)))}${suffix}`
          if (u < 1) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      })
    }
  }
}

export function addMomentumBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'momentum',
    range: [0.822, 0.868],
    style: { left: '6vw', top: '16vh', maxWidth: '420px' },
    html: `
      <div class="kicker">09 · ${STORY.momentum.kicker}</div>
      <h2 class="m-only" style="font-size: clamp(28px, 3vw, 42px)">ONE DECISION.<br><span class="g" style="background:linear-gradient(100deg,#3b82f6,#f97316);-webkit-background-clip:text;background-clip:text">ENDLESS IMPACT.</span></h2>
      <p class="lead">${STORY.momentum.lead}</p>
    `,
    parallax: 16,
  })
  blocks.add({
    id: 'momentum-counters',
    range: [0.838, 0.905],
    style: { left: '6vw', bottom: '9vh', maxWidth: '680px' },
    html: `<div class="counters">${MOMENTUM_STATS.map((c) => `
      <div class="chip">
        <div class="num"><span data-count2="${c.num}" data-suffix="${c.suffix}">0</span></div>
        <div class="lbl">${c.label}</div>
      </div>`).join('')}</div>`,
  })
}
