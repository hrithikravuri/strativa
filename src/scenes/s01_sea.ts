import { Group, Raycaster, Vector2, Vector3 } from 'three'
import { CamPose, Engine } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { state } from '../core/Bus'
import { Crowd } from '../actors/Crowd'
import { Magnifier } from '../actors/Magnifier'
import { Protagonist } from '../actors/Protagonist'
import {
  getFigurineGeometry, makeFloor, makeGradientText, makeHazeCard, makeMist,
  makeShadowCatcher, makeText, porcelain, violetGlass, C,
} from '../materials/Palette'
import {
  AdditiveBlending, CanvasTexture, CylinderGeometry, Mesh, MeshBasicMaterial,
  PlaneGeometry, RingGeometry,
} from 'three'
import { Blocks } from '../ui/Blocks'
import { HERO, BRAND } from '../data/content'

/**
 * S1 · HERO — "The Sea of Same" (0–10%). Blueprint Phase 4 / S1.
 * Porcelain crowd · cursor-driven magnifier · protagonist ignition · type as set design.
 */
export class SeaStation extends Station {
  private crowd!: Crowd
  private magnifier!: Magnifier
  private protagonist!: Protagonist
  private floor!: ReturnType<typeof makeFloor>
  private ray = new Raycaster()
  private ndc = new Vector2()
  private lensTarget = new Vector3(2.5, 0, 4)
  private lensPos = new Vector3(2.5, 0, 4)
  private idleTime = 0
  private lastPointer = { x: 0, y: 0 }
  private typeGroup = new Group()

  build(): void {
    this.floor = makeFloor(240, { grid: 0.35, cell: 1.35, glow: C.indigo })
    this.group.add(this.floor)

    // V2 — real soft shadows from every figure onto the porcelain
    this.group.add(makeShadowCatcher(150, 0.13))

    this.crowd = new Crowd(this.engine.q.crowdCount, 96, 3.4, 7)
    this.crowd.mesh.castShadow = true
    this.group.add(this.crowd.group)

    // ——— the ceremony of the Chosen One (V2, per judge panel) ———
    // pedestal
    const pedestal = new Mesh(new CylinderGeometry(0.85, 0.95, 0.34, 40), porcelain({ color: 0xffffff, roughness: 0.2 }))
    pedestal.position.y = 0.17
    pedestal.castShadow = true
    this.group.add(pedestal)
    // dashed selection ring etched into the floor
    const rc = document.createElement('canvas')
    rc.width = rc.height = 512
    const rx = rc.getContext('2d')!
    rx.strokeStyle = 'rgba(79,70,229,0.9)'
    rx.lineWidth = 10
    rx.setLineDash([34, 22])
    rx.beginPath(); rx.arc(256, 256, 225, 0, Math.PI * 2); rx.stroke()
    const ring = new Mesh(new PlaneGeometry(5.2, 5.2), new MeshBasicMaterial({
      map: new CanvasTexture(rc), transparent: true, depthWrite: false, fog: false,
    } as any))
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.03
    ring.renderOrder = 2
    this.group.add(ring)
    ;(this as any).ring = ring
    // violet light pool bleeding onto the neighbours
    const pc = document.createElement('canvas')
    pc.width = pc.height = 256
    const px2 = pc.getContext('2d')!
    const pg = px2.createRadialGradient(128, 128, 8, 128, 128, 126)
    pg.addColorStop(0, 'rgba(139,92,246,0.55)')
    pg.addColorStop(1, 'rgba(139,92,246,0)')
    px2.fillStyle = pg
    px2.fillRect(0, 0, 256, 256)
    const pool = new Mesh(new PlaneGeometry(9, 9), new MeshBasicMaterial({
      map: new CanvasTexture(pc), transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false,
    } as any))
    pool.rotation.x = -Math.PI / 2
    pool.position.y = 0.05
    pool.renderOrder = 2
    this.group.add(pool)
    ;(this as any).pool = pool

    this.protagonist = new Protagonist(1.04)
    this.protagonist.group.position.set(0, 0.34, 0)
    this.group.add(this.protagonist.group)
    this.protagonist.setIntensity(0.0)

    // V2: the magnifier is a frame-dominating hero prop with a caustic pool
    this.magnifier = new Magnifier(2.8)
    this.magnifier.group.position.set(2.5, 3.4, 4)
    this.magnifier.group.traverse((o) => { (o as Mesh).castShadow = true })
    this.group.add(this.magnifier.group)
    const caustic = new Mesh(new RingGeometry(2.0, 3.1, 48), new MeshBasicMaterial({
      color: 0x9b8cff, transparent: true, opacity: 0.22, blending: AdditiveBlending,
      depthWrite: false, fog: false,
    } as any))
    caustic.rotation.x = -Math.PI / 2
    caustic.position.y = 0.06
    caustic.renderOrder = 2
    this.group.add(caustic)
    ;(this as any).caustic = caustic

    // V2 — foreground framing figures (near-camera, oversized, silhouette layer)
    const fgMat = porcelain({ color: 0xeef0f8, roughness: 0.5 })
    for (const [x, z, s] of [[-10.5, 13.5, 2.6], [7.5, 15.5, 3.1], [-4.4, 17.5, 2.2]] as const) {
      const fg = new Mesh(getFigurineGeometry('high'), fgMat)
      fg.position.set(x, 0, z)
      fg.scale.setScalar(s)
      fg.rotation.y = (x > 0 ? -0.5 : 0.4)
      fg.castShadow = true
      this.group.add(fg)
    }

    // V2 — atmosphere: horizon haze band + drifting ground mist
    const haze = makeHazeCard(0xe6e4f7, 160, 44, 0.55)
    haze.position.set(0, 8, -46)
    this.group.add(haze)
    const mist = makeMist(120, 0xffffff, 0.22)
    this.group.add(mist)
    ;(this as any).mist = mist

    // ——— 3D type as set design ———
    const l1 = makeText("WE DON'T SEARCH.", { size: 2.1, color: C.ink })
    l1.position.set(1.5, 6.4, -14)
    l1.curveRadius = 16
    const l2 = makeGradientText('WE SELECT.', { size: 3.1 })
    l2.position.set(2.2, 3.6, -16.5)
    l2.curveRadius = 18
    const kicker = makeText('PRECISION · PEOPLE · PERFORMANCE', {
      size: 0.4, color: C.ink, font: '/fonts/SpaceGrotesk.ttf', letterSpacing: 0.42, opacity: 0.5,
    })
    kicker.position.set(1.5, 8.35, -14)
    kicker.curveRadius = 16
    this.typeGroup.add(l1, l2, kicker)
    this.group.add(this.typeGroup)
  }

  camera(l: number, out: CamPose): void {
    // push through the crowd → into the lens (V2: lower, longer, slight dutch)
    const e = l * l * (3 - 2 * l)
    this.w(-8.5 + 8.5 * e, 4.9 - 2.8 * e, 18.5 - 12.7 * e, out.pos)
    this.w(0, 1.4 + 0.4 * e, -2 - 5 * e, out.look)
    out.fov = 44 + 2 * e
    out.roll = 0.014 * (1 - e)
  }

  update(dt: number, time: number, l: number): void {
    // ——— pointer → floor lens position ———
    const p = state.pointer
    const moved = Math.abs(p.x - this.lastPointer.x) + Math.abs(p.y - this.lastPointer.y) > 0.002
    this.lastPointer.x = p.x; this.lastPointer.y = p.y
    this.idleTime = moved ? 0 : this.idleTime + dt

    const centerPull = Math.min(1, Math.max(0, (l - 0.55) / 0.45))
    if (this.idleTime > 6 || centerPull > 0) {
      // auto-lock onto the protagonist (story spark)
      this.lensTarget.set(this.ox, 0, 0)
    } else {
      this.ndc.set(p.x, p.y)
      this.ray.setFromCamera(this.ndc, this.engine.camera)
      const d = this.ray.ray.direction
      const o = this.ray.ray.origin
      if (d.y < -0.05) {
        const tt = -o.y / d.y
        const hx = o.x + d.x * tt
        const hz = o.z + d.z * tt
        // clamp to a reasonable area around station center
        this.lensTarget.set(
          this.ox + Math.max(-16, Math.min(16, hx - this.ox)),
          0,
          Math.max(-14, Math.min(14, hz)),
        )
      }
    }
    const k = 1 - Math.exp(-dt * 3.2)
    this.lensPos.lerp(this.lensTarget, k)

    this.magnifier.group.position.set(this.lensPos.x - this.ox, 3.1 - centerPull * 0.9, this.lensPos.z)
    this.magnifier.group.rotation.x = -centerPull * Math.PI / 2 * 0.9 // tilt up to face camera as it centers
    this.magnifier.update(time)

    this.crowd.setLens(this.lensPos.x, this.lensPos.z, 3.4)
    this.crowd.update(time, state.reducedMotion ? 0 : 1)

    // caustic pool tracks the lens on the floor
    const caustic = (this as any).caustic as Mesh
    caustic.position.set(this.lensPos.x - this.ox, 0.06, this.lensPos.z)
    ;(caustic.material as MeshBasicMaterial).opacity = 0.14 + centerPull * 0.12

    // protagonist ignites as the lens finds it — full ceremony
    const dist = Math.hypot(this.lensPos.x - this.ox, this.lensPos.z)
    const found = Math.max(0, 1 - dist / 3.2)
    this.protagonist.setIntensity(0.75 + found * 1.05)
    ;((this as any).pool as Mesh).scale.setScalar(0.85 + found * 0.35 + Math.sin(time * 1.6) * 0.03)
    ;((this as any).ring as Mesh).rotation.z = time * 0.12
    this.protagonist.update(time)
    this.protagonist.syncGradient()

    // type parallax drift; on narrow screens the DOM h1 takes over
    this.typeGroup.visible = innerWidth / innerHeight > 0.85
    this.typeGroup.position.y = Math.sin(time * 0.4) * 0.06
    ;(this.floor as any).uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time
  }
}

export function addSeaBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'hero',
    range: [0, 0.075],
    className: '',
    style: { left: '6vw', bottom: '9vh', maxWidth: '430px' },
    html: `
      <div class="kicker">${HERO.kicker}</div>
      <h1 class="m-only" style="font-size: clamp(34px, 8vw, 54px)">WE DON'T<br>SEARCH.<br><span class="g">WE SELECT.</span></h1>
      <p class="lead">${HERO.sub}</p>
      <div class="cta-row">
        <a class="btn primary" href="#contact" data-jump="0.945">${HERO.ctaPrimary} <span class="arr">→</span></a>
        <a class="btn ghost" href="#engine" data-jump="0.27">${HERO.ctaGhost} <span class="arr">→</span></a>
      </div>
      <div class="stat-chips">
        ${HERO.stats.map((s) => `<div class="chip"><div class="num" data-count="${s.num}">0<em>${s.suffix}</em></div><div class="lbl">${s.label}</div></div>`).join('')}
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
