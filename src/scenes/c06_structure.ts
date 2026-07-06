import {
  Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, Raycaster,
  Vector2, Vector3,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { state } from '../core/Bus'
import { makeBlockGeometry } from '../actors/Props'
import {
  chipTexture, gradientGlowMaterial, makeFloor, makeGradientText, makeHazeCard, makeMist,
  makeOrbitRing, makeShadowCatcher, makeText, porcelain, violetGlass, C,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { STORY } from '../data/content'

interface BlockDef {
  /** tower slot (the structure being built) */
  tower: Vector3
  /** cube cell (where it compacts for chapter 7) */
  cube: Vector3
  /** flight origin */
  from: Vector3
  size: number
  kind: 'porcelain' | 'glass' | 'hero'
  mesh?: Mesh
  chip?: Mesh
  role?: string
}

/**
 * CH 6 · STRUCTURE — the blocks (50.5–60%).
 * The completed team becomes construction: porcelain blocks fly in and stack
 * into a capability tower — DEVELOPERS · DESIGNERS · DATA ENGINEERS ·
 * PROJECT MANAGERS · CLOUD EXPERTS — then compact into one cube.
 */
export class StructureStation extends Station {
  private defs: BlockDef[] = []
  private floor!: any
  private rings: Group[] = []
  private ray = new Raycaster()
  private ndc = new Vector2()
  private hovered = -1

  build(): void {
    this.floor = makeFloor(260, { grid: 0.42, cell: 1.8, circuit: 0.35, glow: C.indigo }) as any
    this.group.add(this.floor)
    this.group.add(makeShadowCatcher(160, 0.15))

    // plinth the tower grows from
    const plinth = new Mesh(makeBlockGeometry(7, 0.2), porcelain({ color: 0xffffff, roughness: 0.25 }))
    plinth.scale.y = 0.22
    plinth.position.y = 0.75
    plinth.castShadow = true
    this.group.add(plinth)

    // ——— the tower: 3 tiers + keystone, five blocks carry role chips ———
    const roles = STORY.structure.roles
    const layout: Array<[number, number, number, number, BlockDef['kind'], string?]> = [
      // x, y, z, size, kind, role
      [-1.75, 2.2, -1.75, 2.4, 'porcelain', roles[0]],
      [1.8, 2.2, -1.7, 2.35, 'glass'],
      [-1.7, 2.2, 1.8, 2.3, 'porcelain', roles[1]],
      [1.75, 2.2, 1.75, 2.4, 'porcelain'],
      [-1.7, 4.5, -1.75, 2.2, 'glass', roles[2]],
      [1.75, 4.45, -1.75, 2.25, 'porcelain'],
      [-1.75, 4.5, 1.75, 2.3, 'porcelain', roles[3]],
      [1.7, 4.5, 1.7, 2.2, 'glass'],
      [-0.02, 6.6, -0.02, 2.5, 'porcelain', roles[4]],
      [0, 8.75, 0, 1.9, 'hero'],
    ]
    // cube cells (3×3 footprint compacted around y≈4.6) — chapter 7 continuity
    const cell = 2.3
    const cubeAt = (i: number): Vector3 => {
      const cx = (i % 3) - 1
      const cy = Math.floor(i / 3) % 3 - 1
      const cz = (Math.floor(i / 9) + (i % 2)) % 3 - 1
      return new Vector3(cx * cell * 0.5, 4.6 + cy * cell * 0.5, cz * cell * 0.5)
    }
    layout.forEach(([x, y, z, size, kind, role], i) => {
      const from = new Vector3(
        Math.sin(i * 2.1) * 26,
        -2 - (i % 3) * 2,
        14 + Math.cos(i * 1.7) * 22,
      )
      this.defs.push({ tower: new Vector3(x, y, z), cube: cubeAt(i), from, size, kind, role })
    })

    const heroMat = gradientGlowMaterial(C.indigo, C.violet, 1.2)
    heroMat.uniforms.uMinY.value = 7.4
    heroMat.uniforms.uMaxY.value = 9.8
    this.defs.forEach((d) => {
      const mat = d.kind === 'hero'
        ? heroMat
        : d.kind === 'glass'
          ? new MeshPhysicalMaterial({
              color: 0x9d8cf4, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.62,
              clearcoat: 0.8, clearcoatRoughness: 0.15, envMapIntensity: 1.1, depthWrite: false,
            })
          : porcelain({ color: 0xfbfcff, roughness: 0.3 })
      const m = new Mesh(makeBlockGeometry(d.size, 0.12), mat)
      m.castShadow = d.kind !== 'glass'
      m.position.copy(d.from)
      d.mesh = m
      this.group.add(m)
      if (d.role) {
        const chip = new Mesh(new PlaneGeometry(3.1, 0.86), new MeshBasicMaterial({
          map: chipTexture(d.role, '#4f46e5', '#8b5cf6'), transparent: true, fog: false,
          toneMapped: false, depthWrite: false, opacity: 0,
        } as any))
        chip.renderOrder = 4
        d.chip = chip
        this.group.add(chip)
      }
    })

    // ——— type — billboarded above the tower (readable through the whole orbit) ———
    const t1 = makeText(STORY.structure.lines[0], { size: 1.35, color: C.ink })
    t1.position.set(-0.5, 11.6, 0)
    const t2 = makeGradientText(STORY.structure.lines[1], { size: 1.8 })
    t2.position.set(0, 9.6, 0)
    ;(this as any).typeLines = [t1, t2]
    this.group.add(t1, t2)

    // depth dressing
    for (const r of [8, 10.5]) {
      const ring = makeOrbitRing(r, 4, 0.55, -0.1)
      ring.position.set(0, 5.4, 0)
      this.rings.push(ring)
      this.group.add(ring)
    }
    // distant half-built towers — the industry beyond
    const farMat = porcelain({ color: 0xeceef7, roughness: 0.5 })
    for (const [x, z, n, s] of [[-24, -30, 3, 1.6], [22, -38, 4, 2.0], [-8, -52, 5, 2.6]] as const) {
      for (let i = 0; i < n; i++) {
        const b = new Mesh(makeBlockGeometry(2.2, 0.14), farMat)
        b.position.set(x + (i % 2) * 1.2, 1.1 + i * 2.2, z)
        b.scale.setScalar(s / 2)
        this.group.add(b)
      }
    }
    const haze = makeHazeCard(0xe6e6f8, 190, 52, 0.55)
    haze.position.set(0, 11, -66)
    this.group.add(haze)
    const mist = makeMist(130, 0xffffff, 0.2)
    ;(this as any).mist = mist
    this.group.add(mist)
  }

  camera(l: number, out: CamPose): void {
    if (l < 0.78) {
      // crane orbit ascending while the tower assembles — settling frontal
      const u = l / 0.78
      const e = u * u * (3 - 2 * u)
      const ang = 1.9 - e * 1.15
      const r = 17.5 - 3.5 * e
      this.w(Math.sin(ang) * r, 3.4 + 5 * e, Math.cos(ang) * r, out.pos)
      this.w(0, 2.6 + 3 * e, 0, out.look)
      out.fov = 45
      out.roll = 0.014 * Math.sin(e * Math.PI)
    } else {
      // pull back and center — the compaction into the cube must be seen whole
      const u = (l - 0.78) / 0.22
      const e = u * u * (3 - 2 * u)
      this.w(Math.sin(0.75 - 0.15 * e) * 15, 8.4 - 2.2 * e, Math.cos(0.75 - 0.15 * e) * 15, out.pos)
      this.w(0, 5.2 - 0.6 * e, 0, out.look)
      out.fov = 45 + 2 * e
    }
  }

  update(dt: number, time: number, l: number): void {
    this.floor.uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time

    // assembly: staggered flights 0→0.72 · compaction into the cube 0.82→1
    const compact = smooth(0.82, 1.0, l)
    this.defs.forEach((d, i) => {
      const arrive = smooth(0.04 + i * 0.055, 0.2 + i * 0.055, l)
      const m = d.mesh!
      m.position.lerpVectors(d.from, d.tower, easeOut(arrive))
      if (compact > 0) m.position.lerp(d.cube, easeInOut(compact))
      // flight tumble settles as each block lands
      const spin = (1 - arrive) * 0.8
      m.rotation.set(
        Math.sin(i * 3 + time * 0.8) * spin,
        i + Math.cos(i * 2 + time * 0.6) * spin,
        Math.sin(i * 5) * spin,
      )
      m.rotation.y += (0 - (m.rotation.y % (Math.PI / 2))) * arrive // squares up
      // hover breath once landed
      if (arrive > 0.99 && compact < 0.01) m.position.y = d.tower.y + Math.sin(time * 1.1 + i) * 0.05

      if (d.chip) {
        const cm = d.chip.material as MeshBasicMaterial
        const on = arrive * (1 - compact)
        cm.opacity = on * (this.hovered === i ? 1 : 0.9)
        const px = m.position.x, pz = m.position.z
        const rr = Math.max(1, Math.hypot(px, pz))
        d.chip.position.set(
          px + (px / rr) * 2.8 + (Math.abs(px) < 0.2 ? 3.6 : 0),
          m.position.y + 1.15,
          pz + (pz / rr) * 2.8,
        )
        d.chip.quaternion.copy(this.engine.camera.quaternion)
        d.chip.scale.setScalar(this.hovered === i ? 1.15 : 1.05)
      }
    })

    // hover raycast on blocks → highlight its role chip
    this.ndc.set(state.pointer.x, state.pointer.y)
    this.ray.setFromCamera(this.ndc, this.engine.camera)
    const meshes = this.defs.map((d) => d.mesh!)
    const hits = this.ray.intersectObjects(meshes, false)
    this.hovered = hits.length ? meshes.indexOf(hits[0].object as Mesh) : -1

    for (const tl of ((this as any).typeLines ?? [])) tl.quaternion.copy(this.engine.camera.quaternion)
    for (const r of this.rings) r.rotation.z += dt * (r as any).userData.spin
    if (l > 0.985) this.engine.flash(0.3) // seal → cube
  }
}

const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)

export function addStructureBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'structure',
    range: [0.515, 0.585],
    style: { left: '6vw', bottom: '11vh', maxWidth: '430px' },
    html: `
      <div class="kicker">06 · ${STORY.structure.kicker}</div>
      <h2 class="m-only" style="font-size: clamp(28px, 3vw, 42px)">BUILT BLOCK BY BLOCK.<br><span class="g">BUILT FOR IMPACT.</span></h2>
      <p class="lead">${STORY.structure.lead}</p>
    `,
    parallax: 18,
  })
}
