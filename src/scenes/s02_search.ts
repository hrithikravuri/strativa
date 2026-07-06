import {
  AdditiveBlending, CanvasTexture, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry,
  Quaternion, Vector3,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus, state } from '../core/Bus'
import { Crowd } from '../actors/Crowd'
import { Protagonist } from '../actors/Protagonist'
import { SearchBar } from '../actors/SearchBar'
import {
  chipTexture, cvTexture, getFigurineGeometry, makeFloor, makeGradientText, makeHazeCard,
  makeMist, makeShadowCatcher, makeText, porcelain, C,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { SEARCH, QUOTES } from '../data/content'

const DOWN = new Vector3(0, -1, 0)

/**
 * S2 · THE SEARCH — "Ten Thousand Possibilities" (10–19.5%).
 * The camera exits the vortex onto a vast porcelain crowd. A floating glass
 * search bar types its query, sweeps the field with a light beam, and one
 * figure ignites. We don't search through resumes — we find the right one.
 */
export class SearchStation extends Station {
  private crowd!: Crowd
  private protagonist!: Protagonist
  private bar!: SearchBar
  private floor!: ReturnType<typeof makeFloor>
  private ring!: Mesh
  private pool!: Mesh
  private chips: Mesh[] = []
  private falling: Mesh[] = []
  private foundFired = false
  private beamPos = new Vector3(6, 0, 6)
  private tmpQ = new Quaternion()
  private tmpV = new Vector3()

  build(): void {
    this.floor = makeFloor(240, { grid: 0.35, cell: 1.35, glow: C.indigo })
    this.group.add(this.floor)
    this.group.add(makeShadowCatcher(150, 0.13))

    this.crowd = new Crowd(this.engine.q.crowdCount, 96, 3.4, 7)
    this.crowd.mesh.castShadow = true
    this.group.add(this.crowd.group)

    // ——— the ceremony of the found one (hidden until the match) ———
    const rc = document.createElement('canvas')
    rc.width = rc.height = 512
    const rx = rc.getContext('2d')!
    rx.strokeStyle = 'rgba(79,70,229,0.9)'
    rx.lineWidth = 10
    rx.setLineDash([34, 22])
    rx.beginPath(); rx.arc(256, 256, 225, 0, Math.PI * 2); rx.stroke()
    this.ring = new Mesh(new PlaneGeometry(5.2, 5.2), new MeshBasicMaterial({
      map: new CanvasTexture(rc), transparent: true, opacity: 0, depthWrite: false, fog: false,
    } as any))
    this.ring.rotation.x = -Math.PI / 2
    this.ring.position.y = 0.03
    this.ring.renderOrder = 2
    this.group.add(this.ring)

    const pc = document.createElement('canvas')
    pc.width = pc.height = 256
    const px2 = pc.getContext('2d')!
    const pg = px2.createRadialGradient(128, 128, 8, 128, 128, 126)
    pg.addColorStop(0, 'rgba(139,92,246,0.55)')
    pg.addColorStop(1, 'rgba(139,92,246,0)')
    px2.fillStyle = pg
    px2.fillRect(0, 0, 256, 256)
    this.pool = new Mesh(new PlaneGeometry(9, 9), new MeshBasicMaterial({
      map: new CanvasTexture(pc), transparent: true, opacity: 0, depthWrite: false,
      blending: AdditiveBlending, fog: false,
    } as any))
    this.pool.rotation.x = -Math.PI / 2
    this.pool.position.y = 0.05
    this.pool.renderOrder = 2
    this.group.add(this.pool)

    this.protagonist = new Protagonist(1.04)
    this.protagonist.group.position.set(0, 0, 0)
    this.group.add(this.protagonist.group)
    this.protagonist.setIntensity(0.0)

    // ——— the search bar, floating above the field ———
    this.bar = new SearchBar()
    this.bar.group.position.set(0.5, 6.3, 3)
    this.group.add(this.bar.group)

    // facet chips — RIGHT SKILLS · RIGHT MINDSET · RIGHT FIT (appear on match)
    SEARCH.facets.forEach((f, i) => {
      const chip = new Mesh(
        new PlaneGeometry(2.6, 0.75),
        new MeshBasicMaterial({ map: chipTexture(f), transparent: true, opacity: 0, fog: false } as any),
      )
      const a = -0.9 + i * 0.55
      chip.position.set(Math.cos(a) * 3.6, 2.0 + i * 0.85, Math.sin(a) * 3.6 + 1.5)
      this.chips.push(chip)
      this.group.add(chip)
    })

    // ——— continuity: the last papers of the vortex settle over the crowd ———
    const pMat = new MeshBasicMaterial({
      map: cvTexture(), transparent: true, opacity: 0.9, side: DoubleSide, fog: true,
    } as any)
    for (let i = 0; i < 7; i++) {
      const p = new Mesh(new PlaneGeometry(0.62, 0.86), pMat.clone())
      ;(p as any).userData = { seed: i * 1.7 + 0.6, x: -10 + i * 3.4, z: -6 + (i % 3) * 5 }
      this.falling.push(p)
      this.group.add(p)
    }

    // ——— foreground framing figures (near-camera silhouette layer) ———
    const fgMat = porcelain({ color: 0xeef0f8, roughness: 0.5 })
    for (const [x, z, s] of [[-10.5, 13.5, 2.6], [7.5, 15.5, 3.1], [-4.4, 17.5, 2.2]] as const) {
      const fg = new Mesh(getFigurineGeometry('high'), fgMat)
      fg.position.set(x, 0, z)
      fg.scale.setScalar(s)
      fg.rotation.y = (x > 0 ? -0.5 : 0.4)
      fg.castShadow = true
      this.group.add(fg)
    }

    // atmosphere
    const haze = makeHazeCard(0xe6e4f7, 160, 44, 0.55)
    haze.position.set(0, 8, -46)
    this.group.add(haze)
    const mist = makeMist(120, 0xffffff, 0.22)
    ;(this as any).mist = mist
    this.group.add(mist)

    // ——— 3D type as set design ———
    const l1 = makeText("WE DON'T SEARCH THROUGH RESUMES.", { size: 1.16, color: C.ink })
    l1.position.set(1.5, 6.7, -15)
    l1.curveRadius = 17
    const l2 = makeGradientText('WE FIND THE RIGHT ONE.', { size: 2.0 })
    l2.position.set(1.8, 4.4, -16.5)
    l2.curveRadius = 18
    const kicker = makeText('PRECISION · PEOPLE · PERFORMANCE', {
      size: 0.4, color: C.ink, font: '/fonts/SpaceGrotesk.ttf', letterSpacing: 0.42, opacity: 0.5,
    })
    kicker.position.set(1.5, 8.35, -14)
    kicker.curveRadius = 16
    ;(this as any).typeNodes = [l1, l2, kicker]
    this.group.add(l1, l2, kicker)
  }

  camera(l: number, out: CamPose): void {
    if (l < 0.42) {
      // aerial reveal — out of the vortex, the landscape of possibilities
      const u = l / 0.42
      const e = u * u * (3 - 2 * u)
      this.w(2 - 10.5 * e, 24 - 19.1 * e, 26 - 8.5 * e, out.pos)
      this.w(0, 0.6 + 1.0 * e, -2 * e, out.look)
      out.fov = 47 - 3 * e
      out.roll = 0.018 * (1 - e)
    } else {
      // glide toward the one the light is closing in on
      const u = (l - 0.42) / 0.58
      const e = u * u * (3 - 2 * u)
      this.w(-8.5 + 6 * e, 4.9 - 2.2 * e, 17.5 - 8.6 * e, out.pos)
      this.w(0, 1.6 - 0.3 * e, -2 + 2 * e, out.look)
      out.fov = 44
      out.roll = 0.01 * (1 - e)
    }
  }

  update(dt: number, time: number, l: number): void {
    // ——— the beam's hunt: wide sweep converging on the one ———
    const converge = smooth(0.52, 0.72, l)
    const sweepT = l * 9.5
    const sx = Math.sin(sweepT * 1.0) * 8.5 * (1 - converge)
    const sz = Math.cos(sweepT * 0.63) * 7.0 * (1 - converge) + 1.5 * (1 - converge)
    // pointer adds a whisper of influence early on
    const px = state.pointer.x * 2.4 * (1 - converge)
    this.tmpV.set(sx + px, 0, sz)
    const k = 1 - Math.exp(-dt * 3.0)
    this.beamPos.lerp(this.tmpV, k)

    // search bar leans toward its target; beam connects bar → floor
    const bar = this.bar.group
    bar.position.x = 0.5 + this.beamPos.x * 0.28
    bar.position.z = 3 + (this.beamPos.z - 3) * 0.18
    const beam = this.bar.beam
    this.tmpV.set(this.beamPos.x - bar.position.x, -bar.position.y, this.beamPos.z - bar.position.z)
    const len = this.tmpV.length()
    beam.quaternion.copy(this.tmpQ.setFromUnitVectors(DOWN, this.tmpV.normalize()))
    beam.scale.set(1, len, 1)

    // typing progress rides the scroll
    this.bar.setProgress(smooth(0.14, 0.58, l))
    this.bar.update(time)

    // crowd lens follows the beam's landing
    this.crowd.setLens(this.ox + this.beamPos.x, this.beamPos.z, 3.2)
    this.crowd.update(time, state.reducedMotion ? 0 : 1)

    // trailing ripples where the light touches
    const fu = (this.floor as any).uniforms
    if (Math.floor(time * 1.4) !== Math.floor((time - dt) * 1.4) && l > 0.15 && l < 0.8) {
      fu.uRipple.value.set(this.beamPos.x, this.beamPos.z, time, 0.55)
    }

    // ——— MATCH FOUND ———
    const found = l >= 0.72
    if (found && !this.foundFired) {
      this.foundFired = true
      this.bar.setFound(true)
      this.engine.flash(0.2)
      this.engine.aberrate(0.3)
      bus.emit('sfx', 'found')
      fu.uRipple.value.set(0, 0, time, 1.1)
      fu.uSquare.value.set(0, 0, 1.35, 0)
    }
    if (!found && this.foundFired && l < 0.66) {
      this.foundFired = false
      this.bar.setFound(false)
    }

    const glowIn = smooth(0.72, 0.8, l)
    this.protagonist.setIntensity(glowIn * (1.5 + Math.sin(time * 2.4) * 0.12))
    this.protagonist.update(time)
    this.protagonist.syncGradient()
    ;(this.ring.material as MeshBasicMaterial).opacity = glowIn * 0.95
    this.ring.rotation.z = time * 0.12
    ;(this.pool.material as MeshBasicMaterial).opacity = glowIn * 0.8
    this.pool.scale.setScalar(0.85 + glowIn * 0.3 + Math.sin(time * 1.6) * 0.03)
    fu.uSquare.value.w = glowIn * 1.0

    // facet chips bloom around the chosen one
    this.chips.forEach((chip, i) => {
      const on = smooth(0.74 + i * 0.035, 0.8 + i * 0.035, l)
      ;(chip.material as MeshBasicMaterial).opacity = on
      chip.scale.setScalar(0.6 + on * 0.4)
      chip.position.y = 2.0 + i * 0.85 + Math.sin(time * 1.1 + i * 2) * 0.1
      chip.quaternion.copy(this.engine.camera.quaternion)
    })

    // last papers drift down and vanish into the field
    const paperFade = 1 - smooth(0.2, 0.42, l)
    for (const p of this.falling) {
      const ud = (p as any).userData
      const cycle = (time * 0.16 + ud.seed) % 1
      p.position.set(ud.x + Math.sin(time * 0.7 + ud.seed) * 1.4, 16 * (1 - cycle), ud.z)
      p.rotation.set(cycle * 5 + ud.seed, time * 0.8 + ud.seed, cycle * 3)
      ;(p.material as MeshBasicMaterial).opacity = paperFade * Math.min(1, (1 - cycle) * 3)
      p.visible = paperFade > 0.02
    }

    // narrow screens hand the headline to the DOM block
    const wide = innerWidth / innerHeight > 0.9
    for (const t of (this as any).typeNodes) t.visible = wide

    ;(this.floor as any).uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time
  }
}

const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

export function addSearchBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'search',
    range: [0.107, 0.168],
    style: { left: '6vw', bottom: '11vh', maxWidth: '460px' },
    html: `
      <div class="kicker">${SEARCH.kicker}</div>
      <h2 class="m-only" style="font-size: clamp(26px, 6.8vw, 40px)">${SEARCH.h[0]} ${SEARCH.h[1]}<br><span class="g">${SEARCH.h[2]}</span></h2>
      <p class="lead">${SEARCH.lead}</p>
    `,
    parallax: 18,
  })

  // floating hiring-wisdom shards
  const shards: Array<[number, [number, number], Partial<CSSStyleDeclaration>]> = [
    [0, [0.118, 0.152], { right: '9vw', top: '20vh' }],
    [1, [0.138, 0.172], { right: '13vw', bottom: '26vh' }],
  ]
  shards.forEach(([qi, range, style], i) => {
    const q = QUOTES[qi as number]
    blocks.add({
      id: `quote-${i}`,
      range: range as [number, number],
      className: 'quote-shard-holder',
      style: style as any,
      html: `<div class="quote-shard">“${q.text}”<cite>— ${q.author}</cite></div>`,
      parallax: 30,
    })
  })
}
