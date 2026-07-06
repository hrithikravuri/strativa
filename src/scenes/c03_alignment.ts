import {
  AdditiveBlending, BoxGeometry, ConeGeometry, CylinderGeometry, Group, Mesh,
  MeshBasicMaterial, PlaneGeometry, SphereGeometry, TorusGeometry,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { state } from '../core/Bus'
import {
  chipTexture, chrome, dialTexture, getFigurineGeometry, gradientGlowMaterial, makeFloor, makeGradientText,
  makeHazeCard, makeMist, makeOrbitRing, makeShadowCatcher, makeText, porcelain,
  violetGlass, C, FONT_MONO,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { STORY } from '../data/content'

/**
 * CH 3 · ALIGNMENT — the compass (20–31%).
 * Through the lens glass, the world resolves into an instrument: a monumental
 * compass set into the porcelain floor. The needle searches, then locks toward
 * the gate on the horizon — and the floor lights the route.
 */
export class AlignmentStation extends Station {
  private needle!: Group
  private needleAngle = 0
  private floor!: any
  private routeDashes: Mesh[] = []
  private gate!: Group
  private rings: Group[] = []
  private pills: Mesh[] = []
  private locked = false

  build(): void {
    this.floor = makeFloor(260, { grid: 0.24, cell: 2.0, circuit: 0.55, glow: C.indigo }) as any
    this.floor.uniforms.uBoot.value = 0 // route boots when the needle locks
    this.group.add(this.floor)
    this.group.add(makeShadowCatcher(160, 0.14))

    // ——— the instrument: base, dial face, bezel ———
    const base = new Mesh(new CylinderGeometry(8.6, 9.4, 0.7, 72), porcelain({ color: 0xffffff, roughness: 0.25 }))
    base.position.y = 0.35
    base.castShadow = true
    this.group.add(base)
    const face = new Mesh(new CylinderGeometry(8.1, 8.1, 0.12, 72), porcelain({ color: 0xfbfcff, roughness: 0.4 }))
    face.position.y = 0.76
    this.group.add(face)
    const dial = new Mesh(new PlaneGeometry(15.6, 15.6), new MeshBasicMaterial({
      map: dialTexture(1024, 'rgba(11,16,46,0.55)', 'rgba(99,82,236,0.85)'),
      transparent: true, depthWrite: false, fog: false,
    } as any))
    dial.rotation.x = -Math.PI / 2
    dial.position.y = 0.84
    dial.renderOrder = 2
    this.group.add(dial)
    const bezel = new Mesh(new TorusGeometry(8.35, 0.28, 16, 96), chrome())
    bezel.rotation.x = Math.PI / 2
    bezel.position.y = 0.78
    bezel.castShadow = true
    this.group.add(bezel)

    // ——— the needle — violet glass diamond on a chrome pivot ———
    this.needle = new Group()
    const needleMat = gradientGlowMaterial(C.indigo, C.violet, 1.1, false)
    needleMat.uniforms.uMinY.value = 0.9
    needleMat.uniforms.uMaxY.value = 2.4
    const half = new Mesh(new ConeGeometry(0.62, 6.6, 4), needleMat)
    half.rotation.x = Math.PI / 2
    half.rotation.y = Math.PI / 4
    half.scale.set(1, 1, 0.28)
    half.position.z = -3.3
    const tail = new Mesh(new ConeGeometry(0.62, 3.2, 4), porcelain({ color: 0xe9ebf5, roughness: 0.35 }))
    tail.rotation.x = -Math.PI / 2
    tail.rotation.y = Math.PI / 4
    tail.scale.set(1, 1, 0.28)
    tail.position.z = 1.6
    const pivot = new Mesh(new SphereGeometry(0.5, 24, 18), chrome())
    pivot.position.y = 0.1
    const glowTip = new Mesh(new SphereGeometry(0.16, 12, 10), new MeshBasicMaterial({
      color: C.violet, fog: false, toneMapped: false,
    } as any))
    glowTip.position.z = -6.5
    this.needle.add(half, tail, pivot, glowTip)
    this.needle.position.y = 1.35
    this.needle.children.forEach((c2) => { c2.castShadow = true })
    this.group.add(this.needle)

    // ——— STRATEGY / TALENT poles ———
    STORY.alignment.pills.forEach((label, i) => {
      const pill = new Mesh(new PlaneGeometry(3.4, 0.95), new MeshBasicMaterial({
        map: chipTexture(label, i === 0 ? '#4f46e5' : '#8b5cf6', i === 0 ? '#3b82f6' : '#c026d3'),
        transparent: true, fog: false, toneMapped: false, depthWrite: false,
      } as any))
      pill.position.set(0, 2.4, i === 0 ? -10.2 : 10.2)
      pill.renderOrder = 4
      this.pills.push(pill)
      this.group.add(pill)
      // pole marker
      const post = new Mesh(new CylinderGeometry(0.07, 0.09, 2.1, 10), chrome())
      post.position.set(pill.position.x, 1.05, pill.position.z)
      this.group.add(post)
    })

    // ——— the route: saturated dashes racing toward the horizon gate ———
    // (normal blending — additive glow disappears against a white world)
    for (let i = 0; i < 22; i++) {
      const d = new Mesh(new PlaneGeometry(0.5, 1.7), new MeshBasicMaterial({
        color: i % 3 === 0 ? C.violet : C.indigo, transparent: true, opacity: 0,
        depthWrite: false, fog: false, toneMapped: false,
      } as any))
      d.rotation.x = -Math.PI / 2
      d.position.set(0, 0.05, -10.5 - i * 2.7)
      d.renderOrder = 2
      this.routeDashes.push(d)
      this.group.add(d)
    }

    // ——— the far gate (chapter 4's door, previewed for continuity) ———
    this.gate = new Group()
    const arch = new Mesh(new BoxGeometry(14, 16, 1.2), porcelain({ color: 0xf1f2f9, roughness: 0.35 }))
    arch.position.y = 8
    // a dark doorway so the destination reads against the porcelain
    const doorway = new Mesh(new PlaneGeometry(4.6, 9.5), new MeshBasicMaterial({
      color: 0x1b1743, fog: false,
    } as any))
    doorway.position.set(0, 4.75, 0.62)
    const holeGlow = new Mesh(new TorusGeometry(1.7, 0.14, 12, 48), new MeshBasicMaterial({
      color: C.violet, transparent: true, opacity: 0.9, fog: false, toneMapped: false,
    } as any))
    holeGlow.position.set(0, 6.4, 0.7)
    this.gate.add(arch, doorway, holeGlow)
    this.gate.position.set(0, 0, -72)
    this.group.add(this.gate)

    // ——— type ———
    const t1 = makeText(STORY.alignment.lines[0], { size: 1.75, color: C.ink })
    t1.position.set(-8.5, 9.8, -30)
    t1.rotation.z = 0.03
    const t2 = makeGradientText(STORY.alignment.lines[1], { size: 0.95 })
    t2.position.set(-7.5, 7.9, -30)
    this.group.add(t1, t2)

    // depth dressing: watchers along the route, orbit rings, haze
    const wMat = porcelain({ color: 0xf0f1f8, roughness: 0.5 })
    for (const [x, z, s] of [[-13, -20, 1.7], [12, -30, 2.1], [-15, -44, 2.6], [16, -8, 1.5]] as const) {
      const f = new Mesh(getFigurineGeometry('low'), wMat)
      f.position.set(x, 0, z)
      f.scale.setScalar(s)
      f.rotation.y = Math.atan2(-x, -z + 0.001)
      f.castShadow = true
      this.group.add(f)
    }
    for (const r of [12.5, 15.5]) {
      const ring = makeOrbitRing(r, 5, 0.5, -0.06)
      ring.position.set(0, 4.4, 0)
      this.rings.push(ring)
      this.group.add(ring)
    }
    const haze = makeHazeCard(0xe4e2f6, 190, 52, 0.55)
    haze.position.set(0, 10, -86)
    this.group.add(haze)
    const mist = makeMist(130, 0xffffff, 0.2)
    ;(this as any).mist = mist
    this.group.add(mist)
  }

  camera(l: number, out: CamPose): void {
    if (l < 0.38) {
      // top-down on the whole instrument (circle continuity from the lens) → tilt out
      const u = l / 0.38
      const e = u * u * (3 - 2 * u)
      this.w(0, 24.5 - 15 * e, 2 + 7 * e, out.pos)
      this.w(0, 1.2, -2.5 * e, out.look)
      out.fov = 46
    } else {
      // swing behind the needle and race down the lit route toward the gate
      const u = (l - 0.38) / 0.62
      const e = u * u * (3 - 2 * u)
      this.w(0 + Math.sin(u * 1.4) * 2.2, 8 - 3.6 * e, 8.5 - 22 * e, out.pos)
      this.w(0, 2.4 + 2.4 * e, -18 - 40 * e, out.look)
      out.fov = 46 + 6 * e
      out.roll = -0.012 * Math.sin(e * Math.PI)
    }
  }

  update(dt: number, time: number, l: number): void {
    this.floor.uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time

    // needle: searching sweeps → decisive lock toward the gate (-Z ⇒ angle 0)
    const settle = smooth(0.12, 0.42, l)
    const wander = Math.sin(time * 1.1) * 1.7 + Math.sin(time * 0.53 + 2) * 1.1
    const target = wander * (1 - settle) + state.pointer.x * 0.12 * (1 - settle)
    this.needleAngle += (target - this.needleAngle) * Math.min(1, dt * 3.5)
    this.needle.rotation.y = this.needleAngle
    if (settle > 0.95 && !this.locked) {
      this.locked = true
      this.engine.flash(0.18)
      this.engine.aberrate(0.3)
    }
    if (settle < 0.5) this.locked = false

    // route boots outward once locked
    const fu = this.floor.uniforms
    fu.uBoot.value = Math.min(1.4, fu.uBoot.value + (settle > 0.9 ? dt * 0.5 : -dt * 0.8))
    if (fu.uBoot.value < 0) fu.uBoot.value = 0

    // dashes light in sequence and stream toward the gate
    this.routeDashes.forEach((d2, i) => {
      const on = smooth(0.42 + i * 0.014, 0.5 + i * 0.014, l)
      const stream = (time * 3 + i) % 1
      ;(d2.material as MeshBasicMaterial).opacity = on * (0.32 + 0.5 * (1 - stream))
      d2.position.z = -10.5 - i * 2.7 - stream * 1.2
    })

    // gate glow answers the route
    const gateGlow = this.gate.children[1] as Mesh
    ;(gateGlow.material as MeshBasicMaterial).opacity = 0.4 + smooth(0.5, 0.8, l) * 0.6 + Math.sin(time * 2.4) * 0.08
    gateGlow.scale.setScalar(1 + smooth(0.5, 0.9, l) * 0.15)

    // pills face camera, breathe
    this.pills.forEach((pl, i) => {
      pl.quaternion.copy(this.engine.camera.quaternion)
      pl.position.y = 2.6 + Math.sin(time * 0.9 + i * 2) * 0.12
    })
    for (const r of this.rings) r.rotation.z += dt * (r as any).userData.spin
  }
}

const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

export function addAlignmentBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'alignment',
    range: [0.208, 0.292],
    style: { left: '6vw', bottom: '11vh', maxWidth: '430px' },
    html: `
      <div class="kicker">03 · ${STORY.alignment.kicker}</div>
      <h2 style="font-size: clamp(28px, 3vw, 42px)">DIRECTION <span class="g">MATTERS.</span></h2>
      <p class="lead">${STORY.alignment.lead}</p>
    `,
    parallax: 18,
  })
}
