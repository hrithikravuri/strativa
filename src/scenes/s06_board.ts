import {
  AdditiveBlending, CylinderGeometry, Group, Mesh, MeshBasicMaterial, Raycaster,
  TorusGeometry, Vector2,
} from 'three'
import { pawnGeo } from '../actors/ChessSet'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { state } from '../core/Bus'
import { Protagonist } from '../actors/Protagonist'
import { buildChessCrowd, kingGeo, PiecePlacement } from '../actors/ChessSet'
import {
  gradientGlowMaterial, makeFloor, makeGradientText, makeHazeCard, makeMist,
  makeShadowCatcher, makeText, porcelain, C, FONT_MONO,
} from '../materials/Palette'
import { kingGeo as kingGeoAlias } from '../actors/ChessSet'
import { Blocks } from '../ui/Blocks'
import { BOARD } from '../data/content'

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
 * S6 · THE BOARD — "Strategy Makes the Move" (50–60%).
 * The elevated one steps out, becomes the gradient king; the board boots up.
 */
export class BoardStation extends Station {
  private floor!: ReturnType<typeof makeFloor>
  private protagonist!: Protagonist
  private king!: Mesh
  private pieces!: Group
  private hoverLabel: any
  private ray = new Raycaster()
  private ndc = new Vector2()
  private bootFired = false

  build(): void {
    this.floor = makeFloor(260, {
      grid: 0.6, cell: 4, checker: 0.9, circuit: 0.55, glow: C.indigo, base: 0xf5f6fb,
    })
    ;(this.floor as any).uniforms.uBoot.value = 0
    ;(this.floor as any).uniforms.uSquare.value.set(0, 0, 2.0, 0)
    this.group.add(this.floor)

    // V2 — real soft shadows across the board
    this.group.add(makeShadowCatcher(160, 0.15))

    this.pieces = buildChessCrowd(PLACEMENTS)
    this.pieces.children.forEach((p) => { p.castShadow = true })
    this.group.add(this.pieces)

    // V2 — colossal pieces on the horizon (clear of the backdrop type sight-lines)
    const farMat = porcelain({ color: 0xe9ebf5, roughness: 0.5 })
    const farDefs: Array<[any, number, number, number]> = [
      [kingGeoAlias(), -56, -48, 5.5],
      [kingGeoAlias(), 58, -56, 7],
      [kingGeoAlias(), 20, -78, 9],
    ]
    for (const [geo, x, z, s] of farDefs) {
      const fp = new Mesh(geo, farMat)
      fp.position.set(x, 0, z)
      fp.scale.setScalar(s)
      fp.rotation.y = x * 0.05
      this.group.add(fp)
    }

    // V2 — extreme-foreground framing pawn (right side — never crosses the type sight-line)
    const fgPawn = new Mesh(pawnGeo(), porcelain({ color: 0xf0f1f8, roughness: 0.55 }))
    fgPawn.position.set(14, 0, 17)
    fgPawn.scale.setScalar(2.9)
    fgPawn.rotation.y = -0.6
    this.group.add(fgPawn)

    // V2 — earned-color teases: emissive halo rings under three supporting pieces
    const ringDefs: Array<[number, number, number]> = [
      [-5.5, 3, 0x3b82f6],   // knight — blue
      [7, -7, 0xec4899],     // queen — pink
      [14, 7, 0xf97316],     // rook — orange
    ]
    for (const [x, z, col] of ringDefs) {
      const halo = new Mesh(new TorusGeometry(1.35, 0.07, 10, 48), new MeshBasicMaterial({
        color: col, transparent: true, opacity: 0.55, blending: AdditiveBlending, fog: false, toneMapped: false,
      } as any))
      halo.rotation.x = Math.PI / 2
      halo.position.set(x, 0.06, z)
      this.group.add(halo)
    }

    const horizon = makeHazeCard(0xe8e6f6, 200, 60, 0.6)
    horizon.position.set(0, 12, -80)
    this.group.add(horizon)
    const mist = makeMist(130, 0xffffff, 0.2)
    ;(this as any).mist = mist
    this.group.add(mist)

    // the protagonist arrives…
    this.protagonist = new Protagonist(1.5)
    this.protagonist.mesh.castShadow = true
    this.group.add(this.protagonist.group)

    // …and becomes the king (V2: warmer crown — the spectrum stirring before S7)
    const kmat = gradientGlowMaterial(0x4338ca, 0xc084fc, 1.35)
    this.king = new Mesh(kingGeo(), kmat)
    this.king.castShadow = true
    this.king.scale.setScalar(0.001)
    ;(kmat.uniforms.uMinY as any).value = 0
    ;(kmat.uniforms.uMaxY as any).value = 5.6
    this.group.add(this.king)

    // glowing podium under the king — color spills onto the board
    const podium = new Mesh(new CylinderGeometry(1.7, 1.85, 0.22, 48), porcelain({ color: 0xffffff, roughness: 0.2 }))
    podium.position.y = 0.11
    const podiumRing = new Mesh(new TorusGeometry(1.8, 0.06, 10, 56), new MeshBasicMaterial({
      color: 0x8b5cf6, transparent: true, opacity: 0.9, fog: false, toneMapped: false,
    } as any))
    podiumRing.rotation.x = Math.PI / 2
    podiumRing.position.y = 0.2
    ;(this as any).podium = podium
    ;(this as any).podiumRing = podiumRing
    this.group.add(podium, podiumRing)

    // hover label (one shared)
    this.hoverLabel = makeText('', { size: 0.42, font: FONT_MONO, color: C.ink, letterSpacing: 0.2 })
    this.hoverLabel.visible = false
    this.group.add(this.hoverLabel)

    // 3D backdrop type
    const t1 = makeText("WE DON'T FILL POSITIONS.", { size: 1.5, color: C.ink })
    t1.position.set(0, 8.4, -22)
    const t2 = makeGradientText('WE MAKE MOVES.', { size: 2.4 })
    t2.position.set(0, 5.7, -23)
    this.group.add(t1, t2)
  }

  camera(l: number, out: CamPose): void {
    // board-level dolly → hero 3/4 on the king
    const e = l * l * (3 - 2 * l)
    if (l < 0.5) {
      const u = l / 0.5
      this.w(-13 + 8 * u, 1.35 + 0.75 * u, 13 - 5.5 * u, out.pos) // lower = pieces tower more
      this.w(0, 1.7 + u, 0, out.look)
      out.roll = 0.018 * (1 - u)
    } else {
      const u = (l - 0.5) / 0.5
      this.w(-5 + 11 * u, 2.1 + 1.9 * u, 7.5 + 1.5 * u, out.pos)
      this.w(0, 2.6 - 0.2 * u, 0, out.look)
      out.roll = 0
    }
    out.fov = 45
  }

  update(dt: number, time: number, l: number): void {
    const fu = (this.floor as any).uniforms
    fu.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time

    // arrival & morph: protagonist walks in 0–0.25, morph 0.25–0.45
    const arrive = clamp(l / 0.25)
    const morph = clamp((l - 0.25) / 0.2)
    this.protagonist.group.position.set(0, 0, (1 - arrive) * 6)
    this.protagonist.group.scale.setScalar(Math.max(0.001, 1 - morph))
    this.protagonist.group.visible = morph < 1
    this.protagonist.setIntensity(1.0)
    this.protagonist.update(time)
    this.protagonist.syncGradient()

    const ks = 0.6 * easeOut(morph)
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
    } else if (l < 0.2) {
      this.bootFired = false
      fu.uBoot.value = 0
      fu.uSquare.value.w = 0
    }

    // nearby pieces turn toward the king after landing
    this.pieces.children.forEach((p, i) => {
      const m = p as Mesh
      const target = morph > 0.5 ? Math.atan2(-m.position.x, -m.position.z) : (PLACEMENTS[i].ry ?? 0)
      m.rotation.y += (target - m.rotation.y) * Math.min(1, dt * 1.2)
    })

    // hover labels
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

export function addBoardBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'board',
    range: [0.51, 0.585],
    style: { left: '6vw', bottom: '12vh', maxWidth: '440px' },
    html: `
      <div class="kicker">06 · STRATEGY</div>
      <h2 style="font-size: clamp(28px, 3vw, 42px)">${BOARD.h[0]}<br>${BOARD.h[1]}<br><span class="g">${BOARD.h[2]}</span></h2>
      <p class="lead">${BOARD.lead}</p>
    `,
    parallax: 18,
  })
}
