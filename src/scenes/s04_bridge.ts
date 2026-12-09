import {
  AdditiveBlending, BoxGeometry, CanvasTexture, Color, InstancedMesh, Mesh, MeshBasicMaterial,
  Object3D, PlaneGeometry, SRGBColorSpace, TorusGeometry,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { Claw } from '../actors/Claw'
import { Protagonist } from '../actors/Protagonist'
import { kingGeo, knightGeo, queenGeo, rookGeo, bishopGeo, createPieceMesh, PieceKind } from '../actors/ChessSet'
import {
  getFigurineGeometry, makeFloor, makeGradientText, makeHazeCard, makeMist, makeText,
  porcelain, C, FONT_MONO,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { BRIDGE } from '../data/content'

const GAP_L = -16 // talent platform edge
const GAP_R = 16  // board platform edge
const PLACE_X = GAP_L - 5 // where the claw sets the candidate down

/**
 * S4 · THE BRIDGE — "The Right Direction" (28.5–40%).
 * The claw lowers the candidate onto the talent shore. Alone, they walk the
 * long glass ribbon toward the far plateau — where a chessboard waits. With
 * every step the deck lights run further up the ember→sodium ramp: the walk is
 * measured in heat, not in hue.
 */
export class BridgeStation extends Station {
  private claw!: Claw
  private protagonist!: Protagonist
  private strips: MeshBasicMaterial[] = []
  private arcs: MeshBasicMaterial[] = []
  private dummy = new Object3D()

  build(): void {
    // abyss floor far below — carbon with the faintest lifted seams, so the void reads as void
    const deep = makeFloor(400, { base: C.carbon, grid: 0.08, cell: 6 })
    deep.position.y = -14
    this.group.add(deep)

    // ——— platforms ———
    // the shores are the largest surfaces in frame: ash, so the world stays carbon and the
    // one walking figure is the only thing that is lit
    const platMat = porcelain({ color: C.ash, roughness: 0.6 })
    const left = new Mesh(new BoxGeometry(26, 3, 34), platMat)
    left.position.set(GAP_L - 13, -1.5, 0)
    const right = new Mesh(new BoxGeometry(34, 3, 42), platMat)
    right.position.set(GAP_R + 17, -1.5, 0)
    this.group.add(left, right)

    // ——— the far shore IS the board: checker plateau + colossal pieces ———
    const cc = document.createElement('canvas')
    cc.width = cc.height = 512
    const cx = cc.getContext('2d')!
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        // the board is carbon with LIFTED squares — same inversion the floor shader uses,
        // matched to its checker value so S4's plateau and S5's board read as one board
        cx.fillStyle = (i + j) % 2 ? '#2b2a28' : '#0d0d0e'
        cx.fillRect(i * 64, j * 64, 64, 64)
      }
    }
    const checkTex = new CanvasTexture(cc)
    checkTex.colorSpace = SRGBColorSpace
    const boardTop = new Mesh(new PlaneGeometry(30, 38), new MeshBasicMaterial({ map: checkTex } as any))
    boardTop.rotation.x = -Math.PI / 2
    boardTop.position.set(GAP_R + 17, 0.02, 0)
    this.group.add(boardTop)

    // the plateau pieces are close enough to be lit sculpture — bone albedo, so the key
    // light and the bone rim carve them out of the black
    const farMat = porcelain({ roughness: 0.45 })
    // scaled to match the board the candidate is about to stand on (S5)
    const pieces: Array<[PieceKind, number, number, number, number]> = [
      ['king', GAP_R + 22, -8, 1.7, 0.3],
      ['queen', GAP_R + 27, 4, 1.55, -0.4],
      ['rook', GAP_R + 18, 10, 1.45, 0.8],
      ['knight', GAP_R + 14, -13, 1.35, -2.1],
    ]
    for (const [kind, x, z, s, ry] of pieces) {
      const p = createPieceMesh(kind, farMat)
      p.position.set(x, 0, z)
      p.scale.setScalar(s)
      p.rotation.y = ry
      p.castShadow = true
      this.group.add(p)
    }
    // horizon giants beyond the plateau
    const giants: Array<{ kind: PieceKind, x: number, z: number, s: number }> = [
      { kind: 'queen', x: GAP_R + 52, z: -34, s: 6.5 },
      { kind: 'bishop', x: GAP_R + 66, z: -10, s: 8.5 }
    ]
    for (const g of giants) {
      // horizon giants sit a stop down at smoke — aerial perspective by value, not by hue
      const p = createPieceMesh(g.kind, porcelain({ color: C.smoke, roughness: 0.6 }))
      p.position.set(g.x, 0, g.z)
      p.scale.setScalar(g.s)
      this.group.add(p)
    }

    // aerial-perspective haze + void haze + mist
    // the far shore is warm (ember — inactive heat, not a second hue), the void behind is not:
    // that difference is what makes the walk feel like walking toward something
    const boardHaze = makeHazeCard(C.slate, 140, 46, 0.26)
    boardHaze.position.set(GAP_R + 22, 9, -30)
    boardHaze.rotation.y = -0.5
    this.group.add(boardHaze)
    const voidHaze = makeHazeCard(C.slate, 120, 40, 0.186)
    voidHaze.position.set(0, -9, -34)
    this.group.add(voidHaze)
    const mist = makeMist(150, C.slate, 0.16)
    mist.position.y = -6
    ;(this as any).mist = mist
    this.group.add(mist)

    // ——— talent crowd on the near shore, watching the chosen one go ———
    const crowdGeo = getFigurineGeometry()
    // the ones left behind. Bone at the same tuning as the Crowd actor in S2/S3 — this is
    // the same cast, and they must not change value between chapters. What separates the one
    // who walks is not that they are brighter: it is that they are the only thing that BURNS.
    const crowd = new InstancedMesh(crowdGeo, porcelain({ roughness: 0.52 }), 140)
    for (let i = 0; i < 140; i++) {
      this.dummy.position.set(GAP_L - 6 - Math.random() * 19, 0, (Math.random() - 0.5) * 30)
      this.dummy.rotation.set(0, Math.PI / 2 + (Math.random() - 0.5) * 0.5, 0) // facing the bridge
      this.dummy.scale.setScalar(0.9 + Math.random() * 0.2)
      this.dummy.updateMatrix()
      crowd.setMatrixAt(i, this.dummy.matrix)
    }
    this.group.add(crowd)

    // ——— the bridge deck: translucent glass ribbon ———
    // dark glass: the deck is structure, the edge lights are what the eye follows
    const deckMat = porcelain({ color: C.slate, roughness: 0.12 })
    deckMat.transparent = true
    deckMat.opacity = 0.86
    deckMat.clearcoat = 1
    const N = 15
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1)
      const x = GAP_L + u * (GAP_R - GAP_L)
      const y = deckY(u)
      const plate = new Mesh(new BoxGeometry(2.35, 0.5, 6), deckMat)
      plate.position.set(x, y, 0)
      plate.rotation.z = -Math.cos(u * Math.PI) * 0.12
      this.group.add(plate)

      // gradient edge lights — these BURN brighter as the walk progresses. The ramp runs
      // ember → sodium along the span: heat, not hue. (The spectrum is not earned until S9.)
      const col = new Color(C.ember).lerp(new Color(C.sodium), u)
      const stripMat = new MeshBasicMaterial({
        color: col, fog: false, transparent: true, opacity: 0.4, toneMapped: false,
        blending: AdditiveBlending,
      } as any)
      const strip = new Mesh(new PlaneGeometry(2.35, 0.12), stripMat)
      strip.position.set(x, y + 0.28, 3.01)
      const strip2 = strip.clone()
      strip2.position.z = -3.01
      this.strips.push(stripMat)
      this.group.add(strip, strip2)
    }
    // support arcs
    for (const sx of [-8, 0, 8]) {
      // the arcs hold the span up — structure, so they stay smoke
      const arcMat = new MeshBasicMaterial({
        color: C.smoke, transparent: true, opacity: 0.35, blending: AdditiveBlending, fog: false,
      } as any)
      const arc = new Mesh(new TorusGeometry(6.5, 0.22, 10, 40, Math.PI), arcMat)
      arc.position.set(sx, 0.4, 0)
      arc.rotation.z = Math.PI
      this.arcs.push(arcMat)
      this.group.add(arc)
    }

    // ——— the travelers ———
    this.claw = new Claw()
    this.claw.group.position.set(PLACE_X, 20, 0)
    this.claw.group.scale.setScalar(0.5) // Make the claw fit the protagonist properly
    this.group.add(this.claw.group)

    this.protagonist = new Protagonist(1.04)
    this.protagonist.group.position.set(PLACE_X, 16, 0)
    this.protagonist.group.rotation.y = Math.PI / 2 // facing +x, toward opportunity
    this.group.add(this.protagonist.group)

    // ——— 3D type arched over the span (bows out near the far shore) ———
    const t1 = makeText('EVERY GREAT CAREER BEGINS', { size: 1.35, color: C.bone })
    t1.position.set(2, 9.2, -14)
    t1.curveRadius = 22
    const t2 = makeGradientText('WITH THE RIGHT DIRECTION.', { size: 1.6 })
    t2.position.set(2, 7.2, -14)
    t2.curveRadius = 22
    ;(this as any).spanType = [t1, t2]
    // shore labels: the one behind is dim, the one ahead is bright. Emphasis by value.
    const shoreA = makeText(BRIDGE.shoreA, { size: 0.8, font: FONT_MONO, color: C.smoke, letterSpacing: 0.4 })
    shoreA.position.set(GAP_L - 8, 0.4, 12)
    shoreA.rotation.x = -Math.PI / 2
    const shoreB = makeText(BRIDGE.shoreB, { size: 0.8, font: FONT_MONO, color: C.bone, letterSpacing: 0.4 })
    shoreB.position.set(GAP_R + 10, 0.4, 14)
    shoreB.rotation.x = -Math.PI / 2
    this.group.add(t1, t2, shoreA, shoreB)
  }

  camera(l: number, out: CamPose): void {
    const walk = walkAt(l)
    const px = PLACE_X + walk * (GAP_R + 4 - PLACE_X)
    if (l < 0.14) {
      // witness the hand-off: low frontal, claw lowering the one
      const u = l / 0.14
      this.w(PLACE_X + 9, 3.4 - 0.9 * u, 9.5, out.pos)
      this.w(PLACE_X, 3.6 - 2.0 * u, 0, out.look)
      out.fov = 44
    } else {
      // crane alongside the walk, easing behind the shoulder near the far shore
      const u = (l - 0.14) / 0.86
      const e = u * u * (3 - 2 * u)
      this.w(px - 6 + 2 * e, 3.6 + 2.6 * Math.sin(e * Math.PI) + e * 1.2, 12.5 - 4.5 * e, out.pos)
      this.w(px + 3.5 + 3 * e, 1.8 + deckY(walk) * 0.8, 0, out.look)
      out.fov = 45 + 2 * Math.sin(e * Math.PI)
      out.roll = 0.014 * Math.sin(e * Math.PI)
    }
  }

  update(dt: number, time: number, l: number): void {
    ;(this as any).mist.uniforms.uTime.value = time

    // ——— claw sets the candidate down, then withdraws ———
    const place = smooth(0.02, 0.11, l)
    const release = smooth(0.11, 0.145, l)
    const withdraw = smooth(0.145, 0.26, l)
    // Claw lowers down to y = 1.8 (just above the protagonist's head)
    this.claw.group.position.y = 20 - 18.2 * place + withdraw * 18
    this.claw.setGrip(1 - release)
    this.claw.group.visible = withdraw < 0.99

    // ——— the walk ———
    const walk = walkAt(l)
    const px = PLACE_X + walk * (GAP_R + 4 - PLACE_X)
    const onBridge = px >= GAP_L && px <= GAP_R
    const u = Math.min(1, Math.max(0, (px - GAP_L) / (GAP_R - GAP_L)))
    const groundY = onBridge ? deckY(u) + 0.25 : 0
    const hang = 1 - release
    const isWalking = walk > 0.005 && walk < 0.995
    const stride = isWalking ? Math.abs(Math.sin(time * 8.0)) * 0.06 : 0
    
    // When hanging, protagonist is attached exactly 1.75 units below the claw's origin
    this.protagonist.group.position.set(
      px,
      hang * (this.claw.group.position.y - 1.75) + (1 - hang) * (groundY + stride),
      0,
    )
    
    // lean into the stride, waddle, twist, and swing limbs using the new walk method
    // By passing `walk * 20` instead of `time`, the walk cycle is tied directly to scroll progress
    this.protagonist.setIntensity(1.1 + Math.sin(time * 2.2) * 0.08)
    this.protagonist.walk(isWalking, isWalking ? walk * 20 : time)
    this.protagonist.syncGradient()

    // ——— the environment answers the walk: the deck runs hotter under them ———
    const burn = 0.45 + walk * 0.55
    this.strips.forEach((m, i) => {
      const near = Math.exp(-Math.abs(i / (this.strips.length - 1) - u) * 6)
      m.opacity = Math.min(1, burn * (0.65 + near * 0.9))
    })
    this.arcs.forEach((m) => { m.opacity = 0.3 + walk * 0.4 + Math.sin(time * 1.8) * 0.05 })

    // the arched words step aside once the board fills the frame (and on phones)
    const wide = innerWidth / innerHeight > 0.9
    const typeFade = (1 - smooth(0.78, 0.9, l)) * (wide ? 1 : 0)
    for (const t of (this as any).spanType) { t.fillOpacity = typeFade; t.visible = typeFade > 0.01 }
  }
}

function deckY(u: number): number {
  return Math.sin(u * Math.PI) * 1.4 - 0.25
}
function walkAt(l: number): number {
  const u = Math.min(1, Math.max(0, (l - 0.16) / 0.8))
  return u * u * (3 - 2 * u)
}
const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

export function addBridgeBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'bridge',
    range: [0.295, 0.362],
    style: { left: '6vw', top: '16vh', maxWidth: '440px' },
    html: `
      <div class="kicker">${BRIDGE.kicker}</div>
      <h2 class="m-only" style="font-size: clamp(24px, 6.4vw, 38px)">${BRIDGE.h[0]}<br>${BRIDGE.h[1]} <span class="g">${BRIDGE.h[2]}</span></h2>
      <p class="lead">${BRIDGE.lead}</p>
    `,
    parallax: 16,
  })
}
