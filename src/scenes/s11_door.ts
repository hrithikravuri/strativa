import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry,
  ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, Path, PlaneGeometry, Points,
  PointsMaterial, Shape, TorusGeometry,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus } from '../core/Bus'
import { Protagonist } from '../actors/Protagonist'
import {
  chrome, makeContactShadow, makeFloor, makeHazeCard, makeHeatPool, makeMist,
  makeShadowCatcher, makeText, porcelain, C, HEAT,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { CONTACT, CAREERS } from '../data/content'

/**
 * S11 · THE DOOR — "Careers & Contact" (93–100%). ENDING.
 * Key slides in, turns, camera passes THROUGH the keyhole into the contact room.
 */
export class DoorStation extends Station {
  private key = new Group()
  private ring!: Mesh
  private protagonist!: Protagonist
  private confetti!: Points
  private confettiT = -1
  private turned = false

  build(): void {
    const floor = makeFloor(240, { grid: 0.14, cell: 2.4, glow: C.smoke })
    this.group.add(floor)

    // ——— the gate wall with a keyhole aperture ———
    const wall = new Shape()
    wall.moveTo(-30, 0); wall.lineTo(30, 0); wall.lineTo(30, 20); wall.lineTo(-30, 20); wall.closePath()
    const hole = new Path()
    // circle + trapezoid keyhole centered x=0, circle center y 5.4 r 2.0
    const cx = 0, cy = 5.4, r = 2.0
    for (let a = 0; a <= 32; a++) {
      const t = 0.6 + (a / 32) * (Math.PI * 2 - 1.2)
      const px = cx + Math.cos(t + Math.PI / 2) * r
      const py = cy + Math.sin(t + Math.PI / 2) * r
      if (a === 0) hole.moveTo(px, py)
      else hole.lineTo(px, py)
    }
    hole.lineTo(1.05, 1.4)
    hole.lineTo(-1.05, 1.4)
    hole.closePath()
    wall.holes.push(hole)
    // the gate is 60 units wide — the single largest surface in the site. Ash: it has to be
    // the dark the keyhole is cut OUT of, or the one lit ring has nothing to read against.
    const wallMesh = new Mesh(
      new ExtrudeGeometry(wall, { depth: 1.4, bevelEnabled: false }),
      porcelain({ color: C.ash, roughness: 0.5 }),
    )
    wallMesh.position.set(0, 0, -0.7)
    this.group.add(wallMesh)

    // the lit keyhole — the way through, and the last sodium in the story
    this.ring = new Mesh(new TorusGeometry(2.35, 0.11, 12, 64), new MeshBasicMaterial({
      color: C.sodium, transparent: true, opacity: 0.85, fog: false, toneMapped: false,
      blending: AdditiveBlending,
    } as any))
    this.ring.position.set(0, 5.4, 0.75)
    this.group.add(this.ring)

    // dark aperture backing: the keyhole must read as a HOLE until we pass through, so it
    // sits at carbon — below the ash wall, which the grade resolves to true black
    const aperture = new Mesh(new PlaneGeometry(6.5, 9), new MeshBasicMaterial({
      color: C.carbon, fog: false,
    } as any))
    aperture.position.set(0, 5, -2.2)
    ;(this as any).aperture = aperture
    this.group.add(aperture)

    // ——— the S key (origin at head; shaft extends -z toward the keyhole) ———
    const m = chrome()
    const shaft = new Mesh(new CylinderGeometry(0.42, 0.42, 7.5, 20), m)
    shaft.rotation.x = Math.PI / 2
    shaft.position.z = -3.75
    const head = new Mesh(new TorusGeometry(1.7, 0.5, 14, 40), m)
    // the key is chrome and bone; the LOCK is the thing that glows
    const sMark = makeText('S', { size: 1.7, color: C.bone })
    sMark.position.set(0, 0, 0.56)
    const tooth1 = new Mesh(new BoxGeometry(0.34, 1.3, 0.9), m)
    tooth1.position.set(0, -1.0, -6.6)
    const tooth2 = new Mesh(new BoxGeometry(0.34, 0.9, 0.7), m)
    tooth2.position.set(0, -0.8, -5.4)
    this.key.add(shaft, head, sMark, tooth1, tooth2)
    this.key.position.set(0, 5.4, 19)
    this.key.children.forEach((ch) => { ch.castShadow = true })
    this.group.add(this.key)

    // V2 — grounding & atmosphere
    this.group.add(makeShadowCatcher(140, 0.14))
    // the room beyond is warm (it is where the story lands), the approach is not
    const roomHaze = makeHazeCard(C.slate, 90, 40, 0.248)
    roomHaze.position.set(2, 6, -34)
    this.group.add(roomHaze)
    const approachHaze = makeHazeCard(C.slate, 140, 50, 0.198)
    approachHaze.position.set(0, 9, -6)
    approachHaze.visible = true
    ;(this as any).approachHaze = approachHaze
    this.group.add(approachHaze)
    const mist = makeMist(120, C.slate, 0.2)
    ;(this as any).mist = mist
    this.group.add(mist)

    // ——— the room beyond (z < 0) — V2: a spotlight finale, not a leftover corner ———
    this.protagonist = new Protagonist(1.9)
    this.protagonist.group.position.set(2.6, 0.9, -15)
    const plinth = new Mesh(new CylinderGeometry(1.3, 1.5, 0.9, 32), porcelain({ color: C.smoke, roughness: 0.35 }))
    plinth.position.set(2.6, 0.45, -15)
    plinth.castShadow = true
    const plinthShadow = makeContactShadow(2.6, 0.24)
    plinthShadow.position.set(2.6, 0.02, -15)
    this.group.add(plinthShadow)
    // …and its counterpart, because the figure on the plinth is an EMITTER: on carbon a
    // shadow cannot ground something that burns, only its own spilt light can
    const heat = makeHeatPool(3.2, 0.42)
    heat.position.set(2.6, 0.03, -15)
    this.group.add(heat)
    // volumetric spotlight cone
    const cone = new Mesh(
      new CylinderGeometry(0.7, 3.2, 11, 32, 1, true),
      new MeshBasicMaterial({
        color: C.bone, transparent: true, opacity: 0.09, blending: AdditiveBlending,
        side: 2, depthWrite: false, fog: false,
      } as any),
    )
    cone.position.set(2.6, 6.6, -15)
    this.group.add(cone)
    // quiet payoff: a thin ring of the nine beams around the pedestal — the spectrum was
    // earned two chapters ago, so the ending is allowed to remember it
    const spectrumRing = new Mesh(new TorusGeometry(2.1, 0.045, 8, 72), new MeshBasicMaterial({
      transparent: true, opacity: 0.6, fog: false, toneMapped: false, vertexColors: true,
    } as any))
    {
      const g = spectrumRing.geometry
      const pos = g.attributes.position
      const cols = new Float32Array(pos.count * 3)
      for (let i = 0; i < pos.count; i++) {
        const ang = Math.atan2(pos.getY(i), pos.getX(i))
        const idx = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 9) % 9
        const col = HEAT[idx]
        // vertex colours are LINEAR in three's working space — sRGB bytes must be
        // converted, or every heat stop renders too bright and washed out.
        const s2l = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))
        cols[i * 3] = s2l(((col >> 16) & 255) / 255)
        cols[i * 3 + 1] = s2l(((col >> 8) & 255) / 255)
        cols[i * 3 + 2] = s2l((col & 255) / 255)
      }
      g.setAttribute('color', new BufferAttribute(cols, 3))
    }
    spectrumRing.rotation.x = Math.PI / 2
    spectrumRing.position.set(2.6, 0.06, -15)
    this.group.add(spectrumRing)
    const roomType = makeText('THE RIGHT ONE.', { size: 0.62, color: C.bone, opacity: 0.75, letterSpacing: 0.24 })
    roomType.position.set(2.6, 5.4, -19)
    this.group.add(this.protagonist.group, plinth, roomType)

    // success confetti (heat-ramp burst — the final earned-colour echo)
    const N = 220
    const cg = new BufferGeometry()
    const cpos = new Float32Array(N * 3)
    const cvel = new Float32Array(N * 3)
    const ccol = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      cpos[i * 3] = 2.6; cpos[i * 3 + 1] = 2.2; cpos[i * 3 + 2] = -15
      const a = Math.random() * Math.PI * 2
      const v = 1.5 + Math.random() * 3
      cvel[i * 3] = Math.cos(a) * v
      cvel[i * 3 + 1] = 2.5 + Math.random() * 3
      cvel[i * 3 + 2] = Math.sin(a) * v
      const col = HEAT[i % 9]
      ccol[i * 3] = ((col >> 16) & 255) / 255
      ccol[i * 3 + 1] = ((col >> 8) & 255) / 255
      ccol[i * 3 + 2] = (col & 255) / 255
    }
    cg.setAttribute('position', new BufferAttribute(cpos, 3))
    ;(cg as any).userData = { vel: cvel, base: cpos.slice() }
    cg.setAttribute('color', new BufferAttribute(ccol, 3))
    this.confetti = new Points(cg, new PointsMaterial({
      size: 0.14, vertexColors: true, transparent: true, opacity: 0, depthWrite: false,
    }))
    this.group.add(this.confetti)

    bus.on('contact-success', () => { this.confettiT = 0 })
  }

  camera(l: number, out: CamPose): void {
    if (l < 0.42) {
      // A — side approach: key + glowing keyhole in a 3/4 view
      const u = l / 0.42
      const e = u * u * (3 - 2 * u)
      this.w(-11.5 + e * 8, 7.2 - e * 1.6, 25 - e * 11, out.pos)
      this.w(0, 5.2, 4 - e * 2, out.look)
      out.fov = 45
    } else if (l < 0.62) {
      // B — align to the axis & pass THROUGH the keyhole
      const u = (l - 0.42) / 0.2
      const e = u * u * (3 - 2 * u)
      this.w((1 - e) * -2, 5.4, 10 - e * 17, out.pos) // z 10 → -7
      this.w(0, 5.4 - e * 3.4, -12, out.look)
      out.fov = 45 + e * 8
    } else {
      // C — settle in the contact room
      const u = (l - 0.62) / 0.38
      const e = u * u * (3 - 2 * u)
      this.w(-1.5 + e * 0.5, 3.6 - e * 0.8, -7 - e * 3.5, out.pos)
      this.w(2.6, 1.7, -15, out.look)
      out.fov = 53 - e * 9
    }
  }

  update(dt: number, time: number, l: number): void {
    ;(this as any).mist.uniforms.uTime.value = time
    ;((this as any).approachHaze as Mesh).visible = l < 0.6
    // aperture fades away as we pass through into the room
    const ap = (this as any).aperture as Mesh
    ap.visible = l < 0.56
    ;(ap.material as MeshBasicMaterial).opacity = 1 - clamp((l - 0.45) / 0.1)
    ;(ap.material as MeshBasicMaterial).transparent = true
    // key slides in (0–0.3), turns (0.3–0.45)
    const slide = clamp(l / 0.3)
    const turn = clamp((l - 0.3) / 0.15)
    this.key.position.z = 19 - easeInOut(slide) * 11.6 // teeth reach the wall
    this.key.rotation.z = -turn * Math.PI / 2
    this.key.visible = l < 0.55

    if (turn > 0.9 && !this.turned) {
      this.turned = true
      this.engine.flash(0.5)
      this.engine.aberrate(0.6)
      bus.emit('sfx', 'key')
    }
    if (turn < 0.4) this.turned = false

    // ring glows once turned; portal whiteout at crossing
    ;(this.ring.material as MeshBasicMaterial).opacity = 0.7 + turn * 0.3 + Math.sin(time * 3) * 0.08
    this.ring.scale.setScalar(1 + turn * 0.06)
    const camZ = this.engine.camera.position.z
    const near = Math.exp(-Math.abs(camZ - this.ox * 0) / 1.4) // wall at local z=0
    // note: camera.position is world; wall world z = 0 (station z), x offset irrelevant
    if (l > 0.3 && l < 0.62 && Math.abs(camZ) < 1.6) this.engine.flash(0.75)

    this.protagonist.setIntensity(0.9 + Math.sin(time * 2) * 0.1)
    this.protagonist.update(time)
    this.protagonist.syncGradient()

    // confetti sim
    if (this.confettiT >= 0) {
      this.confettiT += dt
      const g = this.confetti.geometry as BufferGeometry
      const pos = g.attributes.position as BufferAttribute
      const { vel, base } = (g as any).userData
      const t = this.confettiT
      for (let i = 0; i < pos.count; i++) {
        pos.setXYZ(
          i,
          base[i * 3] + vel[i * 3] * t,
          base[i * 3 + 1] + vel[i * 3 + 1] * t - 4.2 * t * t,
          base[i * 3 + 2] + vel[i * 3 + 2] * t,
        )
      }
      pos.needsUpdate = true
      ;(this.confetti.material as PointsMaterial).opacity = Math.max(0, 1 - t / 2.4)
      if (t > 2.6) this.confettiT = -1
    }
  }
}

const clamp = (x: number) => Math.min(1, Math.max(0, x))
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)

export function addDoorBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'key-approach',
    range: [0.936, 0.960],
    style: { left: '6vw', top: '20vh', maxWidth: '440px' },
    html: `
      <div class="kicker">11 · THE DOOR</div>
      <h2 style="font-size: clamp(28px, 3vw, 44px)">${CONTACT.h[0]}<br><span class="g">${CONTACT.h[1]}</span> ${CONTACT.h[2]}</h2>
      <p class="lead">${CAREERS.lead}</p>
      <div class="cta-row">
        <button class="btn ghost" data-panel="careers">${CAREERS.gate} <span class="arr">→</span></button>
      </div>
    `,
  })
  // careers panel gate
  document.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('[data-panel]') as HTMLElement | null
    if (b) bus.emit('panel', b.dataset.panel)
  })
  blocks.add({
    id: 'contact',
    range: [0.962, 1.01],
    className: 'contact-block',
    style: { right: '7vw', top: '50%', transform: 'translateY(-50%)', maxWidth: '460px' },
    html: `
      <div class="kicker">LET'S BUILD TOGETHER</div>
      <h2 style="font-size: clamp(24px, 2.4vw, 34px)">START THE <span class="g">CONVERSATION.</span></h2>
      <p class="lead" style="margin-top:12px">${CONTACT.lead}</p>
      <form id="contact-form" novalidate>
        <div class="field"><label for="cf-name">Name</label><input id="cf-name" required type="text" autocomplete="name" /></div>
        <div class="field"><label for="cf-email">Email</label><input id="cf-email" required type="email" autocomplete="email" /></div>
        <div class="field"><label for="cf-need">What do you need?</label>
          <select id="cf-need">${CONTACT.needs.map((n) => `<option>${n}</option>`).join('')}</select>
        </div>
        <div class="field"><label for="cf-msg">Message</label><textarea id="cf-msg" rows="3"></textarea></div>
        <button class="btn primary" type="submit">${CONTACT.cta} <span class="arr">→</span></button>
      </form>
      <div class="form-ok" id="contact-ok" hidden>
        <div class="ok-mark">✦</div>
        <h3>${CONTACT.success.h}</h3>
        <p>${CONTACT.success.p}</p>
      </div>
    `,
    onToggle: (on) => {
      if (!on) return
      const form = document.getElementById('contact-form') as HTMLFormElement
      if (form && !(form as any)._wired) {
        ;(form as any)._wired = true
        form.addEventListener('submit', (e) => {
          e.preventDefault()
          const name = (document.getElementById('cf-name') as HTMLInputElement)
          const email = (document.getElementById('cf-email') as HTMLInputElement)
          if (!name.value.trim() || !email.checkValidity()) {
            name.value.trim() ? email.focus() : name.focus()
            return
          }
          form.hidden = true
          document.getElementById('contact-ok')!.hidden = false
          bus.emit('contact-success')
          bus.emit('sfx', 'success')
        })
      }
    },
  })
}
