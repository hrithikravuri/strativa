import {
  AdditiveBlending, CylinderGeometry, Group, Mesh, MeshBasicMaterial, Raycaster,
  TorusGeometry, Vector2,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { state } from '../core/Bus'
import { Protagonist } from '../actors/Protagonist'
import { buildChessCrowd, createPieceMesh, kingGeo, pawnGeo, queenGeo, bishopGeo, knightGeo, rookGeo, PiecePlacement, PieceKind } from '../actors/ChessSet'
import {
  gradientGlowMaterial, makeFloor, makeGradientText, makeHazeCard, makeMist,
  makeShadowCatcher, makeText, porcelain, C, FONT_MONO,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { KING } from '../data/content'

const PLACEMENTS: PiecePlacement[] = [
  { kind: 'rook', x: -9, z: -6, label: 'PLATFORM ARCHITECT' },
  { kind: 'knight', x: -5.5, z: 3, ry: 0.8, label: 'DEVOPS ENGINEER' },
  { kind: 'bishop', x: -10, z: 5.5, ry: -0.4, label: 'BUSINESS ANALYST' },
  { kind: 'pawn', x: -3, z: -8 },
  { kind: 'pawn', x: -12.5, z: 1 },
  { kind: 'queen', x: 7, z: -7, ry: 2.4, label: 'DELIVERY DIRECTOR' },
  { kind: 'knight', x: 10, z: 3, ry: -2.2, label: 'QA AUTOMATION LEAD' },
  { kind: 'pawn', x: 2, z: 12.5 },
  { kind: 'pawn', x: 12, z: -2 },
  { kind: 'rook', x: 14, z: 7, ry: 0.6, label: 'DATA ENGINEER' },
  { kind: 'bishop', x: 3.5, z: -12, ry: 1.2, label: 'FULL-STACK DEVELOPER' },
  { kind: 'pawn', x: -4, z: 13 },
]

/**
 * S5 · THE KING — "They Change the Game" (40–52%).
 * The candidate walks off the bridge onto the board, reaches the center
 * square, and — inside a quiet column of light — becomes the glowing king.
 * The camera pulls back to reveal the whole board. The board boots alive.
 */
export class KingStation extends Station {
  private floor!: ReturnType<typeof makeFloor>
  private protagonist!: Protagonist
  private king!: Mesh
  private pieces!: Group
  private column!: Mesh
  private hoverLabel: any
  private ray = new Raycaster()
  private ndc = new Vector2()
  private bootFired = false

  build(): void {
    // carbon board with LIFTED checker squares and seams. The circuit energy that boots
    // when the king lands is his own heat running out across the board — sodium, earned.
    this.floor = makeFloor(260, {
      grid: 0.6, cell: 4, checker: 0.9, circuit: 0.55, glow: C.sodium, base: C.carbon,
    })
    ;(this.floor as any).uniforms.uBoot.value = 0
    ;(this.floor as any).uniforms.uSquare.value.set(0, 0, 2.0, 0)
    this.group.add(this.floor)
    this.group.add(makeShadowCatcher(160, 0.15))

    this.pieces = buildChessCrowd(PLACEMENTS)
    this.pieces.children.forEach((p) => { p.castShadow = true })
    this.group.add(this.pieces)

    // colossal pieces on the horizon
    const farMat = porcelain({ color: C.smoke, roughness: 0.6 })
    const farPieces: Array<{ kind: PieceKind, x: number, z: number, s: number }> = [
      { kind: 'queen', x: -56, z: -48, s: 5.5 },
      { kind: 'rook', x: 58, z: -56, s: 7 },
      { kind: 'knight', x: 20, z: -78, s: 9 }
    ]
    for (const g of farPieces) {
      const fp = createPieceMesh(g.kind, farMat)
      fp.position.set(g.x, 0, g.z)
      fp.scale.setScalar(g.s)
      fp.rotation.y = g.x * 0.05
      this.group.add(fp)
    }

    // ring decals scattered across the board — banked heat, far from the king and far
    // dimmer than him. Ember is sodium's falloff, not a second hue.
    const ringDefs: Array<[number, number, number]> = [
      [34, 18, 0.42], [-42, 28, 0.3], [12, -44, 0.36], [-22, -32, 0.26],
    ]
    for (const [x, z, op] of ringDefs) {
      const halo = new Mesh(new TorusGeometry(1.35, 0.07, 10, 48), new MeshBasicMaterial({
        color: C.ember, transparent: true, opacity: op, blending: AdditiveBlending, fog: false, toneMapped: false,
      } as any))
      halo.rotation.x = Math.PI / 2
      halo.position.set(x, 0.06, z)
      this.group.add(halo)
    }

    const horizon = makeHazeCard(C.slate, 200, 60, 0.248)
    horizon.position.set(0, 12, -80)
    this.group.add(horizon)
    const mist = makeMist(130, C.slate, 0.2)
    ;(this as any).mist = mist
    this.group.add(mist)

    // the candidate arrives from the bridge (−x)…
    this.protagonist = new Protagonist(1.5)
    this.protagonist.mesh.castShadow = true
    this.protagonist.group.rotation.y = Math.PI / 2
    this.group.add(this.protagonist.group)

    // …and becomes the king
    // the king IS the light of this chapter: banked ember at the base running up to sodium
    const kmat = gradientGlowMaterial(C.ember, C.sodium, 1.35)
    this.king = createPieceMesh('king', kmat)
    this.king.castShadow = true
    this.king.scale.setScalar(0.001)
    ;(kmat.uniforms.uMinY as any).value = 0
    ;(kmat.uniforms.uMaxY as any).value = 5.2
    this.group.add(this.king)

    // the quiet column of light where the transformation happens
    this.column = new Mesh(
      new CylinderGeometry(1.35, 1.75, 9, 40, 1, true),
      new MeshBasicMaterial({
        color: C.bone, transparent: true, opacity: 0, blending: AdditiveBlending,
        side: 2, depthWrite: false, fog: false,
      } as any),
    )
    this.column.position.y = 4.5
    this.column.visible = false
    this.group.add(this.column)

    // the podium is stone, not light: smoke, lit by the king standing on it. The ring around
    // it is ember — the king's own falloff spilling onto his plinth, not a second source.
    const podium = new Mesh(new CylinderGeometry(1.7, 1.85, 0.22, 48), porcelain({ color: C.smoke, roughness: 0.4 }))
    podium.position.y = 0.11
    const podiumRing = new Mesh(new TorusGeometry(1.8, 0.06, 10, 56), new MeshBasicMaterial({
      color: C.ember, transparent: true, opacity: 0.9, fog: false, toneMapped: false,
      blending: AdditiveBlending,
    } as any))
    podiumRing.rotation.x = Math.PI / 2
    podiumRing.position.y = 0.2
    ;(this as any).podium = podium
    ;(this as any).podiumRing = podiumRing
    this.group.add(podium, podiumRing)

    // hover label (one shared)
    this.hoverLabel = makeText('', { size: 0.42, font: FONT_MONO, color: C.bone, letterSpacing: 0.2 })
    this.hoverLabel.visible = false
    this.group.add(this.hoverLabel)

    // 3D backdrop type — the brief's line, in the set
    const t1 = makeText("THE RIGHT PERSON DOESN'T FILL A POSITION.", { size: 1.05, color: C.bone })
    t1.position.set(3.5, 8.6, -22)
    const t2 = makeGradientText('THEY CHANGE THE GAME.', { size: 2.0 })
    t2.position.set(3.5, 6.2, -23)
    ;(this as any).typeNodes = [t1, t2]
    this.group.add(t1, t2)
  }

  camera(l: number, out: CamPose): void {
    if (l < 0.32) {
      // board-level dolly beside the arriving candidate — pieces tower
      const u = l / 0.32
      const e = u * u * (3 - 2 * u)
      this.w(-12 + 7 * e, 1.35 + 0.85 * e, 11.5 - 4.5 * e, out.pos)
      this.w(-4 + 4 * e, 1.7 + 0.4 * e, 0, out.look)
      out.fov = 45
      out.roll = 0.018 * (1 - e)
    } else if (l < 0.62) {
      // the transformation — slow push toward the column of light
      const u = (l - 0.32) / 0.30
      const e = u * u * (3 - 2 * u)
      this.w(-5 + 8 * e, 2.2 + 1.6 * e, 7 + 0.5 * e, out.pos)
      this.w(0, 2.1 + 0.7 * e, 0, out.look)
      out.fov = 45
    } else {
      // the reveal — pull back and up until the whole board reads
      const u = (l - 0.62) / 0.38
      const e = u * u * (3 - 2 * u)
      this.w(3 - 7 * e, 3.8 + 7.7 * e, 7.5 + 13.5 * e, out.pos)
      this.w(0, 3.0 - 0.5 * e, 0, out.look)
      out.fov = 45 + 4 * e
      out.roll = -0.01 * e
    }
  }

  update(dt: number, time: number, l: number): void {
    const fu = (this.floor as any).uniforms
    fu.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time

    const wide = innerWidth / innerHeight > 0.9
    for (const t of (this as any).typeNodes) t.visible = wide

    // arrival walk from the bridge (−x), then the morph
    const arrive = clamp(l / 0.30)
    const isWalking = arrive > 0.02 && arrive < 0.98
    const morph = clamp((l - 0.36) / 0.22)
    const px = -8 * (1 - easeOut(arrive))
    this.protagonist.group.position.set(px, 0, 0)
    this.protagonist.group.scale.setScalar(Math.max(0.001, 1 - morph))
    this.protagonist.group.visible = morph < 1
    this.protagonist.setIntensity(1.0 + morph * 0.8)
    this.protagonist.walk(isWalking, isWalking ? (px + 8) * 0.5 : time)
    this.protagonist.syncGradient()

    // the column of light breathes in, peaks mid-morph, releases
    ;(this.column.material as MeshBasicMaterial).opacity = Math.sin(Math.PI * clamp((l - 0.30) / 0.34)) * 0.30
    this.column.rotation.y = time * 0.4

    const ks = 1.45 * easeOut(morph)
    this.king.scale.setScalar(Math.max(0.001, ks))
    this.king.position.y = 0.22 * morph + Math.sin(time * 0.9) * 0.05 * morph
    ;((this as any).podium as Mesh).scale.setScalar(Math.max(0.001, easeOut(morph)))
    ;((this as any).podiumRing as Mesh).scale.setScalar(Math.max(0.001, easeOut(morph)))
    ;(((this as any).podiumRing as Mesh).material as MeshBasicMaterial).opacity = morph * (0.75 + Math.sin(time * 2.2) * 0.15)

    // board boots when the king lands
    if (morph > 0.9) {
      if (!this.bootFired) { this.bootFired = true; this.engine.flash(0.22) }
      fu.uBoot.value = Math.min(1, fu.uBoot.value + dt * 0.55)
      fu.uSquare.value.w = Math.min(1.1, fu.uSquare.value.w + dt * 1.4)
    } else if (l < 0.25) {
      this.bootFired = false
      fu.uBoot.value = 0
      fu.uSquare.value.w = 0
    }

    // nearby pieces turn toward the new king
    this.pieces.children.forEach((p, i) => {
      const m = p as Mesh
      const target = morph > 0.5 ? Math.atan2(-m.position.x, -m.position.z) : (PLACEMENTS[i].ry ?? 0)
      m.rotation.y += (target - m.rotation.y) * Math.min(1, dt * 1.2)
    })

    // hover labels — the supporting cast are placements too
    this.ndc.set(state.pointer.x, state.pointer.y)
    this.ray.setFromCamera(this.ndc, this.engine.camera)
    const hits = this.ray.intersectObjects(this.pieces.children, false)
    const hit = hits[0]?.object as Mesh | undefined
    const label = hit && (hit as any).userData.label
    if (label) {
      this.hoverLabel.text = label
      this.hoverLabel.visible = true
      this.hoverLabel.position.set(hit!.position.x, 5.2, hit!.position.z)
      this.hoverLabel.quaternion.copy(this.engine.camera.quaternion)
      this.hoverLabel.sync()
    } else {
      this.hoverLabel.visible = false
    }
  }
}

const clamp = (x: number) => Math.min(1, Math.max(0, x))
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)

export function addKingBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'king',
    range: [0.408, 0.478],
    style: { left: '6vw', bottom: '12vh', maxWidth: '460px' },
    html: `
      <div class="kicker">${KING.kicker}</div>
      <h2 class="m-only" style="font-size: clamp(24px, 6.4vw, 38px)">${KING.h[0]}<br>${KING.h[1]}<br><span class="g">${KING.h[2]}</span></h2>
      <p class="lead">${KING.lead}</p>
    `,
    parallax: 18,
  })
}
