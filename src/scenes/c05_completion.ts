import {
  AdditiveBlending, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry,
  ShapeGeometry, TorusGeometry,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus } from '../core/Bus'
import {
  chrome, getFigurineGeometry, jigsawTexture, keyShape, makeFloor, makeGlowSprite,
  makeGradientText, makeHazeCard, makeMist, makeOrbitRing, makeShadowCatcher, makeText,
  porcelain, violetGlass, C,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { STORY } from '../data/content'

/**
 * CH 5 · COMPLETION — the puzzle (40–50.5%).
 * Beyond the door: a porcelain table of interlocking pieces, one socket empty —
 * and the socket is the key's own silhouette. The piece descends, clicks,
 * and light races through every seam. "We don't fill positions. We complete teams."
 */
export class CompletionStation extends Station {
  private piece!: Group
  private socketGlow!: Mesh
  private seamPulse!: Mesh
  private floor!: any
  private rings: Group[] = []
  private watchers: Mesh[] = []
  private clicked = false

  build(): void {
    this.floor = makeFloor(260, { grid: 0.16, cell: 2.4, glow: C.violet }) as any
    this.group.add(this.floor)
    this.group.add(makeShadowCatcher(160, 0.14))

    // ——— the puzzle table: a monumental low slab etched with jigsaw seams ———
    const slab = new Mesh(new ExtrudeGeometry(roundedRect(30, 22, 2.2), {
      depth: 1.5, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, bevelSegments: 3,
    }), porcelain({ color: 0xfdfdff, roughness: 0.3 }))
    slab.rotation.x = -Math.PI / 2
    slab.position.y = 1.5 + 0.3
    slab.castShadow = true
    this.group.add(slab)
    const seams = new Mesh(new PlaneGeometry(30, 22), new MeshBasicMaterial({
      map: jigsawTexture(9, 7, 'rgba(11,16,46,0.34)', 5), transparent: true,
      depthWrite: false, fog: false,
    } as any))
    seams.rotation.x = -Math.PI / 2
    seams.position.y = 3.62
    seams.renderOrder = 2
    this.group.add(seams)
    // glowing seam layer that ignites at the click
    this.seamPulse = new Mesh(new PlaneGeometry(30, 22), new MeshBasicMaterial({
      map: jigsawTexture(9, 7, 'rgba(139,92,246,0.95)', 5), transparent: true, opacity: 0,
      blending: AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
    } as any))
    this.seamPulse.rotation.x = -Math.PI / 2
    this.seamPulse.position.y = 3.63
    this.seamPulse.renderOrder = 3
    this.group.add(this.seamPulse)

    // ——— the socket: key-silhouette recess + glow ———
    const socketMat = new MeshBasicMaterial({ color: 0x191d46, fog: false } as any)
    const socket = new Mesh(new ShapeGeometry(keyShape(), 24), socketMat)
    socket.rotation.x = -Math.PI / 2
    socket.scale.setScalar(1.45)
    socket.position.set(0, 3.64, 0)
    socket.renderOrder = 2
    this.group.add(socket)
    this.socketGlow = makeGlowSprite(9, 'rgba(196,181,253,0.9)', 'rgba(139,92,246,0.4)', 'rgba(139,92,246,0)')
    this.socketGlow.rotation.x = -Math.PI / 2
    this.socketGlow.position.set(0, 3.66, 0)
    this.group.add(this.socketGlow)

    // ——— the missing piece — the key laid flat, now reading as a puzzle piece ———
    this.piece = new Group()
    const pieceMesh = new Mesh(
      new ExtrudeGeometry(keyShape(), { depth: 0.5, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.08, bevelSegments: 3, curveSegments: 24 }),
      chrome(),
    )
    pieceMesh.castShadow = true
    const inlay = new Mesh(new TorusGeometry(0.42, 0.09, 10, 40), violetGlass(0.8))
    inlay.position.set(-1.6, 0, 0.3)
    this.piece.add(pieceMesh, inlay)
    this.piece.scale.setScalar(1.45)
    this.group.add(this.piece)

    // ——— surrounding pieces already in place: a few raised jigsaw tiles with figures ———
    const tileMat = porcelain({ color: 0xf4f5fb, roughness: 0.4 })
    const wMat = porcelain({ color: 0xffffff, roughness: 0.35 })
    for (const [x, z, s] of [[-9, -5, 1], [8, 4, 1.15], [-6, 7, 0.9], [10, -6, 1]] as const) {
      const tile = new Mesh(new ExtrudeGeometry(roundedRect(3.3, 3.3, 0.5), { depth: 0.5, bevelEnabled: false }), tileMat)
      tile.rotation.x = -Math.PI / 2
      tile.position.set(x, 3.66, z)
      this.group.add(tile)
      const f = new Mesh(getFigurineGeometry('low'), wMat)
      f.position.set(x, 4.2, z)
      f.scale.setScalar(1.5 * s)
      f.rotation.y = Math.atan2(-x, -z)
      f.castShadow = true
      this.watchers.push(f)
      this.group.add(f)
    }

    // ——— type — billboarded above the table so the orbit can always read it ———
    const t1 = makeText(STORY.completion.lines[0], { size: 1.45, color: C.ink })
    t1.position.set(-0.5, 13.2, -6)
    const t2 = makeGradientText(STORY.completion.lines[1], { size: 2.1 })
    t2.position.set(0, 10.7, -6)
    ;(this as any).typeLines = [t1, t2]
    this.group.add(t1, t2)

    // garnish + atmosphere
    for (const r of [11, 13.5]) {
      const ring = makeOrbitRing(r, 5, 0.46, 0.08)
      ring.position.set(0, 5, 0)
      this.rings.push(ring)
      this.group.add(ring)
    }
    const haze = makeHazeCard(0xe9e2f7, 180, 48, 0.5)
    haze.position.set(0, 9, -56)
    this.group.add(haze)
    const mist = makeMist(130, 0xf6f2fc, 0.2)
    ;(this as any).mist = mist
    this.group.add(mist)
  }

  camera(l: number, out: CamPose): void {
    if (l < 0.62) {
      // out of the flood: high approach orbiting down toward the socket —
      // wide enough to hold the table, the descending piece and the sky type
      const u = l / 0.62
      const e = u * u * (3 - 2 * u)
      const ang = -0.75 + e * 1.0
      const r = 25 - 9 * e
      this.w(Math.sin(ang) * r, 12.5 - 4.5 * e, Math.cos(ang) * r, out.pos)
      this.w(0, 3.2, 0, out.look)
      out.fov = 46
      out.roll = 0.012 * (1 - e)
    } else {
      // settle to a low hero 3/4 as the piece clicks home
      const u = (l - 0.62) / 0.38
      const e = u * u * (3 - 2 * u)
      this.w(5.5 + 2 * e, 7.4 - 1.6 * e, 14.5 - 2.5 * e, out.pos)
      this.w(0, 3.3, 0, out.look)
      out.fov = 45
    }
  }

  update(dt: number, time: number, l: number): void {
    this.floor.uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time

    // the piece glides in from upper-right, lays flat, then drops home —
    // the approach path stays clear of the camera axis
    const hover = smooth(0.0, 0.5, l)
    const drop = smooth(0.5, 0.75, l)
    const y = 10.4 - hover * 5.1 - drop * 1.55 // ends ~3.75, flush with the tabletop
    this.piece.position.set(
      (1 - drop) * (5.5 - hover * 4.2 + Math.sin(time * 0.7) * 0.35),
      y,
      (1 - drop) * (2.5 - hover * 2.1),
    )
    this.piece.rotation.x = -Math.PI / 2 * smooth(0.05, 0.4, l) // lays flat early
    this.piece.rotation.z = (1 - drop) * (0.3 + Math.sin(time * 0.8) * 0.1)

    if (drop > 0.96 && !this.clicked) {
      this.clicked = true
      this.engine.flash(0.35)
      this.engine.aberrate(0.5)
      bus.emit('sfx', 'click')
      this.floor.uniforms.uRipple.value.set(0, 0, time, 1.1)
    }
    if (drop < 0.5) this.clicked = false

    // socket beckons until filled; seams ignite after the click
    const gm = this.socketGlow.material as MeshBasicMaterial
    gm.opacity = (1 - drop) * (0.5 + Math.sin(time * 2.6) * 0.18)
    const pulse = smooth(0.75, 0.9, l)
    ;(this.seamPulse.material as MeshBasicMaterial).opacity = pulse * (0.55 + Math.sin(time * 3.2) * 0.18)

    for (const tl of ((this as any).typeLines ?? [])) tl.quaternion.copy(this.engine.camera.quaternion)

    // watchers turn toward the click; breathe
    this.watchers.forEach((f, i) => {
      f.position.y = 4.2 + Math.sin(time * 1.2 + i * 1.7) * 0.04
    })
    for (const r of this.rings) r.rotation.z += dt * (r as any).userData.spin
  }
}

const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

import { Shape } from 'three'
function roundedRect(w: number, h: number, r: number): Shape {
  const s = new Shape()
  s.moveTo(-w / 2 + r, -h / 2)
  s.lineTo(w / 2 - r, -h / 2)
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r)
  s.lineTo(w / 2, h / 2 - r)
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2)
  s.lineTo(-w / 2 + r, h / 2)
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r)
  s.lineTo(-w / 2, -h / 2 + r)
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2)
  s.closePath()
  return s
}

export function addCompletionBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'completion',
    range: [0.408, 0.482],
    style: { left: '6vw', top: '16vh', maxWidth: '440px' },
    html: `
      <div class="kicker">05 · ${STORY.completion.kicker}</div>
      <h2 class="m-only" style="font-size: clamp(28px, 3vw, 42px)">WE DON'T FILL POSITIONS.<br><span class="g">WE COMPLETE TEAMS.</span></h2>
      <p class="lead">${STORY.completion.lead}</p>
    `,
    parallax: 18,
  })
}
