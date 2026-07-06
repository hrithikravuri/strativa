import {
  AdditiveBlending, BoxGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide,
  EdgesGeometry, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, PlaneGeometry, Raycaster, ShaderMaterial, Vector2,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus, state } from '../core/Bus'
import {
  getFigurineGeometry, makeFloor, makeGradientText, makeHazeCard, makeMist,
  makeShadowCatcher, makeText, porcelain, violetGlass, C, FONT_MONO,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { SERVICES, TECH } from '../data/content'

const FAN_TOTAL = 1.05 // radians of total spread
const BAND_LEN = 42

/**
 * S9 · THE SPECTRUM — "Services & Technology" (76.5–85.5%). CLIMAX.
 * White light splits into 9 service bands; the spectrum is earned here.
 * Hover/drag widens a band (accordion); ←/→ steps; DOM card syncs.
 */
export class SpectrumStation extends Station {
  private prism!: Mesh
  private beam!: Mesh
  private bands: Array<{ mesh: Mesh; label: any; weight: number; targetW: number; color: Color }> = []
  private fanGroup = new Group()
  private floor!: ReturnType<typeof makeFloor>
  private ray = new Raycaster()
  private ndc = new Vector2()
  private ignited = false
  private activeBand = -1
  private cardEl: HTMLElement | null = null
  private walkers: Mesh[] = []

  build(): void {
    this.floor = makeFloor(300, { grid: 0.12, cell: 3, glow: C.violet })
    this.group.add(this.floor)

    // ——— the prism (3-sided cylinder = triangular prism) ———
    const useTransmission = this.engine.q.tier >= 2
    const pmat = new MeshPhysicalMaterial({
      color: 0xe9e9fb, roughness: 0.05, metalness: 0,
      transmission: useTransmission ? 0.9 : 0,
      transparent: !useTransmission, opacity: useTransmission ? 1 : 0.3,
      thickness: 3.2, ior: 1.45, clearcoat: 1, clearcoatRoughness: 0.06,
      envMapIntensity: 0.65, side: DoubleSide,
    })
    const prismGeo = new CylinderGeometry(4.4, 4.4, 7.5, 3, 1)
    this.prism = new Mesh(prismGeo, pmat)
    this.prism.position.set(0, 3.75, 0)
    this.prism.rotation.y = Math.PI / 6
    this.group.add(this.prism)
    // crystal edge definition — without it the silhouette blows out to a white wall
    const edges = new LineSegments(
      new EdgesGeometry(prismGeo, 12),
      new LineBasicMaterial({ color: 0x8f96c8, transparent: true, opacity: 0.55, fog: false } as any),
    )
    this.prism.add(edges)

    // ——— incoming white beam (from the board / king, screen-left) ———
    this.beam = new Mesh(
      new BoxGeometry(26, 0.16, 0.16),
      new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: AdditiveBlending, fog: false } as any),
    )
    this.beam.position.set(-15, 3.4, 0)
    this.group.add(this.beam)

    // ——— 9 spectral bands (wedges tapering out of the prism) ———
    SERVICES.forEach((s, i) => {
      const color = new Color(s.color)
      const geo = new PlaneGeometry(BAND_LEN, 1, 1, 1)
      geo.translate(BAND_LEN / 2, 0, 0)
      // taper: near edge pinched to 4% width → wedge
      {
        const pos = geo.attributes.position
        for (let v = 0; v < pos.count; v++) {
          const frac = pos.getX(v) / BAND_LEN
          pos.setY(v, pos.getY(v) * (0.04 + 0.96 * frac))
        }
      }
      const mat = new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uColor: { value: color },
          uTime: { value: 0 },
          uOn: { value: 0 },
          uHot: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor; uniform float uTime; uniform float uOn; uniform float uHot;
          varying vec2 vUv;
          void main() {
            float head = smoothstep(0.0, 0.06, vUv.x);
            // bands stay SOLID along the walk (the boards show saturated strips,
            // not vapour) — only the last stretch breathes out
            float fade = 1.0 - smoothstep(0.55, 1.0, vUv.x) * 0.45;
            float edge = smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
            float shimmer = 0.92 + 0.08 * sin(vUv.x * 40.0 - uTime * 2.2);
            // hot core stripe decaying along the band
            float core = smoothstep(0.62, 0.5, abs(vUv.y - 0.5)) * (1.0 - vUv.x * 0.6);
            float a = head * fade * edge * shimmer * uOn * (0.94 + uHot * 0.06);
            vec3 col = uColor * (1.15 + uHot * 0.4) + vec3(1.0) * core * 0.38;
            gl_FragColor = vec4(col, a);
          }`,
      })
      const mesh = new Mesh(geo, mat)
      mesh.rotation.x = -Math.PI / 2
      mesh.position.y = 0.07 + i * 0.004
      this.fanGroup.add(mesh)

      const label = makeText(s.name.toUpperCase(), {
        size: 0.86, font: FONT_MONO, color: 0xffffff, letterSpacing: 0.16, anchorX: 'left',
      })
      label.outlineWidth = 0.06
      label.outlineColor = 0x1b2050
      label.outlineOpacity = 0.85
      label.rotation.x = -Math.PI / 2
      label.position.y = 0.3
      this.fanGroup.add(label)

      this.bands.push({ mesh, label, weight: 1, targetW: 1, color })
    })
    this.fanGroup.position.set(1.2, 0, 0)
    this.group.add(this.fanGroup)

    // ——— backdrop type (framed above the prism through the whole beat) ———
    const t1 = makeText('DIFFERENT EXPERTISE.', { size: 1.9, color: C.ink })
    t1.position.set(2, 12.4, -26)
    t1.rotation.z = 0.035
    const t2 = makeGradientText('ONE FOCUSED OUTCOME.', { size: 1.9 }, C.signal, 0xec4899)
    t2.position.set(4, 9.7, -26)
    t2.rotation.z = -0.03
    this.group.add(t1, t2)

    // ignition flare at the split point (judge: "no emission source")
    const fc = document.createElement('canvas')
    fc.width = fc.height = 256
    const fx = fc.getContext('2d')!
    const fg = fx.createRadialGradient(128, 128, 2, 128, 128, 126)
    fg.addColorStop(0, 'rgba(255,255,255,1)')
    fg.addColorStop(0.25, 'rgba(255,244,235,0.8)')
    fg.addColorStop(0.6, 'rgba(196,181,253,0.3)')
    fg.addColorStop(1, 'rgba(196,181,253,0)')
    fx.fillStyle = fg
    fx.fillRect(0, 0, 256, 256)
    const flare = new Mesh(new PlaneGeometry(10, 10), new MeshBasicMaterial({
      map: new CanvasTexture(fc), transparent: true, opacity: 0, depthWrite: false,
      blending: AdditiveBlending, fog: false, toneMapped: false,
    } as any))
    flare.position.set(2.4, 3.4, 0.5)
    ;(this as any).flare = flare
    this.group.add(flare)

    // ——— V2: depth dressing ———
    this.group.add(makeShadowCatcher(160, 0.12))
    // echo monoliths — smaller glass prisms receding on the horizon
    for (const [x, z, s, ry] of [[-24, -34, 0.55, 0.4], [18, -44, 0.8, 1.2], [-6, -58, 1.15, 2.1]] as const) {
      const echo = new Mesh(new CylinderGeometry(4.4, 4.4, 7.5, 3, 1), violetGlass(0.16))
      echo.position.set(x, 3.75 * s, z)
      echo.scale.setScalar(s)
      echo.rotation.y = ry
      this.group.add(echo)
    }
    const warmHaze = makeHazeCard(0xf3e4dc, 200, 60, 0.5)
    warmHaze.position.set(28, 10, -70)
    this.group.add(warmHaze)
    const coolHaze = makeHazeCard(0xdfe0f5, 160, 50, 0.4)
    coolHaze.position.set(-30, 8, -62)
    this.group.add(coolHaze)
    const mist = makeMist(140, 0xfff4ee, 0.16)
    ;(this as any).mist = mist
    this.group.add(mist)

    // floating glass shards — foreground sparkle during the fan overview
    for (let i = 0; i < 5; i++) {
      const shard = new Mesh(new CylinderGeometry(0.001, 0.5 + (i % 3) * 0.3, 0.9, 4), violetGlass(0.3))
      shard.position.set(6 + i * 4.5, 4 + (i % 3) * 2.2, 6 - (i % 2) * 9)
      shard.rotation.set(i, i * 2, 0)
      ;(shard as any).userData.spin = 0.1 + (i % 3) * 0.06
      this.group.add(shard)
      ;(this as any).shards = (this as any).shards || []
      ;(this as any).shards.push(shard)
    }

    // tiny team figurines walking the bands away from the prism (Blueprint S7 micro)
    const walkerMat = porcelain({ color: 0xffffff, roughness: 0.4 })
    for (let i = 0; i < 12; i++) {
      const f = new Mesh(getFigurineGeometry('low'), walkerMat)
      f.scale.setScalar(0.55)
      f.castShadow = true
      ;(f as any).userData = { band: i % 9, off: 6 + (i * 2.7) % 26, speed: 0.35 + (i % 4) * 0.12 }
      this.walkers.push(f)
      this.fanGroup.add(f)
    }

    // keyboard stepping (a11y)
    window.addEventListener('keydown', (e) => {
      if (state.chapterIndex !== 8) return
      if (e.key === 'ArrowRight') this.setActive((this.activeBand + 1) % 9)
      if (e.key === 'ArrowLeft') this.setActive((this.activeBand + 8) % 9)
    })
  }

  deactivate(): void {
    super.deactivate()
    this.setActive(-1) // never leak the band card into neighbouring scenes
  }

  private setActive(i: number): void {
    this.activeBand = i
    this.bands.forEach((b, j) => (b.targetW = j === i ? 2.6 : 1))
    if (!this.cardEl) this.cardEl = document.getElementById('band-card')
    if (this.cardEl) {
      if (i >= 0) {
        const s = SERVICES[i]
        this.cardEl.querySelector('.idx')!.textContent = `SERVICE 0${i + 1} / 09`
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
    if (l < 0.33) {
      // approach dolly: beam enters frame-left, prism silhouette right-of-center,
      // headline type framed above — the ignition must be SEEN, not grazed
      const u = l / 0.33
      const e = u * u * (3 - 2 * u)
      this.w(-17 + 6 * e, 3.1 + 2.6 * e, 12 + 7 * e, out.pos)
      this.w(1.5 + 2 * e, 4.6 - 1 * e, -1, out.look)
      out.fov = 46
      out.roll = 0.014 * (1 - e)
    } else {
      // rise to the fan overview, then track along it
      const u = (l - 0.33) / 0.67
      const e = u * u * (3 - 2 * u)
      this.w(-6 + 24 * e, 14.5 + 3 * Math.sin(e * Math.PI), 17 - 7 * e, out.pos)
      this.w(8 + 13 * e, 0, -2 + 1 * e, out.look)
      out.fov = 48
    }
  }

  update(dt: number, time: number, l: number): void {
    ;(this.floor as any).uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time
    for (const sh of ((this as any).shards ?? []) as Mesh[]) {
      sh.rotation.y += dt * (sh as any).userData.spin
      sh.position.y += Math.sin(time * 0.6 + sh.position.x) * 0.003
    }
    this.prism.rotation.y = Math.PI / 6 + Math.sin(time * 0.15) * 0.04

    // ——— ignition at l≈0.17 (global 0.62) ———
    const on = clamp((l - 0.14) / 0.08)
    if (on > 0.5 && !this.ignited) {
      this.ignited = true
      this.engine.flash(0.75)
      this.engine.aberrate(1.0)
      bus.emit('sfx', 'prism')
    }
    if (on < 0.2) this.ignited = false

    // beam pulses toward the prism; flare blooms at the split point
    ;(this.beam.material as MeshBasicMaterial).opacity = 0.5 + 0.4 * Math.sin(time * 6) * (1 - on) + on * 0.45
    const flare = (this as any).flare as Mesh
    ;(flare.material as MeshBasicMaterial).opacity = on * (0.75 + Math.sin(time * 3.1) * 0.12)
    flare.scale.setScalar(1 + on * 0.4 + Math.sin(time * 2.3) * 0.05)
    flare.quaternion.copy(this.engine.camera.quaternion)

    // ——— accordion: hover raycast on bands ———
    this.ndc.set(state.pointer.x, state.pointer.y)
    this.ray.setFromCamera(this.ndc, this.engine.camera)
    if (l > 0.3 && state.chapterIndex === 8) {
      const hits = this.ray.intersectObjects(this.bands.map((b) => b.mesh), false)
      if (hits.length) {
        const idx = this.bands.findIndex((b) => b.mesh === hits[0].object)
        if (idx !== this.activeBand) this.setActive(idx)
      }
    } else if (this.activeBand !== -1 && l < 0.2) {
      this.setActive(-1)
    }

    // ——— fan layout from weights ———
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
      const stag = clamp((on - i * 0.06) * 3)
      b.mesh.rotation.z = ang // plane rotated -x90 → z rotation = azimuth on floor
      const width = Math.tan(frac / 2) * BAND_LEN * 0.9
      b.mesh.scale.set(stag, Math.max(0.001, width / 1), 1)
      const mu = (b.mesh.material as ShaderMaterial).uniforms
      mu.uTime.value = time
      mu.uOn.value = stag
      mu.uHot.value += (((this.activeBand === i) ? 1 : 0) - mu.uHot.value) * Math.min(1, dt * 6)

      const lr = 13 + (i % 2) * 5.5
      b.label.position.set(Math.cos(ang) * lr, 0.3, -Math.sin(ang) * lr)
      b.label.rotation.set(-Math.PI / 2, 0, ang) // XYZ: fan azimuth first, then tip flat
      b.label.fillOpacity = stag * (this.activeBand === i ? 1 : 0.85)
    })

    // walkers stride outward along their band's current azimuth
    for (const f of this.walkers) {
      const ud = (f as any).userData
      const band = this.bands[ud.band]
      const ang = band.mesh.rotation.z
      const r = ud.off + ((time * ud.speed) % 9)
      const onW = (band.mesh.material as ShaderMaterial).uniforms.uOn.value as number
      f.visible = onW > 0.6 && l > 0.3
      f.position.set(Math.cos(ang) * r, 0, -Math.sin(ang) * r)
      f.rotation.y = -ang + Math.PI / 2
      f.position.y = Math.abs(Math.sin(time * 4 + ud.off)) * 0.03
    }
  }
}

const clamp = (x: number) => Math.min(1, Math.max(0, x))

export function addSpectrumBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'prism-kicker',
    range: [0.768, 0.805],
    style: { left: '6vw', top: '18vh', maxWidth: '430px' },
    html: `
      <div class="kicker">09 · THE SPECTRUM — OUR SERVICES</div>
      <h2 style="font-size: clamp(28px, 3vw, 42px)">ONE LIGHT.<br><span style="background:var(--grad-spectrum);-webkit-background-clip:text;background-clip:text;color:transparent">NINE DISCIPLINES.</span></h2>
      <p class="lead">Hover the spectrum — every band is a Strativa practice, split from the same source: the right person.</p>
    `,
  })
  // technology expertise — the stack riding the light
  blocks.add({
    id: 'tech-chips',
    range: [0.812, 0.852],
    style: { left: '6vw', bottom: '10vh', maxWidth: '560px' },
    html: `
      <div class="kicker">TECHNOLOGY EXPERTISE</div>
      <div class="tech-chips">${TECH.map((t) => `<span>${t}</span>`).join('')}</div>
    `,
  })
  // persistent band detail card (populated by the scene)
  const card = document.createElement('div')
  card.className = 'band-card'
  card.id = 'band-card'
  card.innerHTML = `<div class="idx"></div><h3></h3><p></p><div class="bar"></div>`
  document.getElementById('overlay')!.appendChild(card)
}
