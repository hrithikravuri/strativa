import {
  AdditiveBlending, BoxGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry,
  Quaternion, Vector3,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus, state } from '../core/Bus'
import { makeBlockGeometry } from '../actors/Props'
import {
  makeFloor, makeGlowSprite, makeGradientText, makeHazeCard, makeMist, makeOrbitRing,
  makeShadowCatcher, makeText, porcelain, C, FONT_MONO,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { STORY } from '../data/content'

const CELL = 2.25
const CUBE_Y = 5.2

interface Move { axis: 'x' | 'y' | 'z'; layer: -1 | 0 | 1; dir: 1 | -1 }
/** the solve — five decisive turns, scrubbed by scroll */
const MOVES: Move[] = [
  { axis: 'y', layer: 1, dir: 1 },
  { axis: 'x', layer: -1, dir: -1 },
  { axis: 'z', layer: 1, dir: 1 },
  { axis: 'y', layer: -1, dir: -1 },
  { axis: 'x', layer: 1, dir: 1 },
]

interface Cubelet {
  root: Group
  /** scrambled base state (precomputed) */
  basePos: Vector3
  baseQuat: Quaternion
}

/**
 * CH 7 · TRANSFORMATION — the cube (60–70%).
 * The team-structure has become one object with a scrambled face. Five turns,
 * driven by the visitor's own scroll, bring every violet cell to one face:
 * COMPLEXITY → ORGANIZED → SIMPLE. The solved face fires the beam to chapter 8.
 */
export class TransformationStation extends Station {
  private cubelets: Cubelet[] = []
  private cubeGroup = new Group()
  private words: any[] = []
  private beam!: Mesh
  private faceGlow!: Mesh
  private floor!: any
  private rings: Group[] = []
  private solved = false

  build(): void {
    this.floor = makeFloor(260, { grid: 0.22, cell: 2.0, glow: C.indigo }) as any
    this.group.add(this.floor)
    this.group.add(makeShadowCatcher(160, 0.14))

    // ——— build solved cubelets, then derive the scrambled base ———
    const bodyGeo = makeBlockGeometry(CELL, 0.16)
    const bodyMat = porcelain({ color: 0xfbfcff, roughness: 0.28 })
    const stickerGeo = new PlaneGeometry(CELL * 0.78, CELL * 0.78)
    const violetSticker = () => new Mesh(stickerGeo, new MeshBasicMaterial({
      color: C.violet, fog: false, toneMapped: false,
    } as any))
    const indigoSticker = () => new Mesh(stickerGeo, new MeshBasicMaterial({
      color: C.indigo, fog: false, toneMapped: false,
    } as any))

    const solved: Array<{ pos: Vector3; root: Group }> = []
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      const root = new Group()
      const body = new Mesh(bodyGeo, bodyMat)
      body.castShadow = true
      root.add(body)
      // stickers: the +X face (toward chapter 8) is violet when solved;
      // the +Y top carries a quieter indigo accent
      if (x === 1) {
        const s = violetSticker()
        s.position.x = CELL / 2 - 0.02
        s.rotation.y = Math.PI / 2
        root.add(s)
      }
      if (y === 1) {
        const s = indigoSticker()
        s.position.y = CELL / 2 - 0.02
        s.rotation.x = -Math.PI / 2
        root.add(s)
      }
      solved.push({ pos: new Vector3(x, y, z), root })
      this.cubeGroup.add(root)
    }

    // scrambled base = apply inverse moves in reverse order to the solved grid
    const states = solved.map((s) => ({ pos: s.pos.clone(), quat: new Quaternion() }))
    for (let m = MOVES.length - 1; m >= 0; m--) {
      const mv = MOVES[m]
      const axis = AXIS[mv.axis]
      const q = new Quaternion().setFromAxisAngle(axis, -mv.dir * Math.PI / 2)
      states.forEach((st) => {
        if (Math.round(st.pos[mv.axis]) === mv.layer) {
          st.pos.applyQuaternion(q)
          st.pos.set(Math.round(st.pos.x), Math.round(st.pos.y), Math.round(st.pos.z))
          st.quat.premultiply(q)
        }
      })
    }
    solved.forEach((s, i) => {
      this.cubelets.push({ root: s.root, basePos: states[i].pos.clone(), baseQuat: states[i].quat.clone() })
    })
    this.cubeGroup.position.y = CUBE_Y
    this.group.add(this.cubeGroup)

    // ——— the words — one per act of the solve, billboarded so the orbiting
    // camera can always read them ———
    const anchors: Array<[number, number, number]> = [[-10.5, 9.8, 2], [0.5, 12.8, -2], [10.5, 9.8, 2]]
    STORY.transformation.lines.forEach((w, i) => {
      const t = i === 2
        ? makeGradientText(w, { size: 2.2 })
        : makeText(w, { size: 1.55, color: C.ink, opacity: 0.9 })
      t.position.set(...anchors[i])
      ;(t as any).fillOpacity = 0
      this.words.push(t)
      this.group.add(t)
    })

    // ——— the payoff: face glow + beam toward chapter 8 (+X) ———
    this.faceGlow = makeGlowSprite(9, 'rgba(233,222,255,0.95)', 'rgba(139,92,246,0.5)', 'rgba(139,92,246,0)')
    this.faceGlow.position.set(CELL * 1.6, CUBE_Y, 0)
    this.group.add(this.faceGlow)
    this.beam = new Mesh(
      new BoxGeometry(60, 0.18, 0.18),
      new MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0, blending: AdditiveBlending,
        fog: false, toneMapped: false, depthWrite: false,
      } as any),
    )
    this.beam.position.set(30 + CELL * 1.5, CUBE_Y, 0)
    this.group.add(this.beam)

    // depth dressing
    for (const r of [7.5, 9.6]) {
      const ring = makeOrbitRing(r, 5, 0.5, 0.1)
      ring.position.set(0, CUBE_Y, 0)
      this.rings.push(ring)
      this.group.add(ring)
    }
    const label = makeText('FIVE MOVES · ONE ANSWER', {
      size: 0.4, color: C.ink, font: FONT_MONO, letterSpacing: 0.32, opacity: 0.5,
    })
    label.position.set(0, 1.2, 8.5)
    ;(this as any).floorLabel = label
    this.group.add(label)
    const haze = makeHazeCard(0xe8e6f8, 190, 52, 0.5)
    haze.position.set(0, 10, -60)
    this.group.add(haze)
    const mist = makeMist(130, 0xffffff, 0.2)
    ;(this as any).mist = mist
    this.group.add(mist)
  }

  camera(l: number, out: CamPose): void {
    // one continuous orbit — finishing ON the violet (+X) face, where the beam fires
    const e = l * l * (3 - 2 * l)
    const ang = Math.PI * 1.15 - e * Math.PI * 0.8
    const r = 15.5 - 3.5 * e
    this.w(Math.sin(ang) * r, 4 + 3.4 * e, Math.cos(ang) * r, out.pos)
    this.w(0, CUBE_Y - 0.4 + 0.4 * e, 0, out.look)
    out.fov = 45
    out.roll = 0.014 * Math.sin(e * Math.PI * 2) * (1 - e)
  }

  update(dt: number, time: number, l: number): void {
    this.floor.uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time

    // ——— scrub the solve: moves span l 0.06 → 0.76 ———
    const p = Math.min(1, Math.max(0, (l - 0.06) / 0.7)) * MOVES.length
    const k = Math.min(MOVES.length - 1, Math.floor(p))
    const frac = Math.min(1, p - k)

    this.cubelets.forEach((c) => {
      const pos = c.basePos.clone()
      const quat = c.baseQuat.clone()
      for (let m = 0; m < MOVES.length; m++) {
        const done = m < k ? 1 : m === k ? easeInOut(frac) : 0
        if (done === 0) break
        const mv = MOVES[m]
        if (Math.round(pos[mv.axis]) !== mv.layer) continue
        const axis = AXIS[mv.axis]
        const q = TMP_Q.setFromAxisAngle(axis, mv.dir * Math.PI / 2 * done)
        pos.applyQuaternion(q)
        quat.premultiply(q)
        if (done === 1) pos.set(Math.round(pos.x), Math.round(pos.y), Math.round(pos.z))
      }
      c.root.position.copy(pos).multiplyScalar(CELL * 1.02)
      c.root.quaternion.copy(quat)
    })

    // idle float + slow whole-cube presentation spin (fades as it solves)
    this.cubeGroup.position.y = CUBE_Y + Math.sin(time * 0.7) * 0.12
    this.cubeGroup.rotation.y = state.pointer.x * 0.1 * (1 - l) + Math.sin(time * 0.2) * 0.05 * (1 - l)

    // words step in as their act completes; always facing the orbiting camera
    this.words.forEach((w, i) => {
      const on = smooth(0.1 + i * 0.24, 0.2 + i * 0.24, l)
      w.fillOpacity = on * (i === 2 ? 1 : 0.9)
      w.quaternion.copy(this.engine.camera.quaternion)
      w.position.y += Math.sin(time * 0.5 + i) * 0.002
    })

    // solve payoff — flash, glow, beam
    const solvedU = smooth(0.78, 0.86, l)
    if (solvedU > 0.5 && !this.solved) {
      this.solved = true
      this.engine.flash(0.5)
      this.engine.aberrate(0.6)
      bus.emit('sfx', 'solve')
    }
    if (solvedU < 0.2) this.solved = false
    const gm = this.faceGlow.material as MeshBasicMaterial
    gm.opacity = solvedU * (0.75 + Math.sin(time * 2.6) * 0.12)
    this.faceGlow.quaternion.copy(this.engine.camera.quaternion)
    const bm = this.beam.material as MeshBasicMaterial
    bm.opacity = smooth(0.84, 0.95, l) * (0.75 + Math.sin(time * 5) * 0.2)

    ;((this as any).floorLabel as any).quaternion.copy(this.engine.camera.quaternion)
    for (const r of this.rings) r.rotation.z += dt * (r as any).userData.spin
  }
}

const AXIS = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) }
const TMP_Q = new Quaternion()

const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)

export function addTransformationBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'transformation',
    range: [0.608, 0.682],
    style: { left: '6vw', bottom: '11vh', maxWidth: '430px' },
    html: `
      <div class="kicker">07 · ${STORY.transformation.kicker}</div>
      <h2 class="m-only" style="font-size: clamp(28px, 3vw, 42px)">COMPLEXITY.<br>ORGANIZED. <span class="g">SIMPLE.</span></h2>
      <p class="lead">${STORY.transformation.lead}</p>
    `,
    parallax: 18,
  })
}
