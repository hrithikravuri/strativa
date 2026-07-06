import {
  AdditiveBlending, BoxGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial,
  Path, PlaneGeometry, Shape, TorusGeometry,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus } from '../core/Bus'
import { makeKey } from '../actors/Props'
import {
  makeFloor, makeGlowSprite, makeGradientText, makeHazeCard, makeMist, makeOrbitRing,
  makeShadowCatcher, makeText, porcelain, C,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { STORY } from '../data/content'

/**
 * CH 4 · CONNECTION — the key (31–40%).
 * The route ends at a porcelain gate. The compass needle has become a key.
 * It slides home, turns — and purple light floods through the opening door.
 */
export class ConnectionStation extends Station {
  private key!: Group
  private ring!: Mesh
  private doorGlow!: Mesh
  private aperture!: Mesh
  private floor!: any
  private rings: Group[] = []
  private turned = false
  private clicked = false

  build(): void {
    this.floor = makeFloor(240, { grid: 0.2, cell: 2.2, circuit: 0.4, glow: C.violet }) as any
    this.group.add(this.floor)
    this.group.add(makeShadowCatcher(150, 0.14))

    // ——— the gate wall with keyhole aperture ———
    const wall = new Shape()
    wall.moveTo(-26, 0); wall.lineTo(26, 0); wall.lineTo(26, 19); wall.lineTo(-26, 19); wall.closePath()
    const hole = new Path()
    const cy = 5.6, r = 1.9
    for (let a = 0; a <= 32; a++) {
      const t = 0.6 + (a / 32) * (Math.PI * 2 - 1.2)
      hole[a === 0 ? 'moveTo' : 'lineTo'](Math.cos(t + Math.PI / 2) * r, cy + Math.sin(t + Math.PI / 2) * r)
    }
    hole.lineTo(1.0, 1.5)
    hole.lineTo(-1.0, 1.5)
    hole.closePath()
    wall.holes.push(hole)
    const wallMesh = new Mesh(
      new ExtrudeGeometry(wall, { depth: 1.4, bevelEnabled: false }),
      porcelain({ color: 0xf3f4fa, roughness: 0.3 }),
    )
    wallMesh.position.set(0, 0, -0.7)
    this.group.add(wallMesh)

    // pilasters + colonnade for scale and depth
    const pilMat = porcelain({ color: 0xeceef6, roughness: 0.4 })
    for (const side of [-1, 1]) {
      const pil = new Mesh(new BoxGeometry(2.2, 21, 2.2), pilMat)
      pil.position.set(side * 8.5, 10.5, 0.4)
      pil.castShadow = true
      this.group.add(pil)
      for (let i = 1; i <= 4; i++) {
        const c = new Mesh(new BoxGeometry(1.5, 13 + i, 1.5), pilMat)
        c.position.set(side * (12 + i * 4.2), (13 + i) / 2, 6 + i * 5)
        this.group.add(c)
      }
    }

    // glowing keyhole ring + violet light through the hole
    this.ring = new Mesh(new TorusGeometry(2.25, 0.11, 12, 64), new MeshBasicMaterial({
      color: C.violet, transparent: true, opacity: 0.75, fog: false, toneMapped: false,
    } as any))
    this.ring.position.set(0, 5.6, 0.78)
    this.group.add(this.ring)
    this.doorGlow = makeGlowSprite(7, 'rgba(216,196,255,0.95)', 'rgba(139,92,246,0.5)', 'rgba(139,92,246,0)')
    this.doorGlow.position.set(0, 5.4, 0.5)
    this.group.add(this.doorGlow)
    // dark backing so the hole reads as a hole until the flood
    this.aperture = new Mesh(new PlaneGeometry(6.4, 9.2), new MeshBasicMaterial({
      color: 0x14103a, fog: false, transparent: true,
    } as any))
    this.aperture.position.set(0, 5.2, -2.1)
    this.group.add(this.aperture)

    // ——— the key (the needle, reborn) ———
    // inner carries the aim (blade +X → -Z, into the wall); the outer group turns
    // about the blade axis so the bow spins like a real key.
    const inner = makeKey(1.35)
    inner.rotation.y = Math.PI / 2
    this.key = new Group()
    this.key.add(inner)
    this.key.position.set(0, 5.6, 17)
    this.group.add(this.key)

    // ——— type — staggered around the gate ———
    const t1 = makeText(STORY.connection.lines[0], { size: 1.35, color: C.ink })
    t1.position.set(-12.5, 13.2, 4)
    t1.rotation.z = 0.03
    t1.rotation.y = 0.28
    const t2 = makeGradientText(STORY.connection.lines[1], { size: 2.5 })
    t2.position.set(0, 11.4, 2)
    const t3 = makeText(STORY.connection.lines[2], { size: 1.0, color: C.ink })
    t3.position.set(11, 9.2, 4)
    t3.rotation.z = -0.03
    t3.rotation.y = -0.26
    this.group.add(t1, t2, t3)

    // garnish + atmosphere
    for (const r of [4.2, 5.4]) {
      const ring = makeOrbitRing(r, 4, 0.35, 0.12)
      ring.position.set(0, 5.6, 6)
      this.rings.push(ring)
      this.group.add(ring)
    }
    const haze = makeHazeCard(0xe9e4f8, 170, 50, 0.5)
    haze.position.set(0, 11, -30)
    this.group.add(haze)
    const mist = makeMist(110, 0xf3effc, 0.22)
    ;(this as any).mist = mist
    this.group.add(mist)
  }

  camera(l: number, out: CamPose): void {
    if (l < 0.55) {
      // arrive with the key: 3/4 hero of key + gate
      const u = l / 0.55
      const e = u * u * (3 - 2 * u)
      this.w(-11 + 6 * e, 7.4 - 1.6 * e, 21 - 8.5 * e, out.pos)
      this.w(0, 5.4, 4 - 2 * e, out.look)
      out.fov = 45
      out.roll = 0.012 * (1 - e)
    } else if (l < 0.82) {
      // the turn — framed with the gate, not buried in the bow
      const u = (l - 0.55) / 0.27
      const e = u * u * (3 - 2 * u)
      this.w(-7 + 2.5 * e, 6.3, 15.5 - 3 * e, out.pos)
      this.w(0, 5.4, 1.5, out.look)
      out.fov = 45 + 2 * e
    } else {
      // align to the axis and pass THROUGH the keyhole into the flood
      const u = (l - 0.82) / 0.18
      const e = u * u * (3 - 2 * u)
      this.w(-2 * (1 - e), 5.6, 8 - 12.5 * e, out.pos)
      this.w(0, 5.6, -14, out.look)
      out.fov = 48 + 10 * e
    }
  }

  update(dt: number, time: number, l: number): void {
    this.floor.uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time

    // key: glide 0→0.42 · seat 0.42→0.55 (click) · turn 0.58→0.78
    const glide = smooth(0.02, 0.42, l)
    const seat = smooth(0.42, 0.55, l)
    const turn = smooth(0.58, 0.78, l)
    this.key.position.z = 17 - glide * 12.2 - seat * 2.9 // blade reaches into the wall
    this.key.position.y = 5.6 + Math.sin(time * 1.2) * 0.06 * (1 - seat)
    this.key.rotation.z = -turn * Math.PI / 2
    this.key.visible = l < 0.9

    if (seat > 0.9 && !this.clicked) {
      this.clicked = true
      this.engine.flash(0.12)
      bus.emit('sfx', 'click')
    }
    if (seat < 0.4) this.clicked = false
    if (turn > 0.9 && !this.turned) {
      this.turned = true
      this.engine.flash(0.4)
      this.engine.aberrate(0.7)
      bus.emit('sfx', 'key')
    }
    if (turn < 0.4) this.turned = false

    // the door answers: ring swells, violet light pours out, backing dissolves
    ;(this.ring.material as MeshBasicMaterial).opacity = 0.6 + turn * 0.4 + Math.sin(time * 3) * 0.07
    this.ring.scale.setScalar(1 + turn * 0.08)
    const flood = smooth(0.74, 0.96, l)
    const gm = this.doorGlow.material as MeshBasicMaterial
    gm.opacity = flood * (0.65 + Math.sin(time * 2.2) * 0.08)
    this.doorGlow.scale.setScalar(1 + flood * 1.8)
    this.doorGlow.quaternion.copy(this.engine.camera.quaternion)
    ;(this.aperture.material as MeshBasicMaterial).opacity = 1 - flood
    if (l > 0.94) this.engine.flash(0.55) // portal whiteout into ch5

    for (const r of this.rings) r.rotation.z += dt * (r as any).userData.spin
  }
}

const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

export function addConnectionBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'connection',
    range: [0.318, 0.378],
    style: { left: '6vw', top: '17vh', maxWidth: '430px' },
    html: `
      <div class="kicker">04 · ${STORY.connection.kicker}</div>
      <h2 class="m-only" style="font-size: clamp(28px, 3vw, 42px)">THE RIGHT TALENT<br><span class="g">UNLOCKS</span> EVERYTHING.</h2>
      <p class="lead">${STORY.connection.lead}</p>
    `,
    parallax: 18,
  })
}
