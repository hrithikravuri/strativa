import {
  BoxGeometry, CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, SRGBColorSpace,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus, state } from '../core/Bus'
import {
  glass, makeFloor, makeGradientText, makeHazeCard, makeMist, makeShadowCatcher, makeText,
  porcelain, C, HEAT, FONT_MONO,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { CASCADE, TESTIMONIALS } from '../data/content'

const N_DOM = 24
const KEYSTONES = [4, 8, 12, 16, 20]

/** S-curve the cascade runs along */
function curve(s: number): { x: number; z: number; tx: number; tz: number } {
  const x = -6 + s * 52
  const z = Math.sin(s * Math.PI * 1.55) * 7.5
  const dx = 52
  const dz = Math.cos(s * Math.PI * 1.55) * Math.PI * 1.55 * 7.5
  const len = Math.hypot(dx, dz)
  return { x, z, tx: dx / len, tz: dz / len }
}

/**
 * S10 · THE CASCADE — "Industries & Client Success" (85.5–93%).
 * Scroll-scrubbed domino run · industry panes rise · counters · thump into the bridge deck.
 */
export class CascadeStation extends Station {
  private dominoes: Group[] = []
  private panes: Array<{ g: Group; idx: number }> = []
  private floor!: ReturnType<typeof makeFloor>
  private thumped = false
  private counted = false

  build(): void {
    // one move, spreading: the circuit energy running out along the floor is the impact
    // itself, so it is sodium. (We are past the prism — heat is earned from here on.)
    // circuit dashes at 0.5 in SODIUM across a 300-unit floor is the largest sodium surface
    // in the site — a fill, not a light (rule 1), and bloom then spreads it frame-wide.
    // Ember at half strength keeps the cascade feeling energised without owning the frame.
    this.floor = makeFloor(300, { base: C.carbon, grid: 0.2, cell: 2.6, circuit: 0.26, glow: C.ember })
    this.group.add(this.floor)

    const dGeo = new BoxGeometry(0.5, 4.4, 2.4)
    dGeo.translate(0, 2.2, 0) // pivot at base
    const edgeGeo = new PlaneGeometry(0.06, 4.2)
    edgeGeo.translate(0, 2.1, 0)

    for (let i = 0; i < N_DOM; i++) {
      const s = i / (N_DOM - 1)
      const { x, z, tx, tz } = curve(s)
      const g = new Group()
      // the first five carry the heat ramp — but as EMISSION, never as albedo: a saturated
      // orange slab would be a flat colour fill, which is the one thing the hue may not be.
      // Dark ash bodies that glow from inside read hotter on carbon than painted ones do.
      const lead = i < 5
      const bodyMat = porcelain({ color: C.ash, roughness: lead ? 0.3 : 0.25 })
      if (lead) {
        bodyMat.emissive.setHex(HEAT[2 + i])
        bodyMat.emissiveIntensity = 0.35
      }
      const body = new Mesh(dGeo, bodyMat)
      g.add(body)

      // heat-ramp edge light — glowing rims on both faces (colour earned from the prism)
      const col = new Color(HEAT[i % 9])
      const rimMat = new MeshBasicMaterial({ color: col, fog: false, toneMapped: false } as any)
      for (const fx of [0.26, -0.26]) {
        for (const fz of [1.06, -1.06]) {
          const rim = new Mesh(edgeGeo, rimMat)
          rim.position.set(fx, 0, fz)
          rim.rotation.y = Math.PI / 2
          rim.scale.x = 2.4
          g.add(rim)
        }
      }

      if (i === 0) {
        // the S-branded first domino
        const c = document.createElement('canvas')
        c.width = c.height = 256
        const x2 = c.getContext('2d')!
        const grad = x2.createLinearGradient(40, 40, 210, 210)
        grad.addColorStop(0, '#ff5a00'); grad.addColorStop(1, '#ffb800')
        x2.fillStyle = grad
        x2.font = '900 190px Arial'
        x2.textAlign = 'center'; x2.textBaseline = 'middle'
        x2.fillText('S', 128, 142)
        const tex = new CanvasTexture(c)
        tex.colorSpace = SRGBColorSpace
        const face = new Mesh(new PlaneGeometry(1.9, 3.6), new MeshBasicMaterial({ map: tex, transparent: true, fog: false } as any))
        face.position.set(-0.26, 2.2, 0)
        face.rotation.y = -Math.PI / 2
        g.add(face)
      }

      g.position.set(x, 0, z)
      // face along the curve tangent
      g.rotation.y = -Math.atan2(tz, tx)
      g.children.forEach((ch) => { ch.castShadow = true }) // V2: long soft shadows
      this.dominoes.push(g)
      this.group.add(g)
    }

    // V2 — depth dressing: shadows, second cascade on the horizon, haze bands
    this.group.add(makeShadowCatcher(180, 0.15))
    const farMat = porcelain({ color: C.smoke, roughness: 0.55 })
    for (let i = 0; i < 10; i++) {
      const fd = new Mesh(new BoxGeometry(0.5, 4.4, 2.4), farMat)
      fd.position.set(-10 + i * 6.5, 2.2, -34 - (i % 3) * 5)
      fd.rotation.y = 0.3
      fd.rotation.z = i < 5 ? 0 : -1.2 // half already fallen — a story in the distance
      this.group.add(fd)
    }
    const hz1 = makeHazeCard(C.slate, 220, 60, 0.26)
    hz1.position.set(30, 10, -60)
    this.group.add(hz1)
    const mist = makeMist(150, C.slate, 0.18)
    ;(this as any).mist = mist
    this.group.add(mist)

    // ——— industry panes ———
    CASCADE.industries.forEach((ind, k) => {
      const i = KEYSTONES[k]
      const s = i / (N_DOM - 1)
      const { x, z, tx, tz } = curve(s)
      const g = new Group()
      const pane = new Mesh(new PlaneGeometry(7.4, 4.2), glass(0.24))
      pane.material.side = 2
      const title = makeText(ind.name.toUpperCase(), { size: 0.52, color: C.bone, anchorX: 'center' })
      title.position.set(0, 0.9, 0.05)
      const blurb = makeText(ind.blurb, {
        size: 0.28, font: FONT_MONO, color: C.smoke, maxWidth: 6.4, align: 'center', letterSpacing: 0.04,
      })
      blurb.position.set(0, -0.2, 0.05)
      const num = makeText(`0${k + 1}`, { size: 0.9, color: HEAT[(i) % 9], opacity: 0.9 })
      num.position.set(-3.0, 1.3, 0.05)
      g.add(pane, title, blurb, num)
      // all panes on the N+ side of the curve (camera travels on N−)
      const px = x - tz * 7.2
      const pz = z + tx * 7.2
      g.position.set(px, -5.5, pz)
      g.lookAt(this.ox + x, 2, z)
      this.group.add(g)
      this.panes.push({ g, idx: i })
    })

    // ——— type painted on the floor along the run (aligned to the camera's travel) ———
    const t1 = makeText('ONE MOVE.', { size: 2.6, color: C.bone, opacity: 0.34 })
    t1.rotation.set(-Math.PI / 2, 0, 0.42)
    t1.position.set(4, 0.05, 13)
    // sodium → amber: the same hot end of the ramp the lead dominoes are glowing with
    const t2 = makeGradientText('ENDLESS IMPACT.', { size: 2.6 }, HEAT[1], HEAT[3])
    t2.rotation.set(-Math.PI / 2, 0, -0.5)
    t2.position.set(28, 0.05, -10)
    ;(t2 as any).fillOpacity = 0.75
    this.group.add(t1, t2)
  }

  /** rotation progress of domino i at scroll l */
  private fallAt(i: number, l: number): number {
    const start = 0.06 + (i / N_DOM) * 0.68
    const u = Math.min(1, Math.max(0, (l - start) / 0.09))
    return u * u * (2.2 - 1.2 * u) // fast-in, settle
  }

  camera(l: number, out: CamPose): void {
    const s = Math.min(1, l * 1.06)
    const back = curve(Math.max(0, s - 0.09))
    const { tx, tz } = curve(s)
    // N− side (opposite the panes), raised — racing the run
    this.w(back.x + tz * 6.2, 4.8 + l * 1.6, back.z - tx * 6.2, out.pos)
    const ahead = curve(Math.min(1, s + 0.13))
    this.w(ahead.x, 1.7, ahead.z, out.look)
    out.fov = 50 + 8 * l
    out.roll = -0.02 * Math.sin(l * Math.PI) // race-cam bank
  }

  update(dt: number, time: number, l: number): void {
    ;(this.floor as any).uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time

    this.dominoes.forEach((g, i) => {
      const f = this.fallAt(i, l)
      g.rotation.z = -f * 1.35 // tip forward around base (local z after yaw)
    })

    // panes rise as their keystone falls
    this.panes.forEach(({ g, idx }) => {
      const f = this.fallAt(idx, l)
      const target = f > 0.55 ? 2.2 : -5.5
      g.position.y += (target - g.position.y) * Math.min(1, dt * 3.2)
    })

    // final thump → bridge deck handoff
    const lastF = this.fallAt(N_DOM - 1, l)
    if (lastF > 0.9 && !this.thumped) {
      this.thumped = true
      this.engine.flash(0.3)
      bus.emit('sfx', 'thump')
      const fu = (this.floor as any).uniforms
      const end = curve(1)
      fu.uRipple.value.set(end.x, end.z, time, 1.2)
    }
    if (lastF < 0.5) this.thumped = false

    // counters fire once cascade is rolling
    if (l > 0.25 && !this.counted) {
      this.counted = true
      document.querySelectorAll<HTMLElement>('#blk-cascade-counters [data-count2]').forEach((el) => {
        const target = parseInt(el.dataset.count2!, 10)
        const suffix = el.dataset.suffix ?? ''
        const t0 = performance.now()
        const tick = (now: number) => {
          const u = Math.min(1, (now - t0) / 1500)
          el.textContent = `${Math.round(target * (1 - Math.pow(1 - u, 3)))}${suffix}`
          if (u < 1) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      })
    }
  }
}

export function addCascadeBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'cascade',
    range: [0.860, 0.896],
    style: { left: '6vw', top: '16vh', maxWidth: '420px' },
    html: `
      <div class="kicker">${CASCADE.kicker} — CLIENT SUCCESS</div>
      <h2 style="font-size: clamp(28px, 3vw, 42px)">${CASCADE.h[0]}<br><span class="g" style="background:linear-gradient(100deg,#ff5a00,#ffb800);-webkit-background-clip:text;background-clip:text">${CASCADE.h[1]}</span></h2>
      <p class="lead">${CASCADE.lead}</p>
    `,
    parallax: 16,
  })
  blocks.add({
    id: 'cascade-counters',
    range: [0.874, 0.928],
    style: { left: '6vw', bottom: '9vh', maxWidth: '640px' },
    html: `<div class="counters">${CASCADE.counters.map((c) => `
      <div class="chip">
        <div class="num"><span data-count2="${c.num}" data-suffix="${c.suffix}">0</span></div>
        <div class="lbl">${c.label}</div>
      </div>`).join('')}</div>`,
  })

  // ——— testimonials — the voices behind the counters ———
  const wrap = document.createElement('div')
  wrap.className = 'testi-wrap'
  wrap.id = 'testi-wrap'
  wrap.innerHTML = `
    <div class="kicker" style="font-family:var(--font-mono);font-size:10px;letter-spacing:.4em;color:#78736a;margin-bottom:14px">CLIENTS & VOICES</div>
    ${TESTIMONIALS.map((t, i) => `
      <div class="testi-card ${i === 0 ? 'active' : ''}" data-i="${i}">
        <q>${t.q}</q><cite>${t.a}</cite>
      </div>`).join('')}
    <div class="testi-nav">${TESTIMONIALS.map((_, i) => `<button data-go="${i}" class="${i === 0 ? 'active' : ''}" aria-label="Testimonial ${i + 1}"></button>`).join('')}</div>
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
    range: [0.888, 0.929],
    style: { display: 'none' },
    html: '',
    onToggle: (on) => {
      wrap.classList.toggle('on', on)
      if (on && !state.reducedMotion) {
        timer = setInterval(() => show((cur + 1) % TESTIMONIALS.length), 5200)
      } else if (timer) {
        clearInterval(timer)
        timer = null
      }
    },
  })
}
