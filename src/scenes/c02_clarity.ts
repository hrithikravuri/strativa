import {
  AdditiveBlending, CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry,
  Raycaster, RingGeometry, Vector2, Vector3,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus, state } from '../core/Bus'
import { Crowd } from '../actors/Crowd'
import { Magnifier } from '../actors/Magnifier'
import { Protagonist } from '../actors/Protagonist'
import {
  chipTexture, dashedRingTexture, makeFloor, makeGradientText, makeHazeCard, makeMist,
  makeShadowCatcher, makeText, C, FONT_MONO,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { STORY } from '../data/content'

/**
 * CH 2 · CLARITY — the magnifier (11.5–20%).
 * Out of the telescope's nebula: the same lights are PEOPLE. A porcelain crowd,
 * one glowing figure, and a lens that makes the details legible. Facet chips
 * (CANDIDATE / SKILLS / EXPERIENCE / POTENTIAL) orbit the glass.
 */
export class ClarityStation extends Station {
  private crowd!: Crowd
  private magnifier!: Magnifier
  private protagonist!: Protagonist
  private floor!: any
  private ray = new Raycaster()
  private ndc = new Vector2()
  private lensTarget = new Vector3(1.5, 0, 3)
  private lensPos = new Vector3(1.5, 0, 3)
  /** starts "found" — the story moment greets the visitor; interaction takes over on move */
  private idleTime = 99
  private lastPointer = { x: 0, y: 0 }
  private chips: Mesh[] = []
  private caustic!: Mesh
  private ring!: Mesh
  private found = false
  private typeGroup = new Group()

  build(): void {
    // lensPos/lensTarget live in WORLD coords (the crowd shader wants world xz) —
    // seed them at this station's origin or the lens flies in from station 0
    this.lensTarget.set(this.ox + 1.5, 0, 3)
    this.lensPos.copy(this.lensTarget)

    this.floor = makeFloor(240, { grid: 0.35, cell: 1.35, glow: C.indigo }) as any
    this.group.add(this.floor)
    this.group.add(makeShadowCatcher(150, 0.13))

    this.crowd = new Crowd(this.engine.q.crowdCount, 92, 3.2, 7)
    this.crowd.mesh.castShadow = true
    this.group.add(this.crowd.group)

    this.protagonist = new Protagonist(1.06)
    this.protagonist.group.position.set(0, 0, 0)
    this.group.add(this.protagonist.group)
    this.protagonist.setIntensity(0.4)

    // dashed "target acquired" ring around the one
    this.ring = new Mesh(new PlaneGeometry(5.4, 5.4), new MeshBasicMaterial({
      map: dashedRingTexture(), transparent: true, depthWrite: false, fog: false,
    } as any))
    this.ring.rotation.x = -Math.PI / 2
    this.ring.position.y = 0.03
    this.ring.renderOrder = 2
    this.group.add(this.ring)

    // ——— the lens ———
    this.magnifier = new Magnifier(2.9)
    this.magnifier.group.position.set(1.5, 3.4, 3)
    this.magnifier.group.traverse((o: any) => { o.castShadow = true })
    this.group.add(this.magnifier.group)
    this.caustic = new Mesh(new RingGeometry(2.1, 3.2, 48), new MeshBasicMaterial({
      color: 0x9b8cff, transparent: true, opacity: 0.2, blending: AdditiveBlending,
      depthWrite: false, fog: false,
    } as any))
    this.caustic.rotation.x = -Math.PI / 2
    this.caustic.position.y = 0.06
    this.caustic.renderOrder = 2
    this.group.add(this.caustic)

    // ——— facet chips orbit the lens ———
    STORY.clarity.facets.forEach((f, i) => {
      const isHero = f === 'CANDIDATE'
      const tex: CanvasTexture = chipTexture(f, isHero ? '#4f46e5' : '#6b7094', isHero ? '#8b5cf6' : '#8b90b4')
      const chip = new Mesh(new PlaneGeometry(2.6, 0.72), new MeshBasicMaterial({
        map: tex, transparent: true, fog: false, toneMapped: false, depthWrite: false,
      } as any))
      ;(chip as any).userData = { i, phase: (i / STORY.clarity.facets.length) * Math.PI * 2 }
      chip.renderOrder = 4
      this.chips.push(chip)
      this.group.add(chip)
    })

    // ——— type (upper-center, clear of the DOM copy at left) ———
    const l1 = makeText(STORY.clarity.lines[0], { size: 1.9, color: C.ink })
    l1.position.set(2.5, 10.0, -20)
    l1.curveRadius = 17
    const l2 = makeGradientText(STORY.clarity.lines[1], { size: 1.35 })
    l2.position.set(2.8, 7.9, -21)
    l2.curveRadius = 18
    this.typeGroup.add(l1, l2)
    this.group.add(this.typeGroup)

    // atmosphere
    const haze = makeHazeCard(0xe6e4f7, 160, 44, 0.55)
    haze.position.set(0, 8, -46)
    this.group.add(haze)
    const mist = makeMist(120, 0xffffff, 0.22)
    ;(this as any).mist = mist
    this.group.add(mist)
  }

  camera(l: number, out: CamPose): void {
    if (l < 0.8) {
      // descend from the telescope's sky into the crowd — high 30° → lens level
      const u = l / 0.8
      const e = u * u * (3 - 2 * u)
      this.w(-9 + 4.5 * e, 7.6 - 4.4 * e, 15 - 5.5 * e, out.pos)
      this.w(0.6, 1.5 + 1.2 * (1 - e), -1, out.look)
      out.fov = 45
      out.roll = 0.012 * (1 - e)
    } else {
      // the lens centers and we pass through the glass
      const u = (l - 0.8) / 0.2
      const e = u * u * (3 - 2 * u)
      this.w(-4.5 + 3.3 * e, 3.2, 9.5 - 4.3 * e, out.pos)
      this.w(0.9 - 0.9 * e, 2.6 - 1.2 * e, 1.2 - 1.2 * e, out.look)
      out.fov = 45 + 8 * e
    }
  }

  update(dt: number, time: number, l: number): void {
    this.floor.uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time

    // ——— pointer → lens position on the floor ———
    const p = state.pointer
    const moved = Math.abs(p.x - this.lastPointer.x) + Math.abs(p.y - this.lastPointer.y) > 0.002
    this.lastPointer.x = p.x; this.lastPointer.y = p.y
    this.idleTime = moved ? 0 : this.idleTime + dt

    const centerPull = Math.min(1, Math.max(0, (l - 0.62) / 0.38))
    if (this.idleTime > 5 || centerPull > 0) {
      this.lensTarget.set(this.ox, 0, 0) // auto-find the one
    } else {
      this.ndc.set(p.x, p.y)
      this.ray.setFromCamera(this.ndc, this.engine.camera)
      const d = this.ray.ray.direction
      const o = this.ray.ray.origin
      if (d.y < -0.05) {
        const tt = -o.y / d.y
        const hx = o.x + d.x * tt
        const hz = o.z + d.z * tt
        this.lensTarget.set(
          this.ox + Math.max(-15, Math.min(15, hx - this.ox)),
          0,
          Math.max(-13, Math.min(13, hz)),
        )
      }
    }
    const k = 1 - Math.exp(-dt * 3.2)
    this.lensPos.lerp(this.lensTarget, k)

    this.magnifier.group.position.set(this.lensPos.x - this.ox, 3.2 - centerPull * 0.7, this.lensPos.z)
    // presented at a 3/4 tilt so the glass and rim catch the camera — a flat
    // chrome ring reads as nothing against the porcelain
    this.magnifier.group.rotation.x = -0.62 - centerPull * (Math.PI / 2 * 0.88 - 0.62)
    this.magnifier.update(time)

    this.crowd.setLens(this.lensPos.x, this.lensPos.z, 3.4)
    this.crowd.update(time, state.reducedMotion ? 0 : 1)

    this.caustic.position.set(this.lensPos.x - this.ox, 0.06, this.lensPos.z)
    ;(this.caustic.material as MeshBasicMaterial).opacity = 0.13 + centerPull * 0.12

    // the one ignites when found
    const dist = Math.hypot(this.lensPos.x - this.ox, this.lensPos.z)
    const found = Math.max(0, 1 - dist / 3.2)
    this.protagonist.setIntensity(0.55 + found * 1.2)
    this.protagonist.update(time)
    this.protagonist.syncGradient()
    this.ring.rotation.z = time * 0.14
    ;(this.ring.material as MeshBasicMaterial).opacity = 0.35 + found * 0.6
    if (found > 0.72 && !this.found) { this.found = true; bus.emit('sfx', 'found') }
    if (found < 0.3) this.found = false

    // facet chips orbit the lens; they only speak when the lens is looking
    const lensW = this.magnifier.group.position
    this.chips.forEach((chip) => {
      const ud = (chip as any).userData
      const a = ud.phase + time * 0.35
      const r = 3.9
      chip.position.set(
        lensW.x + Math.cos(a) * r,
        lensW.y + Math.sin(a * 1.7) * 0.7 + 0.4,
        lensW.z + Math.sin(a) * r,
      )
      chip.quaternion.copy(this.engine.camera.quaternion)
      const m = chip.material as MeshBasicMaterial
      m.opacity = (0.5 + found * 0.5) * (1 - centerPull * 0.85)
      const pop = ud.i === 0 ? 1 + found * 0.12 : 1
      chip.scale.setScalar(pop)
    })

    // passing the glass — a soft flash hands over to the compass
    if (l > 0.96) this.engine.flash(0.45)

    this.typeGroup.visible = innerWidth / innerHeight > 0.85
    this.typeGroup.position.y = Math.sin(time * 0.4 + 1) * 0.06
  }
}

export function addClarityBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'clarity',
    range: [0.122, 0.185],
    style: { left: '6vw', top: '16vh', maxWidth: '430px' },
    html: `
      <div class="kicker">02 · ${STORY.clarity.kicker}</div>
      <h2 class="m-only" style="font-size: clamp(30px, 3.4vw, 46px)">WE LOOK <span class="g">DEEPER.</span></h2>
      <p class="lead">${STORY.clarity.lead}</p>
    `,
    parallax: 20,
  })
}
