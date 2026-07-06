import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Group, Mesh,
  MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { state } from '../core/Bus'
import { makeTelescope } from '../actors/Props'
import {
  dialTexture, getFigurineGeometry, getParticleTexture, makeFloor, makeGlowSprite,
  makeGradientText, makeHazeCard, makeMist, makeOrbitRing, makeShadowCatcher, makeText,
  nebulaTexture, porcelain, C, FONT_MONO,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { HERO, STORY } from '../data/content'

/**
 * CH 1 · DISCOVERY — the telescope (0–11.5%).
 * A porcelain plain under a living nebula of candidates. One star already burns
 * indigo. The telescope looks further — and the camera finally dives into its lens.
 */
export class DiscoveryStation extends Station {
  private telescope!: Group
  private nebula!: Mesh
  private nebulaGlow!: Mesh
  private theOne!: Mesh
  private stars!: Points
  private starPhases!: Float32Array
  private lensPortal!: Mesh
  private rings: Group[] = []
  private floor!: any
  private typeGroup = new Group()

  build(): void {
    this.floor = makeFloor(240, { grid: 0.32, cell: 1.4, glow: C.indigo }) as any
    this.group.add(this.floor)
    this.group.add(makeShadowCatcher(150, 0.13))

    // ——— the instrument, aimed up-left at the nebula ———
    this.telescope = makeTelescope(1.9)
    this.telescope.position.set(3.2, 4.6, 1)
    this.group.add(this.telescope)
    // engraved dial decal under the tripod
    const decal = new Mesh(new PlaneGeometry(11, 11), new MeshBasicMaterial({
      map: dialTexture(), transparent: true, depthWrite: false, fog: false, opacity: 0.9,
    } as any))
    decal.rotation.x = -Math.PI / 2
    decal.position.set(3.2, 0.025, 2.2)
    decal.renderOrder = 1
    this.group.add(decal)

    // ——— the nebula — where every candidate is still just a distant light ———
    this.nebula = new Mesh(new PlaneGeometry(24, 24), new MeshBasicMaterial({
      map: nebulaTexture(), transparent: true, depthWrite: false, fog: false, toneMapped: false,
    } as any))
    this.nebula.position.set(-17, 19, -52)
    this.group.add(this.nebula)
    this.nebulaGlow = makeGlowSprite(34, 'rgba(196,181,253,0.5)', 'rgba(139,92,246,0.22)', 'rgba(139,92,246,0)')
    this.nebulaGlow.position.copy(this.nebula.position)
    this.nebulaGlow.position.z -= 1
    this.group.add(this.nebulaGlow)

    // star field — additive points scattered through the upper world (fg/mid/bg depth)
    const N = this.engine.q.particles
    const g = new BufferGeometry()
    const pos = new Float32Array(N * 3)
    this.starPhases = new Float32Array(N)
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 90
      pos[i * 3 + 1] = 5 + Math.random() * 28
      pos[i * 3 + 2] = 8 - Math.random() * 70
      this.starPhases[i] = Math.random() * Math.PI * 2
    }
    g.setAttribute('position', new BufferAttribute(pos, 3))
    this.stars = new Points(g, new PointsMaterial({
      color: 0x8f96e8, size: 0.16, transparent: true, opacity: 0.85, map: getParticleTexture(),
      sizeAttenuation: true, depthWrite: false, blending: AdditiveBlending,
    }))
    this.group.add(this.stars)

    // the One — a star that already answers
    this.theOne = makeGlowSprite(3.4, 'rgba(255,255,255,1)', 'rgba(139,92,246,0.8)', 'rgba(79,70,229,0)')
    this.theOne.position.set(-14, 18, -50)
    this.group.add(this.theOne)

    // ——— the lens portal — the exit door of chapter 1 ———
    // (a nebula-filled disc floating at the telescope's objective; the camera dives in)
    this.lensPortal = new Mesh(new PlaneGeometry(3.4, 3.4), new MeshBasicMaterial({
      map: nebulaTexture(512), transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false,
    } as any))
    this.group.add(this.lensPortal)

    // ——— type as set design (upper-center, clear of the DOM copy at lower-left) ———
    const l1 = makeText(STORY.discovery.lines[0], { size: 1.9, color: C.ink })
    l1.position.set(2.5, 13.4, -26)
    l1.curveRadius = 18
    const l2 = makeGradientText(STORY.discovery.lines[1], { size: 2.9 })
    l2.position.set(3.5, 10.3, -28)
    l2.curveRadius = 20
    const l3 = makeText(STORY.discovery.lines[2], {
      size: 0.44, color: C.ink, font: FONT_MONO, letterSpacing: 0.34, opacity: 0.62,
    })
    l3.position.set(3.5, 8.2, -26)
    this.typeGroup.add(l1, l2, l3)
    this.group.add(this.typeGroup)

    // ——— depth dressing ———
    // foreground watchers — oversized porcelain figures gazing up at the nebula
    const fgMat = porcelain({ color: 0xeef0f8, roughness: 0.5 })
    for (const [x, z, s, ry] of [[-9.5, 12.5, 2.8, 0.5], [8.5, 14.5, 3.2, -0.55], [-3.6, 16.5, 2.3, 0.15]] as const) {
      const f = new Mesh(getFigurineGeometry('high'), fgMat)
      f.position.set(x, 0, z)
      f.scale.setScalar(s)
      f.rotation.y = ry
      f.rotation.x = -0.12 // chins up — everyone is searching the sky
      f.castShadow = true
      this.group.add(f)
    }
    // a loose crowd of distant watchers (cheap: static meshes, mid/far rings)
    const midMat = porcelain({ color: 0xf3f4fa, roughness: 0.45 })
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2
      const r = 14 + (i % 5) * 4.5
      const f = new Mesh(getFigurineGeometry('low'), midMat)
      f.position.set(Math.cos(a) * r * 1.3, 0, Math.sin(a) * r - 6)
      f.scale.setScalar(0.9 + (i % 3) * 0.18)
      f.rotation.y = a + Math.PI / 2
      this.group.add(f)
    }
    for (const r of [8.5, 11.5]) {
      const ring = makeOrbitRing(r, 4 + Math.round(r) % 3, 0.42, 0.1)
      ring.position.set(3.2, 5.2, 1)
      this.rings.push(ring)
      this.group.add(ring)
    }
    const haze = makeHazeCard(0xe6e4f7, 170, 46, 0.55)
    haze.position.set(0, 9, -52)
    this.group.add(haze)
    const mist = makeMist(120, 0xffffff, 0.2)
    ;(this as any).mist = mist
    this.group.add(mist)
  }

  camera(l: number, out: CamPose): void {
    if (l < 0.72) {
      // slow push across the plain — telescope right, nebula upper-left, type center
      const u = l / 0.72
      const e = u * u * (3 - 2 * u)
      this.w(-10.5 + 5 * e, 4.4 + 1.2 * e, 19.5 - 7 * e, out.pos)
      this.w(0.5 + 1 * e, 4.6 + 1.4 * e, -4, out.look)
      out.fov = 44 + 2 * e
      out.roll = 0.014 * (1 - e)
    } else {
      // align with the barrel and dive toward the objective lens
      const u = (l - 0.72) / 0.28
      const e = u * u * (3 - 2 * u)
      // barrel axis: from eyepiece (~4.6 high) toward the nebula
      this.w(4.2 - 7.2 * e, 5.2 + 3.4 * e, 6.5 - 16 * e, out.pos)
      this.w(-13 * e - 1, 5.8 + 6 * e, -30, out.look)
      out.fov = 46 + 10 * e
    }
  }

  update(dt: number, time: number, l: number): void {
    this.floor.uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time

    // telescope tracks the cursor a little — the search is alive
    const px = state.pointer.x, py = state.pointer.y
    this.telescope.rotation.y = -0.42 + px * 0.07
    this.telescope.rotation.x = -0.30 - py * 0.05

    // nebula breathes; the One pulses
    this.nebula.rotation.z = time * 0.02
    this.nebulaGlow.scale.setScalar(1 + Math.sin(time * 0.8) * 0.04)
    this.theOne.scale.setScalar(1 + Math.sin(time * 2.1) * 0.18)
    this.theOne.quaternion.copy(this.engine.camera.quaternion)
    this.nebulaGlow.quaternion.copy(this.engine.camera.quaternion)

    // star twinkle (cheap: whole-cloud opacity shimmer + slow drift)
    ;(this.stars.material as PointsMaterial).opacity = 0.7 + Math.sin(time * 1.7) * 0.15
    this.stars.rotation.y = Math.sin(time * 0.05) * 0.02

    for (const r of this.rings) r.rotation.z += dt * (r as any).userData.spin

    // lens portal fades in along the dive and swallows the frame
    const dive = Math.min(1, Math.max(0, (l - 0.72) / 0.28))
    const mat = this.lensPortal.material as MeshBasicMaterial
    mat.opacity = dive * dive
    this.lensPortal.visible = dive > 0.01
    this.lensPortal.position.set(-1 - 12 * dive, 5.8 + 5.4 * dive, -14 - 14 * dive)
    this.lensPortal.scale.setScalar(1 + dive * 9)
    this.lensPortal.quaternion.copy(this.engine.camera.quaternion)
    this.lensPortal.rotation.z = time * 0.05
    if (dive > 0.93) this.engine.flash(0.5)

    // the sky type parallax-drifts; DOM h1 takes over on narrow screens
    this.typeGroup.visible = innerWidth / innerHeight > 0.85
    this.typeGroup.position.y = Math.sin(time * 0.4) * 0.06
  }
}

export function addDiscoveryBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'hero',
    range: [0, 0.082],
    style: { left: '6vw', bottom: '9vh', maxWidth: '440px' },
    html: `
      <div class="kicker">${HERO.kicker}</div>
      <h1 class="m-only" style="font-size: clamp(34px, 8vw, 54px)">WE DON'T<br>SEARCH.<br><span class="g">WE DISCOVER.</span></h1>
      <p class="lead">${STORY.discovery.lead}</p>
      <p class="lead" style="margin-top:8px;font-size:15px;opacity:.85">${HERO.sub}</p>
      <div class="cta-row">
        <a class="btn primary" href="#strativa" data-jump="0.952">${HERO.ctaPrimary} <span class="arr">→</span></a>
        <a class="btn ghost" href="#clarity" data-jump="0.125">${HERO.ctaGhost} <span class="arr">→</span></a>
      </div>
      <div class="stat-chips">
        ${HERO.stats.map((s) => `<div class="chip"><div class="num" data-count="${s.num}">0<em>${s.suffix}</em></div><div class="lbl">${s.label}</div></div>`).join('')}
      </div>
    `,
    onToggle: (on) => { if (on) animateCounters() },
  })
}

let counted = false
function animateCounters(): void {
  if (counted) return
  counted = true
  document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
    const raw = el.dataset.count!
    const target = parseInt(raw, 10)
    const isK = /k$/i.test(raw)
    const suffix = el.querySelector('em')?.outerHTML ?? ''
    const t0 = performance.now()
    const dur = 1400
    const tick = (now: number) => {
      const u = Math.min(1, (now - t0) / dur)
      const v = Math.round(target * (1 - Math.pow(1 - u, 3)))
      el.innerHTML = `${v}${isK ? 'K' : ''}${suffix}`
      if (u < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}
