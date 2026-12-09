import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture,
  ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, Path,
  PlaneGeometry, Points, PointsMaterial, Quaternion, Shape, Vector3,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus } from '../core/Bus'
import {
  C, getParticleTexture, gradientGlowMaterial, jigsawTexture, keyShape, makeContactShadow,
  makeFloor, makeGlowSprite, makeGradientText, makeHazeCard, makeMist, makeShadowCatcher,
  makeText, porcelain,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { STORY } from '../data/content'

const CUBE_C = new Vector3(0, 4.9, 0)   // cube centre
const PITCH = 1.64                       // cell pitch (1.5 block + gap)

interface Cell {
  mesh: Mesh
  label?: Mesh
  tower: Vector3
  ix: number; iy: number; iz: number
  delay: number
}

/**
 * CHAPTERS 5+6+7 · COMPLETION → STRUCTURE → TRANSFORMATION (40 – 70%).
 * Through the doorway waits a nearly-finished puzzle whose missing piece has
 * the EXACT silhouette of chapter 4's key. It clicks home — the seams flow with
 * light — the grid rises into modular blocks — the blocks assemble a structure —
 * the structure folds into one cube — chaotic slices resolve — click — and the
 * cube breaks apart into the light that will become chapter 8's prism beam.
 */
export class CompletionStation extends Station {
  private floor!: ReturnType<typeof makeFloor>
  private piece!: Mesh
  private pieceMat!: ReturnType<typeof gradientGlowMaterial>
  private socketGlow!: Mesh
  private seamsGlow!: Mesh
  private cells: Cell[] = []
  private cubeGroup = new Group()
  private burst!: Points
  private burstDirs!: Float32Array
  private burstGlow!: Mesh
  private t5a!: any
  private t5b!: any
  private t6a!: any
  private t6b!: any
  private t7: any[] = []
  private mist!: Mesh
  private clickBeat = false
  private sliceBeats = [false, false, false]

  build(): void {
    this.floor = makeFloor(300, { base: 0xf0f1f7, grid: 0.05, cell: 2.6, glow: C.violet })
    this.group.add(this.floor, makeShadowCatcher(110, 0.2))

    // ——— the puzzle stage — a porcelain plate with a key-shaped void ———
    const plateShape = new Shape()
    const W = 11, H = 7, R = 1.2
    plateShape.moveTo(-W + R, -H)
    plateShape.lineTo(W - R, -H)
    plateShape.absarc(W - R, -H + R, R, -Math.PI / 2, 0, false)
    plateShape.lineTo(W, H - R)
    plateShape.absarc(W - R, H - R, R, 0, Math.PI / 2, false)
    plateShape.lineTo(-W + R, H)
    plateShape.absarc(-W + R, H - R, R, Math.PI / 2, Math.PI, false)
    plateShape.lineTo(-W, -H + R)
    plateShape.absarc(-W + R, -H + R, R, Math.PI, Math.PI * 1.5, false)
    const keyPts = keyShape().getPoints(40).map((p) => p.multiplyScalar(1.6))
    plateShape.holes.push(new Path(keyPts))
    const plate = new Mesh(
      new ExtrudeGeometry(plateShape, { depth: 0.55, bevelEnabled: false }),
      porcelain({ color: 0xfdfdff, roughness: 0.24 }),
    )
    plate.rotation.x = -Math.PI / 2
    plate.castShadow = true
    plate.receiveShadow = true
    this.group.add(plate)
    // grounding — the stage must sit, not float
    this.group.add(makeContactShadow(16, 0.22))

    // jigsaw seams — quiet ink lines, and a violet twin that ignites on the click
    const seams = new Mesh(new PlaneGeometry(21.6, 13.7), new MeshBasicMaterial({
      map: jigsawTexture(11, 7, 'rgba(11,16,46,0.3)', 6), transparent: true, depthWrite: false,
    }))
    seams.rotation.x = -Math.PI / 2
    seams.position.y = 0.565
    this.seamsGlow = new Mesh(new PlaneGeometry(21.6, 13.7), new MeshBasicMaterial({
      map: jigsawTexture(11, 7, 'rgba(167,139,250,0.95)', 5), transparent: true, opacity: 0,
      depthWrite: false, blending: AdditiveBlending, fog: false, toneMapped: false,
    } as any))
    this.seamsGlow.rotation.x = -Math.PI / 2
    this.seamsGlow.position.y = 0.575
    this.group.add(seams, this.seamsGlow)

    // the glowing socket beneath the void
    const socket = new Mesh(
      new ExtrudeGeometry(keyShape(), { depth: 0.16, bevelEnabled: false }),
      gradientGlowMaterial(C.indigo, C.violet, 1.0, false),
    )
    socket.scale.setScalar(1.6)
    socket.rotation.x = -Math.PI / 2
    socket.position.y = 0.1
    this.socketGlow = makeGlowSprite(6.5, 'rgba(196,181,253,0.85)', 'rgba(139,92,246,0.4)')
    this.socketGlow.position.set(0, 1.1, 0)
    this.group.add(socket, this.socketGlow)

    // ——— THE PIECE — chapter 4's key, reborn as the missing piece ———
    this.pieceMat = gradientGlowMaterial(C.violet, 0xc026d3, 1.25, false)
    this.piece = new Mesh(
      new ExtrudeGeometry(keyShape(), { depth: 0.31, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 2 }),
      this.pieceMat,
    )
    this.piece.scale.setScalar(1.58)
    this.piece.rotation.x = -Math.PI / 2
    this.piece.castShadow = true
    this.group.add(this.piece)

    // spare pieces resting at the stage edges — the work in progress
    const spareMat = porcelain({ color: 0xf3f4fb, roughness: 0.3 })
    for (const [x, z, ry, lean] of [[-13.6, 3.5, 0.5, 0], [13.8, -2.5, -0.9, 0], [-11.8, -8.6, 0.2, 0.42]] as const) {
      const sp = new Mesh(new ExtrudeGeometry(keyShape(), { depth: 0.3, bevelEnabled: false }), spareMat)
      sp.scale.setScalar(0.85)
      sp.rotation.set(-Math.PI / 2 + lean, ry, 0)
      sp.position.set(x, lean ? 0.9 : 0.28, z)
      sp.castShadow = true
      this.group.add(sp)
    }

    // ——— the 27 blocks (5 of them glass, labelled with the team) ———
    const glassIdx = new Set([2, 6, 13, 15, 23])
    const glassMats = [
      new MeshPhysicalMaterial({ color: 0x4f46e5, roughness: 0.26, metalness: 0, clearcoat: 0.6, envMapIntensity: 1.1 }),
      new MeshPhysicalMaterial({ color: 0x3b82f6, roughness: 0.26, metalness: 0, clearcoat: 0.6, envMapIntensity: 1.1 }),
      new MeshPhysicalMaterial({ color: 0x8b5cf6, roughness: 0.26, metalness: 0, clearcoat: 0.6, envMapIntensity: 1.1 }),
      new MeshPhysicalMaterial({ color: 0x7c5cf0, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.68, envMapIntensity: 1.4 }),
      new MeshPhysicalMaterial({ color: 0x4f8cf6, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.68, envMapIntensity: 1.4 }),
    ]
    let glassSeen = 0
    const blockGeo = new BoxGeometry(1.5, 1.5, 1.5)
    const heights = [1, 2, 3, 4, 3, 2, 3, 4, 5]  // 27 blocks in 9 columns along an S
    let bi = 0
    let li = 0
    this.group.add(this.cubeGroup)
    for (let col = 0; col < 9; col++) {
      const t = col / 8
      const cx = -6 + 12 * t
      const cz = Math.sin(t * Math.PI * 2) * 2.3   // the hidden S, in plan
      for (let lvl = 0; lvl < heights[col]; lvl++) {
        const glass = glassIdx.has(bi)
        const mesh = new Mesh(blockGeo, glass
          ? glassMats[glassSeen++ % glassMats.length]
          : porcelain({ color: 0xeceef6, roughness: 0.24 }))
        mesh.castShadow = true
        mesh.visible = false
        this.cubeGroup.add(mesh)
        const cell: Cell = {
          mesh,
          tower: new Vector3(cx, 0.56 + 0.75 + lvl * 1.52, cz),
          ix: bi % 3, iy: ((bi / 3) | 0) % 3, iz: (bi / 9) | 0,
          delay: (col * 0.016 + lvl * 0.011),
        }
        if (glass && li < STORY.structure.roles.length) {
          const label = new Mesh(new PlaneGeometry(1.7, 0.5), new MeshBasicMaterial({
            map: roleTexture(STORY.structure.roles[li++]), transparent: true, opacity: 0,
            depthWrite: false, fog: false, toneMapped: false,
          } as any))
          label.position.z = 0.78
          mesh.add(label)
          cell.label = label
        }
        this.cells.push(cell)
        bi++
      }
    }

    // ——— the burst — the cube becomes light ———
    const BN = 360
    this.burstDirs = new Float32Array(BN * 3)
    const bpos = new Float32Array(BN * 3)
    for (let i = 0; i < BN; i++) {
      const v = new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize()
      this.burstDirs[i * 3] = v.x; this.burstDirs[i * 3 + 1] = v.y; this.burstDirs[i * 3 + 2] = v.z
    }
    const bg = new BufferGeometry()
    bg.setAttribute('position', new BufferAttribute(bpos, 3))
    this.burst = new Points(bg, new PointsMaterial({
      color: 0xd9ccff, size: 0.4, map: getParticleTexture(), transparent: true, opacity: 0,
      depthWrite: false, blending: AdditiveBlending, sizeAttenuation: true,
    }))
    this.burst.frustumCulled = false
    this.burstGlow = makeGlowSprite(10, 'rgba(255,255,255,1)', 'rgba(196,181,253,0.7)')
    this.burstGlow.position.copy(CUBE_C)
    ;(this.burstGlow.material as MeshBasicMaterial).opacity = 0
    this.group.add(this.burst, this.burstGlow)

    // ——— story typography ———
    this.t5a = makeText(STORY.completion.lines[0], { size: 1.35, color: C.ink, opacity: 0 })
    this.t5a.curveRadius = 24
    this.t5a.position.set(0, 4.7, -16)
    this.t5b = makeGradientText(STORY.completion.lines[1], { size: 1.8, opacity: 0 }, C.indigo, 0xc026d3)
    this.t5b.curveRadius = 24
    this.t5b.position.set(0, 3.1, -16)
    this.t6a = makeText(STORY.structure.lines[0], { size: 1.25, color: C.ink, opacity: 0 })
    this.t6a.position.set(-9.5, 3.9, -11)
    this.t6a.rotation.y = 0.7
    this.t6b = makeGradientText(STORY.structure.lines[1], { size: 1.45, opacity: 0 }, C.signal, C.violet)
    this.t6b.position.set(-9.5, 2.5, -11)
    this.t6b.rotation.y = 0.7
    const t7sizes = [1.1, 1.3, 1.6]
    STORY.transformation.lines.forEach((line, i) => {
      const t = i === 1
        ? makeGradientText(line, { size: t7sizes[i], opacity: 0 }, C.indigo, C.violet)
        : makeText(line, { size: t7sizes[i], color: C.ink, opacity: 0 })
      t.position.set(-13, 7.6 - i * 1.6, 5)
      t.rotation.y = 1.8
      this.t7.push(t)
      this.group.add(t)
    })
    this.group.add(this.t5a, this.t5b, this.t6a, this.t6b)

    const hz = makeHazeCard(0xe9e7f8, 210, 70, 0.55)
    hz.position.set(0, 11, -70)
    const hz2 = makeHazeCard(0xf3ede9, 160, 50, 0.4)
    hz2.position.set(30, 8, -55)
    this.mist = makeMist(130, 0xffffff, 0.14)
    this.group.add(hz, hz2, this.mist)
  }

  camera(l: number, out: CamPose): void {
    const o = this.ox
    if (l < 0.3) {
      // descend from the doorway light to the three-quarter puzzle reveal
      const u = ss(l / 0.3)
      out.pos.set(o + lerp(0.4, 5.0, u), lerp(9.4, 5.2, u), lerp(9.0, 9.2, u))
      out.look.set(o, lerp(2.4, 1.0, u), 0)
      out.fov = lerp(47, 44, u)
    } else if (l < 0.36) {
      // the click beat — lean in
      const u = ss((l - 0.3) / 0.06)
      out.pos.set(o + lerp(5.0, 4.6, u), lerp(5.2, 4.95, u), lerp(9.2, 8.95, u))
      out.look.set(o, 1.0, 0)
      out.fov = 44
    } else if (l < 0.63) {
      // rise with the blocks
      const u = ss((l - 0.36) / 0.27)
      const a = 0.47 + u * 0.5
      const r = lerp(10.0, 12.6, u)
      out.pos.set(o + Math.sin(a) * r, lerp(5.0, 6.6, u), Math.cos(a) * r)
      out.look.set(o, lerp(1.0, 2.6, u), 0)
      out.fov = 44
      out.roll = -0.007
    } else if (l < 0.9) {
      // the cube — reverent orbit while the chaos resolves
      const u = ss((l - 0.63) / 0.27)
      const a = 0.97 + u * 0.85
      const r = lerp(12.4, 11.0, u)
      out.pos.set(o + Math.sin(a) * r, lerp(6.6, 5.9, u), Math.cos(a) * r)
      out.look.set(o, 4.5, 0)
      out.fov = 46
    } else {
      // push into the burst
      const u = ss((l - 0.9) / 0.1)
      const a = 1.82
      const r = lerp(11.0, 3.4, u)
      out.pos.set(o + Math.sin(a) * r, lerp(5.9, 4.9, u), Math.cos(a) * r)
      out.look.set(o, 4.9, 0)
      out.fov = lerp(46, 37, u)
    }
  }

  update(dt: number, time: number, l: number): void {
    ;(this.floor as any).uniforms.uTime.value = time
    ;(this.mist as any).uniforms.uTime.value = time
    if (l < 0.04) this.engine.flash(0.55)   // arriving through the doorway light

    // ——— chapter 5: the piece descends, clicks home ———
    const drop = ss(clamp((l - 0.08) / 0.17))
    const seated = l >= 0.25
    this.piece.position.set(0, lerp(3.6, 0.06, drop) + (1 - drop) * Math.sin(time * 1.1) * 0.16, 0)
    this.piece.rotation.z = (1 - drop) * (0.35 + Math.sin(time * 0.5) * 0.3) // slow flat spin while floating
    this.pieceMat.uniforms.uIntensity.value = seated ? lerp(1.25, 0.55, ss(clamp((l - 0.25) / 0.1))) : 1.25
    if (seated && !this.clickBeat) {
      this.clickBeat = true
      this.engine.flash(0.28)
      ;(this.floor as any).uniforms.uRipple.value.set(0, 0, time, 1.2)
      bus.emit('sfx', 'stamp')
    }
    if (l < 0.2) this.clickBeat = false
    // socket anticipation glow dies once filled; seams ignite and flow
    ;(this.socketGlow.material as MeshBasicMaterial).opacity =
      (1 - drop) * (0.5 + Math.sin(time * 2.6) * 0.15) + (seated ? 0 : drop * 0.25)
    this.socketGlow.quaternion.copy(this.engine.camera.quaternion)
    const seamOn = ss(clamp((l - 0.25) / 0.07)) * (1 - ss(clamp((l - 0.40) / 0.1)))
    ;(this.seamsGlow.material as MeshBasicMaterial).opacity = seamOn * (0.75 + Math.sin(time * 3) * 0.25)

    // ——— chapter 6: the grid rises into blocks; chapter 7: the cube ———
    const flyU = ss(clamp((l - 0.63) / 0.09))
    const resolve = [
      ss(clamp((l - 0.72) / 0.07)),   // slice Z rights itself
      ss(clamp((l - 0.785) / 0.065)), // slice X follows
      ss(clamp((l - 0.85) / 0.05)),   // top slice — the final click
    ]
    const burstU = ss(clamp((l - 0.945) / 0.055))
    const heroYaw = time * 0.1

    for (let i = 0; i < this.cells.length; i++) {
      const c = this.cells[i]
      const rise = ss(clamp((l - 0.34 - c.delay) / 0.06))
      c.mesh.visible = rise > 0.001 && burstU < 0.98
      if (!c.mesh.visible) continue

      // cube pose for this moment (chaos → resolved), spun slowly as one body
      _p.set((c.ix - 1) * PITCH, (c.iy - 1) * PITCH, (c.iz - 1) * PITCH)
      _q.identity()
      if (c.iz === 2) twist(_p, _q, AX_Z, 0.55 * (1 - resolve[0]))
      if (c.ix === 0) twist(_p, _q, AX_X, -0.72 * (1 - resolve[1]))
      if (c.iy === 2) twist(_p, _q, AX_Y, 0.95 * (1 - resolve[2]))
      twist(_p, _q, AX_Y, heroYaw * flyU)
      _p.add(CUBE_C)

      // blend: below-stage → tower (rise) → cube (flyU) → burst scatter
      _tow.copy(c.tower)
      _start.set(c.tower.x, -0.6, c.tower.z)
      _tow.lerpVectors(_start, _tow, rise)
      c.mesh.position.lerpVectors(_tow, _p, flyU)
      c.mesh.quaternion.identity().slerp(_q, flyU)
      const riseScale = 0.001 + rise * 0.999
      const burstScale = 1 - burstU
      c.mesh.scale.setScalar(riseScale * Math.max(0.001, burstScale))
      if (burstU > 0) c.mesh.position.addScaledVector(_dir.subVectors(c.mesh.position, CUBE_C).normalize(), burstU * 2.2)

      if (c.label) {
        ;(c.label.material as MeshBasicMaterial).opacity =
          ss(clamp((l - 0.42 - c.delay) / 0.06)) * (1 - ss(clamp((l - 0.6) / 0.06)))
        c.label.visible = (c.label.material as MeshBasicMaterial).opacity > 0.01
      }
    }

    // slice clicks
    for (let s = 0; s < 3; s++) {
      if (resolve[s] > 0.96 && !this.sliceBeats[s] && l < 0.94) {
        this.sliceBeats[s] = true
        this.engine.flash(0.1 + s * 0.07)
        bus.emit('sfx', s === 2 ? 'key' : 'stamp')
      }
      if (resolve[s] < 0.3) this.sliceBeats[s] = false
    }

    // ——— the burst into light ———
    const bp = this.burst.geometry.attributes.position as BufferAttribute
    const rad = burstU * 13
    for (let i = 0; i < bp.count; i++) {
      const r = rad * (0.35 + ((i * 37) % 100) / 150)
      bp.setXYZ(i,
        CUBE_C.x + this.burstDirs[i * 3] * r,
        CUBE_C.y + this.burstDirs[i * 3 + 1] * r,
        CUBE_C.z + this.burstDirs[i * 3 + 2] * r)
    }
    bp.needsUpdate = true
    ;(this.burst.material as PointsMaterial).opacity = burstU > 0 ? Math.min(1, burstU * 2.5) * (1 - burstU * 0.5) : 0
    this.burstGlow.scale.setScalar(0.5 + burstU * 3.2)
    ;(this.burstGlow.material as MeshBasicMaterial).opacity = burstU * 1.0
    this.burstGlow.quaternion.copy(this.engine.camera.quaternion)
    if (l > 0.96) this.engine.flash(0.66)   // held whiteout — the light becomes the prism beam

    // ——— typography ———
    const ch5out = 1 - ss(clamp((l - 0.33) / 0.09))
    this.t5a.fillOpacity = ss(clamp((l - 0.05) / 0.1)) * ch5out
    this.t5b.fillOpacity = ss(clamp((l - 0.245) / 0.06)) * ch5out  // lands ON the click
    const ch6out = 1 - ss(clamp((l - 0.615) / 0.06))
    this.t6a.fillOpacity = ss(clamp((l - 0.4) / 0.09)) * ch6out
    this.t6b.fillOpacity = ss(clamp((l - 0.46) / 0.09)) * ch6out
    const ch7starts = [0.70, 0.79, 0.855]  // each word lands on a slice click
    const ch7out = 1 - ss(clamp((l - 0.93) / 0.06))
    this.t7.forEach((t, i) => { t.fillOpacity = ss(clamp((l - ch7starts[i]) / 0.05)) * ch7out })
  }
}

/** rotate a (position, orientation) pair around an axis through the cube centre */
const _rq = new Quaternion()
function twist(p: Vector3, q: Quaternion, axis: Vector3, ang: number): void {
  if (Math.abs(ang) < 1e-5) return
  p.applyAxisAngle(axis, ang)
  _rq.setFromAxisAngle(axis, ang)
  q.premultiply(_rq)
}
const AX_X = new Vector3(1, 0, 0)
const AX_Y = new Vector3(0, 1, 0)
const AX_Z = new Vector3(0, 0, 1)
const _p = new Vector3()
const _q = new Quaternion()
const _tow = new Vector3()
const _start = new Vector3()
const _dir = new Vector3()

const clamp = (x: number) => Math.min(1, Math.max(0, x))
const ss = (x: number) => x * x * (3 - 2 * x)
const lerp = (a: number, b: number, u: number) => a + (b - a) * u

/** small white role label on the glass blocks */
function roleTexture(label: string): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512; c.height = 150
  const x = c.getContext('2d')!
  x.fillStyle = 'rgba(255,255,255,0.97)'
  x.font = '700 52px Arial'
  x.textAlign = 'center'; x.textBaseline = 'middle'
  x.fillText(label, 256, 75)
  return new CanvasTexture(c)
}

export function addCompletionBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'completion',
    range: [0.415, 0.49],
    style: { left: '6vw', top: '16vh', maxWidth: '430px' },
    parallax: 12,
    html: `
      <div class="kicker">05 · COMPLETION — ${STORY.completion.kicker}</div>
      <p class="lead" style="margin-top:0">${STORY.completion.lead}</p>`,
  })
  blocks.add({
    id: 'structure',
    range: [0.515, 0.585],
    style: { right: '6vw', top: '18vh', maxWidth: '400px', textAlign: 'right' },
    parallax: 10,
    html: `
      <div class="kicker">06 · STRUCTURE — ${STORY.structure.kicker}</div>
      <p class="lead" style="margin-top:0">${STORY.structure.lead}</p>`,
  })
  blocks.add({
    id: 'transformation',
    range: [0.612, 0.685],
    style: { left: '6vw', bottom: '13vh', maxWidth: '400px' },
    parallax: 10,
    html: `
      <div class="kicker">07 · TRANSFORMATION — ${STORY.transformation.kicker}</div>
      <p class="lead" style="margin-top:0">${STORY.transformation.lead}</p>`,
  })
}
