import {
  AdditiveBlending, BoxGeometry, CylinderGeometry, DoubleSide, Group,
  InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry,
  PointLight, RingGeometry, TorusGeometry,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus } from '../core/Bus'
import { Protagonist } from '../actors/Protagonist'
import { Claw } from '../actors/Claw'
import {
  badgeTexture, glass, glowTexture, makeFloor, makeHazeCard, makeMist, makeText, porcelain,
  C, FONT_MONO,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { ENGINE } from '../data/content'

/**
 * S7 · THE ENGINE — "The Process" (59.5–69.5%). The dark act.
 * ANALYZE (holo layer stack) → MATCH (verification seals) → DELIVER (claw lift).
 */
export class EngineStation extends Station {
  private protagonist!: Protagonist
  private claw!: Claw
  private scanRing!: Mesh
  private layers: Array<{ disc: Mesh; label: any; y: number }> = []
  private stamps: Array<{ g: Group; fired: boolean }> = []
  private wrapText!: any
  private floor!: ReturnType<typeof makeFloor>
  private beacons!: Mesh
  private processEl: HTMLElement | null = null

  build(): void {
    // the hall's circuitry runs on EMBER — banked, inactive heat. The one being analysed on
    // the plinth is the only thing in here at full sodium.
    this.floor = makeFloor(220, { base: C.carbon, grid: 0.5, cell: 2.2, circuit: 0.85, glow: C.ember })
    this.group.add(this.floor)

    // platform
    const plat = new Mesh(new CylinderGeometry(3.1, 3.5, 0.55, 48), porcelain({ color: C.ash, roughness: 0.5 }))
    plat.position.y = 0.27
    const platRing = new Mesh(new TorusGeometry(3.32, 0.05, 12, 64), new MeshBasicMaterial({ color: C.ember, fog: false, toneMapped: false } as any))
    platRing.rotation.x = Math.PI / 2
    platRing.position.y = 0.56
    this.group.add(plat, platRing)

    // graded emissive stage — the spill of whoever is standing on it. glowTexture() is the
    // palette's own white-hot core → sodium → ember falloff, authored in LINEAR bytes
    // (deliberately untagged: tagging it sRGB would push it far brighter and yellower).
    const stageGlow = new Mesh(new PlaneGeometry(7.4, 7.4), new MeshBasicMaterial({
      map: glowTexture(), transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false, toneMapped: false,
    } as any))
    stageGlow.rotation.x = -Math.PI / 2
    stageGlow.position.y = 0.58
    stageGlow.renderOrder = 2
    this.group.add(stageGlow)
    // a real sodium bounce — the light the analysed one throws onto the plinth and the tube.
    // Pulled way down from 60: the bright room-environment IBL is gone, so nothing washes
    // this out any more, and a hot point light here would flood the plinth into a flat fill.
    const bounce = new PointLight(C.sodium, 30, 22, 1.8)
    bounce.position.set(0, 2.4, 0)
    this.group.add(bounce)

    // glass cylinder — neutral smoked, no hue
    const tube = new Mesh(new CylinderGeometry(3.3, 3.3, 8.6, 48, 1, true), glass(0.09))
    tube.position.y = 4.6
    this.group.add(tube)

    // the analyzed one
    this.protagonist = new Protagonist(2.2)
    this.protagonist.group.position.y = 0.55
    this.group.add(this.protagonist.group)

    // scanner ring
    // the scanner is a light, so it is bone — the only bright white in the hall
    this.scanRing = new Mesh(new TorusGeometry(3.0, 0.09, 12, 64), new MeshBasicMaterial({
      color: C.bone, transparent: true, opacity: 0.9, blending: AdditiveBlending, fog: false,
      toneMapped: false,
    } as any))
    this.scanRing.rotation.x = Math.PI / 2
    this.group.add(this.scanRing)

    // ——— ANALYZE: 5 holo layers ———
    ENGINE.layers.forEach((name, i) => {
      const y = 1.35 + i * 0.85
      const disc = new Mesh(
        new RingGeometry(0.4, 2.55, 48, 1),
        new MeshBasicMaterial({
          // the stack alternates by VALUE, not by hue — bone reading, smoke reading
          color: i % 2 ? C.smoke : C.bone, transparent: true, opacity: 0,
          blending: AdditiveBlending, side: DoubleSide, depthWrite: false, fog: false,
        } as any),
      )
      disc.rotation.x = -Math.PI / 2
      disc.position.y = y
      const label = makeText(name, { size: 0.34, font: FONT_MONO, color: C.smoke, letterSpacing: 0.24, anchorX: 'center' })
      label.position.set(0, y + 0.16, 3.4)
      ;(label.material as any).fog = false
      label.fillOpacity = 0
      this.group.add(disc, label)
      this.layers.push({ disc, label, y })
    })

    // ——— MATCH: 4 verification seals ———
    ENGINE.stamps.forEach((s, i) => {
      const g = new Group()
      const words = s.split(' ')
      // three seals are process; the LAST one is the verdict — it is the only sodium stamp
      const tex = badgeTexture([words.slice(0, -1).join(' '), words[words.length - 1]], i === 3 ? '#ff5a00' : '#78736a')
      const face = new MeshBasicMaterial({ map: tex, transparent: true, fog: false } as any)
      const seal = new Mesh(new CylinderGeometry(1.35, 1.35, 0.1, 40), [
        new MeshStandardMaterial({ color: C.slate, roughness: 0.5 }), face, face,
      ])
      seal.rotation.x = Math.PI / 2
      g.add(seal)
      const ang = -0.5 + i * 0.85
      g.position.set(Math.cos(ang) * 5.4, 2.4 + i * 1.15, Math.sin(ang) * 5.4)
      g.lookAt(this.ox, g.position.y, 0)
      g.visible = false
      this.group.add(g)
      this.stamps.push({ g, fired: false })
    })

    // ——— DELIVER: the claw ———
    this.claw = new Claw()
    this.claw.group.position.y = 16
    this.group.add(this.claw.group)

    // wrapped cathedral type
    this.wrapText = makeText("WE DON'T SEARCH — WE SELECT — ", {
      size: 1.9, color: C.bone, opacity: 0.07, letterSpacing: 0.12,
    })
    this.wrapText.curveRadius = -11
    this.wrapText.position.set(0, 6.4, 0)
    ;(this.wrapText.material as any).fog = false
    ;(this.wrapText.material as any).side = 0 // FrontSide — no mirrored glyphs from behind
    this.group.add(this.wrapText)

    // dust beacons
    this.beacons = new Mesh(
      new CylinderGeometry(0.02, 0.02, 26, 4),
      new MeshBasicMaterial({ color: C.smoke, transparent: true, opacity: 0.25, blending: AdditiveBlending, fog: false } as any),
    )
    this.beacons.position.set(-7, 13, -8)
    this.group.add(this.beacons)

    // ——— V2: cathedral scale — receding machinery colonnades + depth glow ———
    const colGeo = new BoxGeometry(1.6, 24, 1.6)
    colGeo.translate(0, 12, 0)
    const colMat = new MeshStandardMaterial({ color: C.ash, roughness: 0.6, metalness: 0.3 })
    const cols = new InstancedMesh(colGeo, colMat, 26)
    const d = new Object3D()
    let ci = 0
    for (let i = 0; i < 13; i++) {
      for (const side of [-1, 1]) {
        d.position.set(-30 + i * 5.4, 0, side * (13 + (i % 3) * 2.5))
        d.scale.set(1, 0.8 + (i % 4) * 0.18, 1)
        d.updateMatrix()
        cols.setMatrixAt(ci++, d.matrix)
      }
    }
    this.group.add(cols)

    // ring lights receding down the hall — depth cue
    for (let i = 0; i < 4; i++) {
      const rr = new Mesh(new TorusGeometry(9 + i * 2, 0.05, 8, 48), new MeshBasicMaterial({
        color: C.smoke, transparent: true, opacity: 0.16 - i * 0.03, blending: AdditiveBlending, fog: false,
      } as any))
      rr.rotation.x = Math.PI / 2
      rr.position.set(0, 10 + i * 2.2, 0)
      this.group.add(rr)
    }

    const glow = makeHazeCard(C.slate, 150, 60, 0.279)
    glow.position.set(0, 10, -46)
    this.group.add(glow)

    // god-ray shafts dropping from above the claw
    for (let i = 0; i < 3; i++) {
      const shaft = new Mesh(new PlaneGeometry(2.2 + i * 1.4, 22), new MeshBasicMaterial({
        color: C.bone, transparent: true, opacity: 0.05, blending: AdditiveBlending,
        side: DoubleSide, depthWrite: false, fog: false,
      } as any))
      shaft.position.set(-2 + i * 2.2, 12, -1 + i * 0.8)
      shaft.rotation.z = 0.05 - i * 0.05
      shaft.rotation.y = i * 0.5
      this.group.add(shaft)
    }
    const mist = makeMist(90, C.slate, 0.22)
    ;(this as any).mist = mist
    this.group.add(mist)
  }

  camera(l: number, out: CamPose): void {
    let px: number, py: number, pz: number, lx = 0, ly = 2.6, lz = 0
    if (l < 0.31) {
      // ANALYZE — 270° orbit
      const u = l / 0.31
      const ang = Math.PI * 0.25 + u * 1.5 * Math.PI
      const r = 13.5 - 3 * u
      px = Math.cos(ang) * r; py = 3.4 + u * 0.6; pz = Math.sin(ang) * r
      ly = 2.4 + u * 0.8
    } else if (l < 0.62) {
      // MATCH — slow push with impact shakes (kept wide of the seal ring)
      const u = (l - 0.31) / 0.31
      const ang = Math.PI * 1.75 + u * 0.3 * Math.PI
      const r = 13 - 1.6 * u
      px = Math.cos(ang) * r; py = 5.6 + u * 0.7; pz = Math.sin(ang) * r
      ly = 3.6 + u * 0.5
      const shake = this.shakeAt(l)
      px += shake * Math.sin(l * 900); py += shake * Math.cos(l * 780) * 0.6
    } else {
      // DELIVER — crane up with the claw
      const u = (l - 0.62) / 0.38
      const ang = Math.PI * 2.05
      const r = 9.4
      px = Math.cos(ang) * r; py = 4.7 + u * 4.4; pz = Math.sin(ang) * r
      ly = 3.8 + u * 4.6
    }
    this.w(px, py, pz, out.pos)
    this.w(lx, ly, lz, out.look)
    out.fov = 45
    out.roll = l < 0.31 ? 0.016 * Math.sin((l / 0.31) * Math.PI) : 0
  }

  private shakeAt(l: number): number {
    let s = 0
    for (const st of STAMP_TIMES) {
      const d = (l - st) / 0.018
      if (d > 0 && d < 1) s = Math.max(s, (1 - d) * 0.16)
    }
    return s
  }

  update(dt: number, time: number, l: number): void {
    ;(this.floor as any).uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time

    // ANALYZE — scanner descends, layers ignite bottom-up
    const scanU = clamp(l / 0.31)
    this.scanRing.position.y = 7.6 - scanU * 6.4
    ;(this.scanRing.material as MeshBasicMaterial).opacity = l < 0.34 ? 0.55 + Math.sin(time * 7) * 0.25 : Math.max(0, 0.9 - (l - 0.34) * 12)
    this.layers.forEach((L, i) => {
      const on = clamp((scanU - (0.12 + i * 0.16)) / 0.1)
      const mat = L.disc.material as MeshBasicMaterial
      mat.opacity = on * (0.16 + 0.05 * Math.sin(time * 2.2 + i))
      L.disc.rotation.z = time * (0.1 + i * 0.03) * (i % 2 ? 1 : -1)
      L.label.fillOpacity = on * 0.9
      L.label.quaternion.copy(this.engine.camera.quaternion) // billboard — always readable
      L.disc.scale.setScalar(0.9 + on * 0.1)
    })

    // MATCH — seals slam in
    this.stamps.forEach((s, i) => {
      const st = STAMP_TIMES[i]
      const u = clamp((l - st) / 0.05)
      s.g.visible = u > 0 && l < 0.98
      if (u > 0) {
        const impact = 1 - Math.pow(1 - Math.min(u * 2.4, 1), 3)
        const ang = -0.5 + i * 0.85
        const r = 5.4 - impact * 1.55
        s.g.position.set(Math.cos(ang) * r, 2.4 + i * 1.15, Math.sin(ang) * r)
        s.g.lookAt(this.ox, s.g.position.y, 0)
        s.g.scale.setScalar(1.6 - impact * 0.6)
        if (!s.fired && u > 0.4) {
          s.fired = true
          this.engine.flash(0.14)
          bus.emit('sfx', 'stamp')
          const fu = (this.floor as any).uniforms
          fu.uRipple.value.set(Math.cos(ang) * 3.8, Math.sin(ang) * 3.8, time, 0.9)
        }
        if (u < 0.4) s.fired = false
      }
    })

    // DELIVER — claw descends, grips, lifts
    const del = clamp((l - 0.62) / 0.38)
    const descend = clamp(del / 0.45)
    const gripU = clamp((del - 0.45) / 0.2)
    const lift = clamp((del - 0.65) / 0.35)
    this.claw.group.position.y = 16 - descend * 11.83 + lift * 5.2
    this.claw.setGrip(gripU)
    const py = 0.55 + lift * 5.2
    this.protagonist.group.position.y = py
    this.protagonist.setIntensity(0.8 + del * 0.8 + Math.sin(time * 3) * 0.08)
    this.protagonist.update(time)
    this.protagonist.syncGradient()

    this.wrapText.rotation.y = time * 0.05
    ;(this.wrapText as any).fillOpacity = 0.05 + 0.03 * Math.sin(time * 0.8)

    // DOM process rail highlight
    if (!this.processEl) this.processEl = document.getElementById('blk-engine-process')
    if (this.processEl) {
      const step = l < 0.31 ? 0 : l < 0.62 ? 1 : 2
      this.processEl.querySelectorAll('.p-step').forEach((el, i) => el.classList.toggle('p-active', i === step))
    }
  }
}

const STAMP_TIMES = [0.36, 0.435, 0.51, 0.575]
const clamp = (x: number) => Math.min(1, Math.max(0, x))

export function addEngineBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'engine-kicker',
    range: [0.602, 0.668],
    className: 'light',
    style: { left: '6vw', top: '16vh', maxWidth: '400px' },
    html: `
      <div class="kicker" style="color:#78736a">${ENGINE.kicker}</div>
      <h2 style="font-size: clamp(26px, 2.8vw, 40px)">${ENGINE.h[0]} <span class="g" style="background:linear-gradient(100deg,#78736a,#f5f1e8);-webkit-background-clip:text;background-clip:text">${ENGINE.h[1]}</span></h2>
      <p class="lead" style="color:rgba(245,241,232,.66)">${ENGINE.lead}</p>
    `,
    parallax: 16,
  })
  blocks.add({
    id: 'engine-process',
    range: [0.602, 0.690],
    className: 'light',
    style: { right: '6vw', bottom: '12vh', maxWidth: '300px' },
    html: ENGINE.process.map((p, i) => `
      <div class="p-step" style="display:flex;gap:14px;align-items:baseline;padding:10px 0;border-bottom:1px solid rgba(245,241,232,.12)">
        <span style="font-family:var(--font-mono);font-size:10px;letter-spacing:.3em;opacity:.5">0${i + 1}</span>
        <span>
          <div class="p-k" style="font-family:var(--font-display);font-size:15px;letter-spacing:.06em">${p.k}</div>
          <div style="font-size:12px;opacity:.55;margin-top:2px">${p.d}</div>
        </span>
      </div>`).join(''),
  })
}
