import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CircleGeometry, CylinderGeometry,
  Group, Mesh, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial, SphereGeometry,
  TorusGeometry, Vector3,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus } from '../core/Bus'
import {
  C, FONT_MONO, chrome, dialTexture, getParticleTexture, inkMat, makeContactShadow,
  makeFloor, makeGlowSprite, makeGradientText, makeHazeCard, makeMist, makeOrbitRing,
  makeShadowCatcher, makeText, nebulaTexture, porcelain, violetGlass,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { HERO, STORY } from '../data/content'

/** The one glowing point the telescope discovers (station-local coords). */
const STAR = new Vector3(10, 11, -30)
const PIVOT = new Vector3(0, 3.3, 0)

/**
 * CHAPTER 1 · DISCOVERY — the telescope (0 – 11.5%).
 * Thousands of tiny glowing points. A premium telescope sweeps. Searching…
 * it locks onto ONE point. Then the camera rides down the optical axis, the
 * lens (a galaxy inside) fills the frame — and becomes chapter 2's magnifier.
 * The camera path traces a lazy "S" in plan — the monogram hides everywhere.
 */
export class DiscoveryStation extends Station {
  private floor!: ReturnType<typeof makeFloor>
  private yaw = new Group()      // alt-az mount: yaw carries the fork…
  private pitch = new Group()    // …pitch carries the tube
  private starsA!: Points
  private starsB!: Points
  private chosenHalo!: Mesh
  private chosenCore!: Mesh
  private lockRing!: Mesh
  private lensGlow!: Mesh
  private t1!: any
  private t2!: any
  private t3!: any
  private rings: Group[] = []
  private mist!: Mesh
  private locked = false
  private lockPulse = 0
  private aimDir = new Vector3().subVectors(STAR, PIVOT).normalize()
  private aimYaw = Math.atan2(this.aimDir.x, this.aimDir.z)
  private aimPitch = Math.asin(this.aimDir.y)

  build(): void {
    this.floor = makeFloor(300, { grid: 0.05, cell: 2.6, glow: C.indigo })
    this.group.add(this.floor, makeShadowCatcher(120, 0.13))

    // engraved dial plate under the instrument — the observatory floor
    const dial = new Mesh(new PlaneGeometry(19, 19), new MeshBasicMaterial({
      map: dialTexture(), transparent: true, opacity: 0.85, depthWrite: false,
    }))
    dial.rotation.x = -Math.PI / 2
    dial.position.y = 0.02
    this.group.add(dial)

    // ——— the glowing points: a field of possibility ———
    const mkStars = (count: number, seed: number): Points => {
      const g = new BufferGeometry()
      const pos = new Float32Array(count * 3)
      const col = new Float32Array(count * 3)
      const palette = [[0.62, 0.58, 1.0], [0.78, 0.62, 1.0], [1, 1, 1], [0.45, 0.62, 1.0]]
      let s = seed
      const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (rnd() - 0.5) * 95
        pos[i * 3 + 1] = 1.5 + rnd() * rnd() * 30
        pos[i * 3 + 2] = -8 - rnd() * 62
        const c = palette[(rnd() * 4) | 0]
        const dim = 0.45 + rnd() * 0.55
        col[i * 3] = c[0] * dim; col[i * 3 + 1] = c[1] * dim; col[i * 3 + 2] = c[2] * dim
      }
      g.setAttribute('position', new BufferAttribute(pos, 3))
      g.setAttribute('color', new BufferAttribute(col, 3))
      const p = new Points(g, new PointsMaterial({
        size: 0.5, vertexColors: true, map: getParticleTexture(), transparent: true,
        opacity: 0.85, depthWrite: false, blending: AdditiveBlending, sizeAttenuation: true,
      }))
      p.frustumCulled = false
      return p
    }
    const n = this.engine.q.particles
    this.starsA = mkStars(Math.floor(n * 0.6), 1234567)
    this.starsB = mkStars(Math.floor(n * 0.4), 7654321)
    this.group.add(this.starsA, this.starsB)

    // ——— THE one — the chosen point ———
    this.chosenCore = new Mesh(new SphereGeometry(0.16, 16, 12),
      new MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false } as any))
    this.chosenCore.position.copy(STAR)
    this.chosenHalo = makeGlowSprite(3.4, 'rgba(255,255,255,1)', 'rgba(196,181,253,0.7)')
    this.chosenHalo.position.copy(STAR)
    this.lockRing = new Mesh(new TorusGeometry(1, 0.035, 8, 64),
      new MeshBasicMaterial({ color: C.violet, transparent: true, opacity: 0, fog: false, toneMapped: false } as any))
    this.lockRing.position.copy(STAR)
    this.group.add(this.chosenCore, this.chosenHalo, this.lockRing)

    // ——— the telescope: porcelain + chrome + a galaxy in the glass ———
    this.yaw.position.copy(PIVOT)
    this.group.add(this.yaw)
    this.yaw.add(this.pitch)

    const white = porcelain({ color: 0xfcfdff, roughness: 0.3 })
    const tube = new Mesh(new CylinderGeometry(0.72, 0.6, 6.6, 36), white)
    tube.rotation.x = Math.PI / 2
    tube.castShadow = true
    this.pitch.add(tube)
    // dew shield — the wide porcelain mouth
    const shield = new Mesh(new CylinderGeometry(0.82, 0.76, 1.6, 36, 1, true), porcelain({ color: 0xf8faff, roughness: 0.26 }))
    shield.rotation.x = Math.PI / 2
    shield.position.z = 3.5
    shield.castShadow = true
    const throat = new Mesh(new CylinderGeometry(0.75, 0.75, 0.1, 36), inkMat())
    throat.rotation.x = Math.PI / 2
    throat.position.z = 4.1
    this.pitch.add(shield, throat)
    // the lens — a nebula lives inside
    const lens = new Mesh(new CircleGeometry(0.73, 48), new MeshBasicMaterial({
      map: nebulaTexture(), fog: false, toneMapped: false,
    } as any))
    lens.position.z = 3.72
    const lensGlass = new Mesh(new CylinderGeometry(0.75, 0.75, 0.05, 48), violetGlass(0.22))
    lensGlass.rotation.x = Math.PI / 2
    lensGlass.position.z = 3.82
    const lensRing = new Mesh(new TorusGeometry(0.78, 0.09, 16, 64), chrome())
    lensRing.position.z = 3.78
    this.pitch.add(lens, lensGlass, lensRing)
    // glow breathing out of the glass — visible from afar, fills the dive
    this.lensGlow = makeGlowSprite(2.6, 'rgba(214,199,255,0.95)', 'rgba(139,92,246,0.5)')
    this.lensGlow.position.z = 4.0
    this.pitch.add(this.lensGlow)
    // chrome details: mid collars, focuser, eyepiece, finder, brand ring
    for (const [z, r] of [[1.35, 0.70], [-1.15, 0.64]] as const) {
      const collar = new Mesh(new TorusGeometry(r, 0.05, 12, 48), chrome())
      collar.position.z = z
      this.pitch.add(collar)
    }
    const accent = new Mesh(new TorusGeometry(0.675, 0.022, 8, 48),
      new MeshBasicMaterial({ color: C.indigo, fog: false, toneMapped: false } as any))
    accent.position.z = 2.35
    this.pitch.add(accent)
    const eyepiece = new Mesh(new CylinderGeometry(0.2, 0.26, 0.9, 24), chrome())
    eyepiece.rotation.x = Math.PI / 2
    eyepiece.position.z = -3.65
    const eyecap = new Mesh(new CylinderGeometry(0.21, 0.21, 0.14, 24), inkMat())
    eyecap.rotation.x = Math.PI / 2
    eyecap.position.z = -4.12
    this.pitch.add(eyepiece, eyecap)
    for (const side of [-1, 1]) {
      const knob = new Mesh(new CylinderGeometry(0.13, 0.13, 0.1, 20), chrome())
      knob.rotation.z = Math.PI / 2
      knob.position.set(side * 0.68, -0.28, -2.6)
      this.pitch.add(knob)
    }
    const finder = new Mesh(new CylinderGeometry(0.1, 0.12, 1.4, 20), porcelain({ color: 0xfafbff }))
    finder.rotation.x = Math.PI / 2
    finder.position.set(0.32, 0.72, -1.6)
    const finderRing = new Mesh(new TorusGeometry(0.13, 0.025, 8, 24), chrome())
    finderRing.position.set(0.32, 0.72, -0.95)
    this.pitch.add(finder, finderRing)

    // fork arms + column + tripod (the premium mount)
    for (const side of [-1, 1]) {
      const arm = new Mesh(new CylinderGeometry(0.11, 0.13, 1.5, 16), chrome())
      arm.rotation.x = 0.25
      arm.position.set(side * 0.86, -0.68, 0.1)
      this.yaw.add(arm)
      const hub = new Mesh(new SphereGeometry(0.19, 18, 14), chrome())
      hub.position.set(side * 0.86, 0, 0)
      this.yaw.add(hub)
    }
    const saddle = new Mesh(new CylinderGeometry(0.42, 0.5, 0.5, 24), porcelain({ color: 0xf8f9ff }))
    saddle.position.y = -1.35
    this.yaw.add(saddle)
    const column = new Mesh(new CylinderGeometry(0.2, 0.28, 2.1, 20), porcelain({ color: 0xfafbff }))
    column.position.set(0, 2.15, 0)
    column.castShadow = true
    this.group.add(column)
    const collar = new Mesh(new TorusGeometry(0.29, 0.035, 10, 32), chrome())
    collar.rotation.x = Math.PI / 2
    collar.position.y = 3.0
    this.group.add(collar)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6
      const leg = new Mesh(new CylinderGeometry(0.07, 0.1, 3.1, 12), chrome())
      const fx = Math.cos(a) * 2.1
      const fz = Math.sin(a) * 2.1
      leg.position.set(fx / 2, 1.15, fz / 2)
      leg.lookAt(fx, 0, fz)
      leg.rotateX(Math.PI / 2)
      leg.castShadow = true
      this.group.add(leg)
      const foot = new Mesh(new SphereGeometry(0.14, 14, 10), inkMat())
      foot.position.set(fx, 0.1, fz)
      foot.scale.y = 0.6
      this.group.add(foot)
    }
    this.group.add(makeContactShadow(3.4, 0.3))

    // orbit rings with beads — the signature garnish from the reference boards
    const r1 = makeOrbitRing(11.5, 6, 0.46, 0.1)
    r1.position.set(0.5, 4.2, -2)
    const r2 = makeOrbitRing(15.5, 4, 0.6, -0.18)
    r2.position.set(-1, 5.6, -4)
    this.rings.push(r1, r2)
    this.group.add(r1, r2)

    // ——— the story typography, living IN the space ———
    this.t1 = makeText(STORY.discovery.lines[0], { size: 2.0, color: C.ink, opacity: 0 })
    this.t1.curveRadius = 26
    this.t1.position.set(0, 9.5, -21)
    this.t2 = makeGradientText(STORY.discovery.lines[1], { size: 3.0, opacity: 0 }, C.signal, C.violet)
    this.t2.curveRadius = 26
    this.t2.position.set(0, 6.55, -21)
    this.t3 = makeText(STORY.discovery.lines[2], {
      size: 0.62, color: 0x3c4166, font: FONT_MONO, letterSpacing: 0.32, opacity: 0,
    })
    this.t3.curveRadius = 26
    this.t3.position.set(0, 4.4, -21)
    this.group.add(this.t1, this.t2, this.t3)

    // atmosphere
    const hz1 = makeHazeCard(0xe4e6f6, 220, 70, 0.55)
    hz1.position.set(0, 12, -78)
    const hz2 = makeHazeCard(0xd8d2f2, 150, 46, 0.4)
    hz2.position.set(-34, 8, -60)
    this.mist = makeMist(150, 0xffffff, 0.2)
    this.group.add(hz1, hz2, this.mist)
  }

  camera(l: number, out: CamPose): void {
    if (l < 0.58) {
      // hero three-quarter: the instrument against its own galaxy of options
      const u = ss(l / 0.58)
      out.pos.set(-8.5 + 3.9 * u, 4.9 - 0.8 * u, 13.5 - 2.7 * u).add(this.oxv())
      out.look.set(0.2, 3.9, -1.6).add(this.oxv())
      out.fov = 44
      out.roll = -0.008
    } else {
      // the dive — ride the optical axis into the glass
      const u = ss((l - 0.58) / 0.42)
      const d = 6.2 - 5.75 * u
      const lensPos = PIVOT.clone().addScaledVector(this.aimDir, 4.15)
      out.pos.copy(lensPos).addScaledVector(this.aimDir, d)
        .add(this.oxv())
      // slight lateral S-drift on approach (the hidden monogram, again)
      out.pos.x += Math.sin(u * Math.PI) * 0.6 * (1 - u)
      out.pos.y += Math.sin(u * Math.PI * 0.5) * 0.3 * (1 - u)
      out.look.copy(lensPos).addScaledVector(this.aimDir, -2).add(this.oxv())
      out.fov = 44 - 13 * u
      out.roll = -0.008 + u * 0.02
    }
  }

  update(dt: number, time: number, l: number): void {
    ;(this.floor as any).uniforms.uTime.value = time
    ;(this.mist as any).uniforms.uTime.value = time

    // twinkle — two clouds breathing out of phase
    ;(this.starsA.material as PointsMaterial).opacity = 0.72 + Math.sin(time * 1.7) * 0.16
    ;(this.starsB.material as PointsMaterial).opacity = 0.6 + Math.sin(time * 2.3 + 2) * 0.22

    for (const r of this.rings) r.rotation.z += dt * (r as any).userData.spin

    // ——— searching… searching… then the lock ———
    const seek = ss(clamp((l - 0.40) / 0.15))
    const sweepYaw = this.aimYaw + Math.sin(time * 0.4) * 0.55 + Math.sin(time * 0.13 + 1) * 0.2
    const sweepPitch = this.aimPitch + Math.sin(time * 0.3 + 0.7) * 0.14 - 0.04
    this.yaw.rotation.y = lerp(sweepYaw, this.aimYaw, seek)
    this.pitch.rotation.x = lerp(-sweepPitch, -this.aimPitch, seek)

    if (seek > 0.92 && !this.locked && l < 0.9) {
      this.locked = true
      this.lockPulse = 1
      this.engine.flash(0.12)
      bus.emit('sfx', 'found')
    }
    if (seek < 0.3) this.locked = false

    // lock pulse — an expanding violet ring around the chosen point
    this.lockPulse = Math.max(0, this.lockPulse - dt * 0.7)
    const lp = 1 - this.lockPulse
    this.lockRing.scale.setScalar(0.4 + lp * 3.2)
    ;(this.lockRing.material as MeshBasicMaterial).opacity = this.lockPulse * 0.85
    this.lockRing.quaternion.copy(this.engine.camera.quaternion)

    // the chosen one breathes brighter once found
    const found = this.locked ? 1 : 0.35
    this.chosenHalo.scale.setScalar((1 + Math.sin(time * 2.4) * 0.12) * (0.75 + found * 0.9))
    this.chosenHalo.quaternion.copy(this.engine.camera.quaternion)
    this.chosenCore.scale.setScalar(0.8 + found * 0.5)

    // ——— typography reveals (fade out as the dive begins) ———
    const out1 = 1 - ss(clamp((l - 0.60) / 0.14))
    this.t1.fillOpacity = ss(clamp((l - 0.015) / 0.09)) * out1
    this.t2.fillOpacity = ss(clamp((l - 0.16) / 0.11)) * out1
    this.t3.fillOpacity = ss(clamp((l - 0.33) / 0.11)) * out1

    // ——— the lens fills the screen — and becomes the next chapter ———
    const dive = ss(clamp((l - 0.72) / 0.28))
    this.lensGlow.scale.setScalar(1 + dive * 5.5 + Math.sin(time * 1.4) * 0.06)
    ;(this.lensGlow.material as MeshBasicMaterial).opacity = 0.5 + dive * 0.5
    if (l > 0.955) this.engine.flash(0.62)  // held whiteout — the station seam hides inside it
  }

  private oxv(): Vector3 { return _ox.set(this.ox, 0, 0) }
}

const _ox = new Vector3()
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const ss = (x: number) => x * x * (3 - 2 * x)
const lerp = (a: number, b: number, u: number) => a + (b - a) * u

export function addDiscoveryBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'hero',
    range: [0.0, 0.075],
    style: { left: '6vw', bottom: '9vh', maxWidth: '470px' },
    parallax: 10,
    html: `
      <div class="kicker">${STORY.discovery.kicker}</div>
      <p class="lead" style="margin-top:0">${HERO.sub}</p>
      <div class="cta-row">
        <button class="btn primary" data-jump="0.968">${HERO.ctaPrimary} <span class="arr">→</span></button>
        <button class="btn ghost" data-jump="0.13">${HERO.ctaGhost} <span class="arr">→</span></button>
      </div>
      <div class="stat-chips">
        ${HERO.stats.map((s) => `<div class="chip"><div class="num">${s.num}<em>${s.suffix}</em></div><div class="lbl">${s.label}</div></div>`).join('')}
      </div>`,
  })
  blocks.add({
    id: 'hero-side',
    range: [0.005, 0.08],
    style: { right: '6vw', top: '30vh', textAlign: 'right', maxWidth: '260px' },
    html: `
      <div style="font-family:var(--font-mono);font-size:11px;letter-spacing:0.26em;line-height:2.2;opacity:0.62">
        PRECISION IN SELECTION.<br>EXCELLENCE IN DELIVERY.<br>IMPACT IN EVERY OUTCOME.
      </div>`,
  })
}
