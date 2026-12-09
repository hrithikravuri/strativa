import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture,
  CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, Points, PointsMaterial,
  Raycaster, ShaderMaterial, SRGBColorSpace, TorusGeometry, Vector2, Vector3,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus, state } from '../core/Bus'
import {
  C, FONT_MONO, dialTexture, makeContactShadow, getParticleTexture, gradientGlowMaterial, makeFloor,
  makeGlowSprite, makeGradientText, makeHazeCard, makeMist, makeOrbitRing,
  makeShadowCatcher, makeText, porcelain, sShape, violetGlass,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { CONTACT, EXPERTISE, MOMENTUM_STATS, STORY } from '../data/content'

const FAN_TOTAL = 1.02   // radians of spectrum spread
const BAND_LEN = 40
const N_DOM = 18
const PLINTH = new Vector3(96, 0, 7)

/**
 * CHAPTERS 8+9+10 · PRECISION → MOMENTUM → STRATIVA (70 – 100%).
 * The cube's light converges into one white beam. A glass prism splits it into
 * nine expertise beams — the spectrum is EARNED here. The beams solidify into
 * dominoes; one push, and momentum runs an S-curve across the porcelain. The
 * final domino falls — and becomes the Strativa monogram. The destination.
 */
export class SpectrumStation extends Station {
  private floor!: ReturnType<typeof makeFloor>
  private prism!: Mesh
  private beam!: Mesh
  private flare!: Mesh
  private converge!: Points
  private convergeDirs!: Float32Array
  private bands: Array<{ mesh: Mesh; label: any; weight: number; targetW: number }> = []
  private fanGroup = new Group()
  private dominoes: Array<{ g: Group; edge: MeshBasicMaterial[] }> = []
  private domShadows: Mesh[] = []
  private domBeats: boolean[] = []
  private curve!: CatmullRomCurve3
  private logo = new Group()
  private logoMat!: ReturnType<typeof gradientGlowMaterial>
  private logoGlow!: Mesh
  private orbits: Group[] = []
  private swirl!: Points
  private t8a!: any
  private t8b!: any
  private t9a!: any
  private t9b!: any
  private t10: any[] = []
  private mist!: Mesh
  private ray = new Raycaster()
  private ndc = new Vector2()
  private ignited = false
  private rimDim = 1
  private pushGlow!: Mesh
  private pushBeat = false
  private activeBand = -1
  private cardEl: HTMLElement | null = null

  build(): void {
    this.floor = makeFloor(340, { grid: 0.045, cell: 3, glow: C.violet, circuit: 0.14 })
    this.group.add(this.floor, makeShadowCatcher(150, 0.11))

    // ——— the prism ———
    const useTransmission = this.engine.q.tier >= 2
    this.prism = new Mesh(new CylinderGeometry(4.5, 4.5, 7.8, 3, 1), new MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0.04, metalness: 0,
      transmission: useTransmission ? 0.92 : 0,
      transparent: !useTransmission, opacity: useTransmission ? 1 : 0.3,
      thickness: 3.2, ior: 1.45, clearcoat: 1, clearcoatRoughness: 0.06,
      envMapIntensity: 1.4, side: DoubleSide,
    }))
    this.prism.position.set(0, 3.9, 0)
    this.prism.rotation.y = Math.PI / 6
    this.group.add(this.prism)
    // echo prisms on the horizon — depth without noise
    for (const [x, z, s, ry] of [[-26, -36, 0.5, 0.4], [16, -46, 0.75, 1.2], [-8, -60, 1.1, 2.1]] as const) {
      const echo = new Mesh(new CylinderGeometry(4.5, 4.5, 7.8, 3, 1), violetGlass(0.15))
      echo.position.set(x, 3.9 * s, z)
      echo.scale.setScalar(s)
      echo.rotation.y = ry
      this.group.add(echo)
    }

    // ——— the white beam in — and the light that converges to feed it ———
    this.beam = new Mesh(new BoxGeometry(27, 0.17, 0.17), new MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.85, blending: AdditiveBlending, fog: false, toneMapped: false,
    } as any))
    this.beam.position.set(-15.5, 3.55, 0)
    this.group.add(this.beam)
    const CN = 240
    this.convergeDirs = new Float32Array(CN * 3)
    for (let i = 0; i < CN; i++) {
      const v = new Vector3(Math.random() - 0.35, Math.random() - 0.42, Math.random() - 0.5).normalize()
      this.convergeDirs[i * 3] = v.x; this.convergeDirs[i * 3 + 1] = v.y; this.convergeDirs[i * 3 + 2] = v.z
    }
    const cg = new BufferGeometry()
    cg.setAttribute('position', new BufferAttribute(new Float32Array(CN * 3), 3))
    this.converge = new Points(cg, new PointsMaterial({
      color: 0xd9ccff, size: 0.42, map: getParticleTexture(), transparent: true, opacity: 0,
      depthWrite: false, blending: AdditiveBlending, sizeAttenuation: true,
    }))
    this.converge.frustumCulled = false
    this.group.add(this.converge)

    this.flare = makeGlowSprite(9, 'rgba(255,255,255,1)', 'rgba(255,244,235,0.75)', 'rgba(196,181,253,0)')
    this.flare.position.set(2.3, 3.55, 0.4)
    ;(this.flare.material as MeshBasicMaterial).opacity = 0
    this.group.add(this.flare)

    // ONE DECISION — a pulse of the prism's light travels out and gently
    // pushes the first domino. The whole chapter is caused, not scheduled.
    this.pushGlow = makeGlowSprite(2.6, 'rgba(255,255,255,1)', 'rgba(196,181,253,0.8)')
    ;(this.pushGlow.material as MeshBasicMaterial).opacity = 0
    this.group.add(this.pushGlow)

    // ——— nine expertise beams ———
    EXPERTISE.forEach((s, i) => {
      const color = new Color(s.color)
      const geo = new PlaneGeometry(BAND_LEN, 1, 1, 1)
      geo.translate(BAND_LEN / 2, 0, 0)
      const pos = geo.attributes.position
      for (let v = 0; v < pos.count; v++) {
        const frac = pos.getX(v) / BAND_LEN
        pos.setY(v, pos.getY(v) * (0.04 + 0.96 * frac))
      }
      const mat = new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uColor: { value: color }, uTime: { value: 0 }, uOn: { value: 0 }, uHot: { value: 0 } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor; uniform float uTime; uniform float uOn; uniform float uHot;
          varying vec2 vUv;
          void main() {
            float head = smoothstep(0.0, 0.06, vUv.x);
            float fade = 1.0 - smoothstep(0.35, 1.0, vUv.x);
            float edge = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
            float shimmer = 0.85 + 0.15 * sin(vUv.x * 40.0 - uTime * 2.2);
            float core = smoothstep(0.62, 0.5, abs(vUv.y - 0.5)) * (1.0 - vUv.x * 0.7);
            float a = head * fade * edge * shimmer * uOn * (0.9 + uHot * 0.1);
            vec3 col = uColor * (1.08 + uHot * 0.4) + vec3(1.0) * core * 0.32;
            gl_FragColor = vec4(col, a);
          }`,
      })
      const mesh = new Mesh(geo, mat)
      mesh.rotation.x = -Math.PI / 2
      mesh.position.y = 0.07 + i * 0.004
      this.fanGroup.add(mesh)

      const label = makeText(s.name.toUpperCase(), {
        size: 0.72, font: FONT_MONO, color: 0xffffff, letterSpacing: 0.16, anchorX: 'left',
      })
      label.outlineWidth = 0.035
      label.outlineColor = 0x2a3170
      label.outlineOpacity = 0.55
      label.rotation.x = -Math.PI / 2
      label.position.y = 0.3
      ;(label.material as any).fog = false
      this.fanGroup.add(label)
      this.bands.push({ mesh, label, weight: 1, targetW: 1 })
    })
    this.fanGroup.position.set(1.2, 0, 0)
    this.group.add(this.fanGroup)

    // ——— the domino run — momentum on an S-curve ———
    this.curve = new CatmullRomCurve3([
      new Vector3(44, 0, 2), new Vector3(52, 0, 7), new Vector3(60, 0, 1),
      new Vector3(68, 0, -5), new Vector3(76, 0, -1), new Vector3(84, 0, 6),
      new Vector3(91, 0, 7.4),
    ])
    const domGeo = new BoxGeometry(2.5, 4.3, 0.55)
    domGeo.translate(0, 2.15, 0)
    const edgeGeo = new PlaneGeometry(2.62, 4.42)
    edgeGeo.translate(0, 2.21, 0)
    for (let i = 0; i < N_DOM; i++) {
      const u = i / (N_DOM - 1)
      const p = this.curve.getPointAt(u)
      const tan = this.curve.getTangentAt(u)
      const g = new Group()
      g.position.copy(p)
      g.lookAt(p.clone().add(tan))
      const body = new Mesh(domGeo, porcelain({ color: 0xfcfdff, roughness: 0.26 }))
      body.castShadow = true
      g.add(body)
      const color = EXPERTISE[i % 9].color
      const edges: MeshBasicMaterial[] = []
      for (const zz of [0.3, -0.3]) {
        const em = new MeshBasicMaterial({
          map: edgeTexture(color), transparent: true, opacity: 0.9, depthWrite: false,
          fog: false, toneMapped: false, side: DoubleSide,
        } as any)
        const e = new Mesh(edgeGeo, em)
        e.position.z = zz
        g.add(e)
        edges.push(em)
      }
      if (i === 0) {
        const face = new Mesh(new PlaneGeometry(2.2, 3.6), new MeshBasicMaterial({
          map: sLogoTexture(), transparent: true, depthWrite: false, fog: false, toneMapped: false,
        } as any))
        face.position.set(0, 2.15, 0.31)
        g.add(face)
      }
      this.dominoes.push({ g, edge: edges })
      this.domBeats.push(false)
      this.group.add(g)
      const cs = makeContactShadow(2.3, 0.3)
      cs.position.set(p.x, 0.02, p.z)
      this.domShadows.push(cs)
      this.group.add(cs)
    }

    // ——— the destination: the Strativa monogram ———
    const plinth = new Mesh(new CylinderGeometry(5.4, 5.9, 0.55, 64), porcelain({ color: 0xfdfdff, roughness: 0.22 }))
    plinth.position.set(PLINTH.x, 0.28, PLINTH.z)
    plinth.castShadow = true
    const plinthRing = new Mesh(new TorusGeometry(5.42, 0.05, 10, 96),
      new MeshBasicMaterial({ color: C.violet, fog: false, toneMapped: false } as any))
    plinthRing.rotation.x = Math.PI / 2
    plinthRing.position.set(PLINTH.x, 0.6, PLINTH.z)
    const dial = new Mesh(new PlaneGeometry(16, 16), new MeshBasicMaterial({
      map: dialTexture(), transparent: true, opacity: 0.55, depthWrite: false,
    }))
    dial.rotation.x = -Math.PI / 2
    dial.position.set(PLINTH.x, 0.02, PLINTH.z)
    this.group.add(plinth, plinthRing, dial)

    this.logoMat = gradientGlowMaterial(C.indigo, C.violet, 1.15, false)
    const sGeo = new ExtrudeGeometry(sShape(), { depth: 0.1, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 2 })
    const sMesh = new Mesh(sGeo, this.logoMat)
    sMesh.scale.setScalar(7.0)
    sMesh.castShadow = true
    this.logo.add(sMesh)
    this.logo.position.set(PLINTH.x, 3.3, PLINTH.z)
    this.logo.visible = false
    this.group.add(this.logo)
    this.logoGlow = makeGlowSprite(11, 'rgba(224,214,255,0.8)', 'rgba(139,92,246,0.35)')
    this.logoGlow.position.set(PLINTH.x, 4.1, PLINTH.z - 0.5)
    ;(this.logoGlow.material as MeshBasicMaterial).opacity = 0
    this.group.add(this.logoGlow)
    const o1 = makeOrbitRing(6.3, 6, 0.5, 0.12)
    o1.position.set(PLINTH.x, 3.9, PLINTH.z)
    const o2 = makeOrbitRing(7.9, 4, 0.72, -0.2)
    o2.position.set(PLINTH.x, 4.3, PLINTH.z)
    this.orbits.push(o1, o2)
    this.group.add(o1, o2)

    // spectrum dust swirling around the destination
    const SN = 140
    const sg = new BufferGeometry()
    const sp = new Float32Array(SN * 3)
    const sc = new Float32Array(SN * 3)
    for (let i = 0; i < SN; i++) {
      const a = Math.random() * Math.PI * 2
      const r = 5.5 + Math.random() * 3.5
      sp[i * 3] = PLINTH.x + Math.cos(a) * r
      sp[i * 3 + 1] = 0.5 + Math.random() * 7.5
      sp[i * 3 + 2] = PLINTH.z + Math.sin(a) * r
      const col = new Color(EXPERTISE[i % 9].color)
      sc[i * 3] = col.r; sc[i * 3 + 1] = col.g; sc[i * 3 + 2] = col.b
    }
    sg.setAttribute('position', new BufferAttribute(sp, 3))
    sg.setAttribute('color', new BufferAttribute(sc, 3))
    this.swirl = new Points(sg, new PointsMaterial({
      size: 0.22, vertexColors: true, map: getParticleTexture(), transparent: true, opacity: 0,
      depthWrite: false, blending: AdditiveBlending, sizeAttenuation: true,
    }))
    this.swirl.frustumCulled = false
    this.group.add(this.swirl)

    // ——— story typography ———
    this.t8a = makeText(STORY.precision.lines[0], { size: 1.7, color: C.ink, opacity: 0 })
    this.t8a.position.set(14, 10.8, -22)
    this.t8a.rotation.z = 0.035
    this.t8b = makeGradientText(STORY.precision.lines[1], { size: 1.7, opacity: 0 }, C.signal, 0xec4899)
    this.t8b.position.set(16, 8.4, -22)
    this.t8b.rotation.z = -0.03
    this.t9a = makeText(STORY.momentum.lines[0], { size: 1.9, color: C.ink, opacity: 0 })
    this.t9a.position.set(58, 9.8, -12)
    this.t9a.rotation.y = -0.12
    this.t9b = makeGradientText(STORY.momentum.lines[1], { size: 2.2, opacity: 0 }, C.indigo, 0xf97316)
    this.t9b.position.set(64, 7.4, -12)
    this.t9b.rotation.y = -0.12
    const t10lines = STORY.strativa.lines
    for (let i = 0; i < 3; i++) {
      const t = makeText(t10lines[i], { size: 0.98, color: C.ink, opacity: 0, anchorX: 'left' })
      t.position.set(88.6, 8.3 - i * 1.3, 2.2)
      t.rotation.y = 0.3
      this.t10.push(t)
      this.group.add(t)
    }
    const t10d = makeGradientText(t10lines[3], { size: 1.18, opacity: 0 }, C.signal, 0xec4899)
    t10d.anchorX = 'left'
    t10d.position.set(88.6, 4.45, 2.2)
    t10d.rotation.y = 0.3
    this.t10.push(t10d)
    this.group.add(this.t8a, this.t8b, this.t9a, this.t9b, t10d)

    const hz = makeHazeCard(0xf3e7de, 230, 70, 0.5)
    hz.position.set(40, 12, -80)
    const hz2 = makeHazeCard(0xe4e0f4, 180, 55, 0.42)
    hz2.position.set(-20, 9, -66)
    this.mist = makeMist(160, 0xfff5ee, 0.15)
    this.mist.position.x = 45
    this.group.add(hz, hz2, this.mist)

    // keyboard steps the bands (a11y) — chapter 8 is index 7
    window.addEventListener('keydown', (e) => {
      if (state.chapterIndex !== 7) return
      if (e.key === 'ArrowRight') this.setActive((this.activeBand + 1) % 9)
      if (e.key === 'ArrowLeft') this.setActive((this.activeBand + 8) % 9)
    })
  }

  deactivate(): void {
    super.deactivate()
    this.setActive(-1)
  }

  private setActive(i: number): void {
    this.activeBand = i
    this.bands.forEach((b, j) => (b.targetW = j === i ? 2.6 : 1))
    if (!this.cardEl) this.cardEl = document.getElementById('band-card')
    if (this.cardEl) {
      if (i >= 0) {
        const s = EXPERTISE[i]
        this.cardEl.querySelector('.idx')!.textContent = `EXPERTISE 0${i + 1} / 09`
        this.cardEl.querySelector('h3')!.textContent = s.name
        this.cardEl.querySelector('p')!.textContent = s.blurb
        ;(this.cardEl.querySelector('.bar') as HTMLElement).style.background = s.color
        this.cardEl.classList.add('on')
      } else {
        this.cardEl.classList.remove('on')
      }
    }
  }

  camera(l: number, out: CamPose): void {
    const o = this.ox
    if (l < 0.115) {
      // behind the prism — silhouette against its own gathering light
      const u = ss(l / 0.115)
      const a = Math.PI * (0.82 - 0.37 * u)
      const r = 13.5 - u * 1.5
      out.pos.set(o + Math.cos(a) * r, 2.9 + u * 1.6, Math.sin(a) * r + 1.5)
      out.look.set(o, 3.6, 0)
      out.fov = 45
    } else if (l < 0.165) {
      // ignition — swing to the fan side
      const u = ss((l - 0.115) / 0.05)
      const a = Math.PI * (0.45 - 0.25 * u)
      out.pos.set(o + Math.cos(a) * 12, 4.5 + u * 3.5, Math.sin(a) * 12 + 1.5)
      out.look.set(o + u * 6, 2.6, 0)
      out.fov = 45 + u * 2
    } else if (l < 0.3833) {
      // the spectrum overview — drift along the fan
      const u = ss((l - 0.165) / 0.2183)
      out.pos.set(o + lerp(9.7, 24, u), lerp(8.2, 16, u), lerp(10.1, 9.5, u))
      out.look.set(o + lerp(6, 32, u), lerp(2.6, 0, u), lerp(0, -0.5, u))
      out.fov = 47
      out.roll = 0.006
    } else if (l < 0.44) {
      // swoop down to the head of the run
      const u = ss((l - 0.3833) / 0.0567)
      out.pos.set(o + lerp(24, 38.5, u), lerp(16, 3.2, u), lerp(9.5, 11.2, u))
      out.look.set(o + lerp(32, 46, u), lerp(0, 2.1, u), lerp(-0.5, 3.2, u))
      out.fov = lerp(47, 46, u)
    } else if (l < 0.66) {
      // race the cascade — low tracking shot beside the S-curve
      const u = (l - 0.44) / 0.22
      const cu = Math.min(1, u * 1.04)
      const p = this.curve.getPointAt(cu)
      const tan = this.curve.getTangentAt(cu)
      const nx = -tan.z, nz = tan.x
      out.pos.set(o + p.x - tan.x * 2.5 + nx * 7.0, 3.2 + Math.sin(u * Math.PI) * 0.6, p.z - tan.z * 2.5 + nz * 7.0)
      const ahead = this.curve.getPointAt(Math.min(1, cu + 0.12))
      out.look.set(o + ahead.x, 1.9, ahead.z)
      out.fov = 46 + u * 6
      out.roll = -0.01
    } else if (l < 0.78) {
      // arrive — the last fall becomes the mark
      const u = ss((l - 0.66) / 0.12)
      out.pos.set(o + lerp(86, 90.5, u), lerp(3.1, 4.3, u), lerp(13.4, 19.2, u))
      out.look.set(o + lerp(92, 94.4, u), lerp(2.4, 4.0, u), lerp(7.4, 6.6, u))
      out.fov = lerp(52, 44, u)
    } else {
      // the destination — hold… fade… end.
      const u = ss((l - 0.78) / 0.22)
      out.pos.set(o + lerp(90.5, 91.8, u), lerp(4.3, 3.8, u), lerp(19.2, 17.2, u))
      out.look.set(o + 94.6, 3.6, 6.8)
      out.fov = 44
    }
  }

  update(dt: number, time: number, l: number): void {
    ;(this.floor as any).uniforms.uTime.value = time
    ;(this.mist as any).uniforms.uTime.value = time
    if (l < 0.04) this.engine.flash(0.6)   // arriving inside the cube's burst of light
    this.prism.rotation.y = Math.PI / 6 + Math.sin(time * 0.15) * 0.04

    // ——— light converges into the beam (the cube became this) ———
    const conv = 1 - ss(clamp(l / 0.1))
    const cp = this.converge.geometry.attributes.position as BufferAttribute
    for (let i = 0; i < cp.count; i++) {
      const r = 2 + conv * 26 * (0.3 + ((i * 29) % 100) / 100)
      cp.setXYZ(i,
        -26 + this.convergeDirs[i * 3] * r * 1.6 + (1 - conv) * (26 + ((i * 13) % 100) / 5),
        3.55 + this.convergeDirs[i * 3 + 1] * r * 0.6,
        this.convergeDirs[i * 3 + 2] * r * 0.6)
    }
    cp.needsUpdate = true
    ;(this.converge.material as PointsMaterial).opacity = conv > 0.02 ? 0.85 * conv : 0

    // ——— ignition ———
    const on = clamp((l - 0.1) / 0.05)
    if (on > 0.5 && !this.ignited) {
      this.ignited = true
      this.engine.flash(0.75)
      this.engine.aberrate(1.0)
      bus.emit('sfx', 'prism')
    }
    if (on < 0.2) this.ignited = false
    ;(this.beam.material as MeshBasicMaterial).opacity = 0.45 + 0.4 * Math.sin(time * 6) * (1 - on) + on * 0.45
    ;(this.flare.material as MeshBasicMaterial).opacity = on * (0.7 + Math.sin(time * 3.1) * 0.12)
    this.flare.scale.setScalar(1 + on * 0.4 + Math.sin(time * 2.3) * 0.05)
    this.flare.quaternion.copy(this.engine.camera.quaternion)

    // hover accordion on the bands
    this.ndc.set(state.pointer.x, state.pointer.y)
    this.ray.setFromCamera(this.ndc, this.engine.camera)
    if (l > 0.14 && l < 0.42) {
      const hits = this.ray.intersectObjects(this.bands.map((b) => b.mesh), false)
      if (hits.length) {
        const idx = this.bands.findIndex((b) => b.mesh === hits[0].object)
        if (idx !== this.activeBand) this.setActive(idx)
      }
    } else if (this.activeBand !== -1 && (l < 0.12 || l > 0.46)) {
      this.setActive(-1)
    }

    // fan layout from weights
    let totalW = 0
    for (const b of this.bands) {
      b.weight += (b.targetW - b.weight) * Math.min(1, dt * 6)
      totalW += b.weight
    }
    let acc = -FAN_TOTAL / 2
    this.bands.forEach((b, i) => {
      const frac = (b.weight / totalW) * FAN_TOTAL
      const ang = acc + frac / 2
      acc += frac
      const stag = clamp((on - i * 0.055) * 3)
      b.mesh.rotation.z = ang
      const width = Math.tan(frac / 2) * BAND_LEN * 0.9
      b.mesh.scale.set(stag, Math.max(0.001, width), 1)
      const mu = (b.mesh.material as ShaderMaterial).uniforms
      mu.uTime.value = time
      mu.uOn.value = stag * (1 - ss(clamp((l - 0.42) / 0.1)) * 0.55)  // beams calm once solidified
      mu.uHot.value += (((this.activeBand === i) ? 1 : 0) - mu.uHot.value) * Math.min(1, dt * 6)
      const lr = 13 + (i % 2) * 5.5
      b.label.position.set(Math.cos(ang) * lr, 0.3, -Math.sin(ang) * lr)
      b.label.rotation.set(-Math.PI / 2, 0, ang)
      b.label.fillOpacity = stag * (this.activeBand === i ? 1 : 0.72) * (1 - ss(clamp((l - 0.44) / 0.1)))
    })

    // ——— ONE DECISION: the gentle push ———
    const casc = clamp((l - 0.42) / 0.235)
    const approach = ss(clamp((l - 0.365) / 0.055))   // light travels fan-tip → domino #1
    const p0 = this.curve.getPointAt(0)
    this.pushGlow.position.set(lerp(30, p0.x - 0.9, approach), lerp(0.8, 2.0, approach), lerp(0, p0.z, approach))
    this.pushGlow.quaternion.copy(this.engine.camera.quaternion)
    ;(this.pushGlow.material as MeshBasicMaterial).opacity =
      approach * (1 - ss(clamp((l - 0.425) / 0.03))) * (0.55 + Math.sin(time * 4) * 0.15)
    if (l > 0.421 && l < 0.5 && !this.pushBeat) {
      this.pushBeat = true
      ;(this.floor as any).uniforms.uRipple.value.set(p0.x, p0.z, time, 1.1)
      this.engine.flash(0.14)
      bus.emit('sfx', 'thump')
    }
    if (l < 0.4) this.pushBeat = false

    // ——— the cascade — momentum, scrubbed by the visitor's own scroll ———
    const dur = 0.16
    for (let i = 0; i < N_DOM; i++) {
      const start = (i / N_DOM) * (1 - dur)
      const fi = ss(clamp((casc - start) / dur))
      const d = this.dominoes[i]
      d.g.rotation.x = fi * 1.08
      // rims solidify out of the spectrum: fade in just before the run reaches them
      const solid = ss(clamp((l - 0.38 - i * 0.004) / 0.05))
      for (const em of d.edge) em.opacity = solid * (0.8 + fi * 0.2) * this.rimDim
      if (fi > 0.45 && !this.domBeats[i]) {
        this.domBeats[i] = true
        if (i % 3 === 0 || i === N_DOM - 1) bus.emit('sfx', 'thump')
      }
      if (fi < 0.1) this.domBeats[i] = false
    }

    // ——— the final domino becomes the monogram; the run dissolves behind it ———
    const morph = ss(clamp((l - 0.655) / 0.1))
    this.rimDim = 1 - ss(clamp((l - 0.70) / 0.09))
    const sink = ss(clamp((l - 0.70) / 0.09))
    for (let i = 0; i < N_DOM - 1; i++) {
      this.dominoes[i].g.position.y = -5.4 * sink
      ;(this.domShadows[i].material as MeshBasicMaterial).opacity = 0.3 * (1 - sink)
    }
    ;(this.domShadows[N_DOM - 1].material as MeshBasicMaterial).opacity = 0.3 * (1 - morph)
    const last = this.dominoes[N_DOM - 1]
    last.g.scale.setScalar(Math.max(0.001, 1 - morph))
    this.logo.visible = morph > 0.001
    if (this.logo.visible) {
      const lp = this.curve.getPointAt(1)
      this.logo.position.set(lerp(lp.x, PLINTH.x, morph), lerp(2.0, 3.3, morph), lerp(lp.z, PLINTH.z, morph))
      this.logo.rotation.set(lerp(-1.08, 0, morph), lerp(0.35, 0.12, morph) + Math.sin(time * 0.4) * 0.04 * morph, 0)
      this.logo.position.y += Math.sin(time * 0.9) * 0.08 * morph
      this.logoMat.uniforms.uMinY.value = this.logo.position.y - 2.8
      this.logoMat.uniforms.uMaxY.value = this.logo.position.y + 2.8
      this.logoMat.uniforms.uIntensity.value = 0.9 + morph * 0.35 + Math.sin(time * 1.3) * 0.07
    }
    ;(this.logoGlow.material as MeshBasicMaterial).opacity = morph * (0.5 + Math.sin(time * 1.1) * 0.08)
    this.logoGlow.quaternion.copy(this.engine.camera.quaternion)
    ;(this.swirl.material as PointsMaterial).opacity = morph * 0.8
    this.swirl.rotation.y = 0   // positions are baked around the plinth; swirl via slow orbit instead:
    for (const o of this.orbits) {
      o.rotation.z += dt * (o as any).userData.spin
      o.visible = morph > 0.2
      o.scale.setScalar(0.2 + morph * 0.8)
    }

    if (morph > 0.9 && !this.domBeats[N_DOM - 1]) { /* handled in cascade beats */ }

    // ——— typography ———
    const ch8out = 1 - ss(clamp((l - 0.36) / 0.06))
    this.t8a.fillOpacity = ss(clamp((l - 0.13) / 0.05)) * ch8out
    this.t8b.fillOpacity = ss(clamp((l - 0.16) / 0.05)) * ch8out
    const ch9out = 1 - ss(clamp((l - 0.63) / 0.06))
    this.t9a.fillOpacity = ss(clamp((l - 0.41) / 0.06)) * ch9out
    this.t9b.fillOpacity = ss(clamp((l - 0.45) / 0.06)) * ch9out
    const holdFade = 1 - ss(clamp((l - 0.985) / 0.015)) * 0.35
    this.t10.forEach((t, i) => {
      t.fillOpacity = ss(clamp((l - 0.78 - i * 0.028) / 0.05)) * holdFade
    })
  }
}

const clamp = (x: number) => Math.min(1, Math.max(0, x))
const ss = (x: number) => x * x * (3 - 2 * x)
const lerp = (a: number, b: number, u: number) => a + (b - a) * u

/** glowing rounded-rim texture for the domino edges */
function edgeTexture(color: string): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 420
  const x = c.getContext('2d')!
  x.strokeStyle = color
  x.lineWidth = 15
  x.shadowColor = color
  x.shadowBlur = 18
  x.beginPath()
  if (typeof (x as any).roundRect === 'function') (x as any).roundRect(14, 14, 228, 392, 26)
  else x.rect(14, 14, 228, 392)
  x.stroke()
  const tx = new CanvasTexture(c)
  tx.colorSpace = SRGBColorSpace
  return tx
}

/** the S monogram painted on the first domino — where momentum begins */
function sLogoTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 420
  const x = c.getContext('2d')!
  const g = x.createLinearGradient(60, 100, 200, 320)
  g.addColorStop(0, '#4f46e5')
  g.addColorStop(1, '#8b5cf6')
  x.fillStyle = g
  x.translate(128, 210)
  x.scale(1.7, 1.7)
  x.translate(-50, -50)
  x.fill(new Path2D('M63 12 L30 12 Q18 12 18 24 L18 40 Q18 52 30 52 L58 52 Q66 52 66 58 Q66 64 58 64 L20 88 L70 88 Q82 88 82 76 L82 60 Q82 48 70 48 L42 48 Q34 48 34 42 Q34 36 42 36 L80 12 Z'))
  const tx = new CanvasTexture(c)
  tx.colorSpace = SRGBColorSpace
  return tx
}

export function addSpectrumBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'precision',
    range: [0.715, 0.795],
    style: { left: '6vw', top: '16vh', maxWidth: '430px' },
    html: `
      <div class="kicker">08 · PRECISION — ${STORY.precision.kicker}</div>
      <p class="lead" style="margin-top:0">${STORY.precision.lead}</p>`,
  })
  // persistent band detail card (populated by the scene)
  const card = document.createElement('div')
  card.className = 'band-card'
  card.id = 'band-card'
  card.innerHTML = `<div class="idx"></div><h3></h3><p></p><div class="bar"></div>`
  document.getElementById('overlay')!.appendChild(card)

  const countersEl = blocks.add({
    id: 'momentum',
    range: [0.825, 0.9],
    style: { left: '6vw', bottom: '11vh', maxWidth: '620px' },
    html: `
      <div class="kicker">09 · MOMENTUM — ${STORY.momentum.kicker}</div>
      <p class="lead" style="margin-top:0;margin-bottom:22px">${STORY.momentum.lead}</p>
      <div class="counters">
        ${MOMENTUM_STATS.map((s) => `
          <div class="chip"><div class="num"><span data-count="${s.num}">0</span>${s.suffix}</div><div class="lbl">${s.label}</div></div>`).join('')}
      </div>`,
    onToggle: (on) => {
      if (!on) return
      countersEl.querySelectorAll('[data-count]').forEach((el) => {
        const target = parseInt((el as HTMLElement).dataset.count!, 10)
        const t0 = performance.now()
        const tick = () => {
          const u = Math.min(1, (performance.now() - t0) / 1200)
          el.textContent = String(Math.round(target * (u * u * (3 - 2 * u))))
          if (u < 1) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      })
    },
  })

  blocks.add({
    id: 'strativa-cta',
    range: [0.955, 1.01],
    style: { left: '6vw', bottom: '12vh', maxWidth: '470px' },
    html: `
      <div class="kicker">10 · STRATIVA — ${STORY.strativa.kicker}</div>
      <p style="font-family:var(--font-mono);font-size:11px;letter-spacing:0.14em;opacity:0.6;margin-bottom:14px">${STORY.strativa.lead.toUpperCase()}</p>
      <h2 style="font-size: clamp(30px, 3.4vw, 46px)">${CONTACT.h[0]}<br><span class="g">${CONTACT.h[1]}</span></h2>
      <p class="lead">${CONTACT.lead}</p>
      <div class="cta-row">
        <a class="btn primary" href="mailto:${CONTACT.email}">${CONTACT.cta} <span class="arr">→</span></a>
        <button class="btn ghost" data-panel="careers">${CONTACT.careers} <span class="arr">→</span></button>
      </div>`,
  })
}
