import {
  AdditiveBlending, BoxGeometry, BufferGeometry, DynamicDrawUsage, Float32BufferAttribute,
  Group, InstancedMesh, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, Object3D,
  PlaneGeometry, TorusGeometry, Vector3,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus, state } from '../core/Bus'
import {
  getFigurineGeometry, logoChipTexture, makeFloor, makeGradientText, makeHazeCard,
  makeMist, makeText, porcelain, C, FONT_MONO,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { BRIDGE } from '../data/content'

const CLIENTS = ['NORTHWIND', 'HELIX LABS', 'VERTEX CO', 'AURIGA', 'KESTREL', 'ORBITAL', 'LUMEN', 'PARAGON'] // ⚠ placeholders
const GAP_L = -16 // talent platform edge
const GAP_R = 16  // city platform edge

/**
 * S9 · THE BRIDGE — "Talent → Opportunity" (82–92%).
 * Two shores, glowing bridge, walking figures both ways, client constellation, testimonials.
 */
export class BridgeStation extends Station {
  private walkers!: InstancedMesh
  private walkerState: Array<{ s: number; dir: number; speed: number; lane: number }> = []
  private dummy = new Object3D()
  private constellation = new Group()
  private chips: Mesh[] = []
  private city = new Group()

  build(): void {
    // abyss floor far below
    const deep = makeFloor(400, { base: 0xdfe3f2, grid: 0.08, cell: 6 })
    deep.position.y = -14
    this.group.add(deep)

    // ——— platforms ———
    const platMat = porcelain({ color: 0xf8f9fd, roughness: 0.3 })
    const left = new Mesh(new BoxGeometry(26, 3, 34), platMat)
    left.position.set(GAP_L - 13, -1.5, 0)
    const right = new Mesh(new BoxGeometry(30, 3, 38), platMat)
    right.position.set(GAP_R + 15, -1.5, 0)
    this.group.add(left, right)

    // ——— city on the far shore (V2: taller, deeper, aerial perspective) ———
    const cityGeo = new BoxGeometry(1, 1, 1)
    cityGeo.translate(0, 0.5, 0)
    const cityMesh = new InstancedMesh(cityGeo, porcelain({ color: 0xfbfcff, roughness: 0.35 }), 80)
    let ci = 0
    for (let gx = 0; gx < 10; gx++) {
      for (let gz = 0; gz < 8; gz++) {
        if (ci >= 80) break
        const h = 2.5 + Math.pow(Math.random(), 2) * 16 + (gx < 2 ? 2 : 0)
        this.dummy.position.set(GAP_R + 4 + gx * 2.7 + (Math.random() - 0.5), 0, -14 + gz * 3.4 + (Math.random() - 0.5))
        this.dummy.scale.set(1.7 + Math.random(), h, 2 + Math.random())
        this.dummy.rotation.set(0, 0, 0)
        this.dummy.updateMatrix()
        cityMesh.setMatrixAt(ci++, this.dummy.matrix)
      }
    }
    this.city.add(cityMesh)
    // second skyline layer, far behind — reads through the haze
    const farCity = new InstancedMesh(cityGeo, porcelain({ color: 0xf0f1f8, roughness: 0.6 }), 40)
    for (let i = 0; i < 40; i++) {
      this.dummy.position.set(GAP_R + 20 + (i % 10) * 4.2, 0, -46 + Math.floor(i / 10) * 6)
      this.dummy.scale.set(2.4, 4 + Math.pow(Math.random(), 1.5) * 22, 2.8)
      this.dummy.updateMatrix()
      farCity.setMatrixAt(i, this.dummy.matrix)
    }
    this.city.add(farCity)
    this.group.add(this.city)

    // aerial-perspective haze between bridge and city + below the void
    const cityHaze = makeHazeCard(0xe9e6f5, 130, 44, 0.55)
    cityHaze.position.set(GAP_R + 18, 9, -28)
    cityHaze.rotation.y = -0.5
    this.group.add(cityHaze)
    const voidHaze = makeHazeCard(0xd7dbee, 120, 40, 0.5)
    voidHaze.position.set(0, -9, -34)
    this.group.add(voidHaze)
    const mist = makeMist(150, 0xf4f2fc, 0.16)
    mist.position.y = -6
    ;(this as any).mist = mist
    this.group.add(mist)

    // gate on the city edge (S10 keyhole tease)
    const gate = new Mesh(new BoxGeometry(1.2, 9, 7), porcelain({ color: 0xf2f3fa, roughness: 0.25 }))
    gate.position.set(GAP_R + 0.6, 4.5, 0)
    this.group.add(gate)

    // ——— talent crowd on near shore ———
    const crowdGeo = getFigurineGeometry()
    const crowd = new InstancedMesh(crowdGeo, porcelain({ color: 0xf6f7fb, roughness: 0.4 }), 140)
    for (let i = 0; i < 140; i++) {
      this.dummy.position.set(GAP_L - 4 - Math.random() * 20, 0, (Math.random() - 0.5) * 30)
      this.dummy.rotation.set(0, Math.random() * 6.28, 0)
      this.dummy.scale.setScalar(0.9 + Math.random() * 0.2)
      this.dummy.updateMatrix()
      crowd.setMatrixAt(i, this.dummy.matrix)
    }
    this.group.add(crowd)

    // ——— the bridge deck (V2: translucent glass ribbon) ———
    const deckMat = porcelain({ color: 0xf4f4ff, roughness: 0.12 })
    deckMat.transparent = true
    deckMat.opacity = 0.86
    deckMat.clearcoat = 1
    const N = 15
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1)
      const x = GAP_L + u * (GAP_R - GAP_L)
      const y = Math.sin(u * Math.PI) * 1.4 - 0.25
      const plate = new Mesh(new BoxGeometry(2.35, 0.5, 6), deckMat)
      plate.position.set(x, y, 0)
      plate.rotation.z = -Math.cos(u * Math.PI) * 0.12
      this.group.add(plate)

      // gradient edge lights
      const col = C.spectrum[Math.round(u * 3) + 2] // indigo→violet middle of spectrum
      const strip = new Mesh(new PlaneGeometry(2.35, 0.12), new MeshBasicMaterial({
        color: col, fog: false, transparent: true, opacity: 0.95,
      } as any))
      strip.position.set(x, y + 0.28, 3.01)
      const strip2 = strip.clone()
      strip2.position.z = -3.01
      this.group.add(strip, strip2)
    }
    // support arcs
    for (const sx of [-8, 0, 8]) {
      const arc = new Mesh(new TorusGeometry(6.5, 0.22, 10, 40, Math.PI), new MeshBasicMaterial({
        color: C.violet, transparent: true, opacity: 0.5, blending: AdditiveBlending, fog: false,
      } as any))
      arc.position.set(sx, 0.4, 0)
      arc.rotation.z = Math.PI
      this.group.add(arc)
    }

    // ——— walkers (both directions — a two-way street) ———
    this.walkers = new InstancedMesh(crowdGeo, porcelain({ color: 0xffffff, roughness: 0.35 }), 22)
    this.walkers.instanceMatrix.setUsage(DynamicDrawUsage)
    for (let i = 0; i < 22; i++) {
      this.walkerState.push({
        s: Math.random(),
        dir: i % 3 === 0 ? -1 : 1,
        speed: 0.02 + Math.random() * 0.02,
        lane: (Math.random() - 0.5) * 4.2,
      })
    }
    this.group.add(this.walkers)

    // ——— client constellation over the city ———
    const linePos: number[] = []
    const hub = new Vector3(GAP_R + 14, 13.5, -2)
    CLIENTS.forEach((name, i) => {
      const chip = new Mesh(
        new PlaneGeometry(3.4, 1.7),
        new MeshBasicMaterial({ map: logoChipTexture(name), transparent: true, fog: false } as any),
      )
      const a = (i / CLIENTS.length) * Math.PI * 2
      const r = 7 + (i % 3) * 2.4
      chip.position.set(hub.x + Math.cos(a) * r * 0.9, hub.y + Math.sin(a) * 3.2, hub.z + Math.sin(a) * r * 0.45)
      this.chips.push(chip)
      this.constellation.add(chip)
      linePos.push(hub.x, hub.y, hub.z, chip.position.x, chip.position.y, chip.position.z)
    })
    const lineGeo = new BufferGeometry()
    lineGeo.setAttribute('position', new Float32BufferAttribute(linePos, 3))
    this.constellation.add(new LineSegments(lineGeo, new LineBasicMaterial({
      color: 0x8b9cf6, transparent: true, opacity: 0.35, fog: false,
    } as any)))
    this.group.add(this.constellation)

    // ——— 3D type arched over the bridge (V2: inside safe area, never clipped) ———
    const t1 = makeText('CONNECTING', { size: 1.55, color: C.ink })
    t1.position.set(2, 9.0, -14)
    t1.curveRadius = 22
    const t2 = makeGradientText('TALENT TO OPPORTUNITY', { size: 1.05 })
    t2.position.set(2, 7.2, -14)
    t2.curveRadius = 22
    const shoreA = makeText('TALENT', { size: 0.8, font: FONT_MONO, color: C.indigo, letterSpacing: 0.4 })
    shoreA.position.set(GAP_L - 8, 0.4, 12)
    shoreA.rotation.x = -Math.PI / 2
    const shoreB = makeText('OPPORTUNITY', { size: 0.8, font: FONT_MONO, color: C.violet, letterSpacing: 0.4 })
    shoreB.position.set(GAP_R + 9, 0.4, 13)
    shoreB.rotation.x = -Math.PI / 2
    this.group.add(t1, t2, shoreA, shoreB)
  }

  camera(l: number, out: CamPose): void {
    const e = l * l * (3 - 2 * l)
    // crane across the bridge toward the city gate
    this.w(-24 + 34 * e, 4.2 + 3.2 * Math.sin(e * Math.PI) + e * 1.5, 16 - 6 * e, out.pos)
    this.w(-8 + 22 * e, 2.6 + e * 1.6, 0, out.look)
    out.fov = 46
    out.roll = 0.014 * Math.sin(e * Math.PI)
  }

  update(dt: number, time: number, l: number): void {
    ;(this as any).mist.uniforms.uTime.value = time
    // walkers cross the deck
    this.walkerState.forEach((w, i) => {
      w.s += dt * w.speed * w.dir
      if (w.s > 1.02) w.s = -0.02
      if (w.s < -0.02) w.s = 1.02
      const x = GAP_L + w.s * (GAP_R - GAP_L)
      const y = Math.sin(Math.max(0, Math.min(1, w.s)) * Math.PI) * 1.4 - 0.25 + 0.25
      const bob = Math.abs(Math.sin(time * 6 + i)) * 0.06
      this.dummy.position.set(x, y + bob, w.lane)
      this.dummy.rotation.set(0, w.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0)
      this.dummy.scale.setScalar(0.82)
      this.dummy.updateMatrix()
      this.walkers.setMatrixAt(i, this.dummy.matrix)
    })
    this.walkers.instanceMatrix.needsUpdate = true

    // constellation gently orbits + chips face camera
    this.constellation.rotation.y = Math.sin(time * 0.12) * 0.06
    for (const chip of this.chips) chip.quaternion.copy(this.engine.camera.quaternion)
  }
}

export function addBridgeBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'bridge',
    range: [0.825, 0.868],
    style: { left: '6vw', top: '16vh', maxWidth: '430px' },
    html: `
      <div class="kicker">09 · PARTNERSHIP</div>
      <h2 style="font-size: clamp(26px, 2.8vw, 40px)">${BRIDGE.h[0]}<br>${BRIDGE.h[1]} <span class="g">${BRIDGE.h[2]}</span></h2>
      <p class="lead">${BRIDGE.lead}</p>
      <div class="cta-row">
        <button class="btn ghost" data-panel="careers">${BRIDGE.careersGate} <span class="arr">→</span></button>
      </div>
    `,
    parallax: 14,
  })

  // testimonial carousel
  const wrap = document.createElement('div')
  wrap.className = 'testi-wrap'
  wrap.id = 'testi-wrap'
  wrap.innerHTML = `
    <div class="kicker" style="font-family:var(--font-mono);font-size:10px;letter-spacing:.4em;color:var(--indigo);margin-bottom:14px">CLIENTS & VOICES</div>
    ${BRIDGE.testimonials.map((t, i) => `
      <div class="testi-card ${i === 0 ? 'active' : ''}" data-i="${i}">
        <q>${t.q}</q><cite>${t.a}</cite>
      </div>`).join('')}
    <div class="testi-nav">${BRIDGE.testimonials.map((_, i) => `<button data-go="${i}" class="${i === 0 ? 'active' : ''}" aria-label="Testimonial ${i + 1}"></button>`).join('')}</div>
  `
  document.getElementById('overlay')!.appendChild(wrap)

  let cur = 0
  let timer: ReturnType<typeof setInterval> | null = null
  const show = (i: number) => {
    cur = i
    wrap.querySelectorAll('.testi-card').forEach((c) => c.classList.toggle('active', (c as HTMLElement).dataset.i === String(i)))
    wrap.querySelectorAll('.testi-nav button').forEach((b) => b.classList.toggle('active', (b as HTMLElement).dataset.go === String(i)))
  }
  wrap.querySelectorAll('.testi-nav button').forEach((b) =>
    b.addEventListener('click', () => show(parseInt((b as HTMLElement).dataset.go!, 10))))

  blocks.add({
    id: 'testi-anchor',
    range: [0.845, 0.912],
    style: { display: 'none' },
    html: '',
    onToggle: (on) => {
      wrap.classList.toggle('on', on)
      if (on && !state.reducedMotion) {
        timer = setInterval(() => show((cur + 1) % BRIDGE.testimonials.length), 5200)
      } else if (timer) {
        clearInterval(timer)
        timer = null
      }
    },
  })

  document.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-panel]') as HTMLElement | null
    if (b) bus.emit('panel', b.dataset.panel)
  })
}
