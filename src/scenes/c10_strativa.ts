import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CylinderGeometry, ExtrudeGeometry,
  Group, Mesh, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial, TorusGeometry,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus } from '../core/Bus'
import { Protagonist } from '../actors/Protagonist'
import {
  chipTexture, getParticleTexture, gradientGlowMaterial, makeFloor, makeGlowSprite,
  makeGradientText, makeHazeCard, makeMist, makeOrbitRing, makeShadowCatcher, makeText,
  porcelain, sShape, C, FONT_MONO,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { CONTACT, STORY } from '../data/content'

/**
 * CH 10 · STRATIVA — the destination (91–100%).
 * The last domino lands as the first slab of the monogram. The S assembles,
 * the one who was found stands at its base, and the story hands the visitor
 * the pen: start the conversation. Hold. Fade. End.
 */
export class StrativaStation extends Station {
  private slabs: Mesh[] = []
  private mark = new Group()
  private protagonist!: Protagonist
  private rings: Group[] = []
  private words: Mesh[] = []
  private floor!: any
  private halo!: Mesh
  private confetti!: Points
  private confettiT = -1
  private assembled = false

  build(): void {
    this.floor = makeFloor(260, { grid: 0.16, cell: 2.4, circuit: 0.3, glow: C.violet }) as any
    this.group.add(this.floor)
    this.group.add(makeShadowCatcher(150, 0.14))

    // ——— plinth + spectrum ground ring ———
    const plinth = new Mesh(new CylinderGeometry(5.6, 6.2, 1.1, 64), porcelain({ color: 0xffffff, roughness: 0.22 }))
    plinth.position.set(0, 0.55, -6)
    plinth.castShadow = true
    this.group.add(plinth)
    const specRing = new Mesh(new TorusGeometry(6.7, 0.06, 8, 96), new MeshBasicMaterial({
      transparent: true, opacity: 0.65, fog: false, toneMapped: false, vertexColors: true,
    } as any))
    {
      const g = specRing.geometry
      const pos = g.attributes.position
      const cols = new Float32Array(pos.count * 3)
      for (let i = 0; i < pos.count; i++) {
        const ang = Math.atan2(pos.getY(i), pos.getX(i))
        const idx = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 9) % 9
        const col = C.spectrum[idx]
        cols[i * 3] = ((col >> 16) & 255) / 255
        cols[i * 3 + 1] = ((col >> 8) & 255) / 255
        cols[i * 3 + 2] = (col & 255) / 255
      }
      g.setAttribute('color', new BufferAttribute(cols, 3))
    }
    specRing.rotation.x = Math.PI / 2
    specRing.position.set(0, 0.06, -6)
    this.group.add(specRing)

    // ——— the monogram: three gradient-glass slabs assemble into the S ———
    const sGeo = new ExtrudeGeometry(sShape(), {
      depth: 0.16, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2, curveSegments: 14,
    })
    sGeo.center()
    for (let i = 0; i < 3; i++) {
      const mat = gradientGlowMaterial(C.indigo, C.violet, 0.95 + i * 0.1, false)
      mat.uniforms.uMinY.value = 1.5
      mat.uniforms.uMaxY.value = 12.5
      const slab = new Mesh(sGeo, mat)
      slab.scale.setScalar(11)
      slab.position.z = -0.5 * i
      ;(slab as any).userData = {
        from: { x: (i - 1) * 26, y: 16 + i * 6, rz: (i - 1) * 0.9 },
      }
      this.slabs.push(slab)
      this.mark.add(slab)
    }
    this.mark.position.set(0, 7.1, -6.8)
    this.group.add(this.mark)
    this.halo = makeGlowSprite(26, 'rgba(196,181,253,0.5)', 'rgba(139,92,246,0.22)', 'rgba(139,92,246,0)')
    this.halo.position.set(0, 7.4, -8.5)
    this.group.add(this.halo)

    // ——— the one — small, certain, at the base of everything ———
    this.protagonist = new Protagonist(1.35)
    this.protagonist.group.position.set(2.4, 1.1, -4.4)
    this.group.add(this.protagonist.group)

    // ——— STRATEGY · TALENT · TECHNOLOGY chips + the aligned line ———
    STORY.strativa.lines.slice(0, 3).forEach((w, i) => {
      const chip = new Mesh(new PlaneGeometry(3.3, 0.9), new MeshBasicMaterial({
        map: chipTexture(w.replace('.', ''), '#4f46e5', '#8b5cf6'), transparent: true,
        fog: false, toneMapped: false, depthWrite: false, opacity: 0,
      } as any))
      chip.position.set((i - 1) * 5.2 - 2.2, 3.4, -0.5 - Math.abs(i - 1))
      chip.renderOrder = 4
      this.words.push(chip)
      this.group.add(chip)
    })
    const aligned = makeGradientText(STORY.strativa.lines[3], { size: 1.5 })
    aligned.position.set(0, 14.6, -16)
    aligned.curveRadius = 20
    this.group.add(aligned)

    // ——— success confetti (spectrum burst — the final earned-color echo) ———
    const N = 220
    const cg = new BufferGeometry()
    const cpos = new Float32Array(N * 3)
    const cvel = new Float32Array(N * 3)
    const ccol = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      cpos[i * 3] = 0; cpos[i * 3 + 1] = 3.2; cpos[i * 3 + 2] = -6
      const a = Math.random() * Math.PI * 2
      const v = 1.5 + Math.random() * 3
      cvel[i * 3] = Math.cos(a) * v
      cvel[i * 3 + 1] = 2.5 + Math.random() * 3
      cvel[i * 3 + 2] = Math.sin(a) * v
      const col = C.spectrum[i % 9]
      ccol[i * 3] = ((col >> 16) & 255) / 255
      ccol[i * 3 + 1] = ((col >> 8) & 255) / 255
      ccol[i * 3 + 2] = (col & 255) / 255
    }
    cg.setAttribute('position', new BufferAttribute(cpos, 3))
    ;(cg as any).userData = { vel: cvel, base: cpos.slice() }
    cg.setAttribute('color', new BufferAttribute(ccol, 3))
    this.confetti = new Points(cg, new PointsMaterial({
      size: 0.14, vertexColors: true, transparent: true, opacity: 0, depthWrite: false,
      map: getParticleTexture(),
    }))
    this.group.add(this.confetti)
    bus.on('contact-success', () => { this.confettiT = 0 })

    // garnish + atmosphere
    for (const r of [9.5, 12]) {
      const ring = makeOrbitRing(r, 5, 0.48, 0.07)
      ring.position.set(0, 7, -6)
      this.rings.push(ring)
      this.group.add(ring)
    }
    const roomLabel = makeText('THE DESTINATION', {
      size: 0.4, color: C.ink, font: FONT_MONO, letterSpacing: 0.4, opacity: 0.5,
    })
    roomLabel.position.set(0, 0.9, 6.5)
    this.group.add(roomLabel)
    const haze = makeHazeCard(0xe9e2f6, 180, 52, 0.55)
    haze.position.set(0, 10, -50)
    this.group.add(haze)
    const mist = makeMist(120, 0xf6f2fa, 0.22)
    ;(this as any).mist = mist
    this.group.add(mist)
  }

  camera(l: number, out: CamPose): void {
    if (l < 0.5) {
      // arrive from the run — rise from floor level to the hero frame
      const u = l / 0.5
      const e = u * u * (3 - 2 * u)
      this.w(-13 + 6.5 * e, 2.2 + 3.4 * e, 16 - 3.5 * e, out.pos)
      this.w(0, 3.5 + 3 * e, -6, out.look)
      out.fov = 47 - 2 * e
      out.roll = 0.014 * (1 - e)
    } else {
      // hold — the world slows to a stop; the mark drifts left as the form arrives
      const u = (l - 0.5) / 0.5
      const e = u * u * (3 - 2 * u)
      this.w(-6.5 - 1.5 * e, 5.6, 12.5 + 1 * e, out.pos)
      this.w(0.5 + 2.6 * e, 6.3, -6, out.look)
      out.fov = 45
    }
  }

  update(dt: number, time: number, l: number): void {
    this.floor.uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time

    // slabs assemble 0→0.42, then breathe as one mark
    this.slabs.forEach((s, i) => {
      const u = smooth(0.02 + i * 0.09, 0.3 + i * 0.09, l)
      const ud = (s as any).userData.from
      const e = 1 - Math.pow(1 - u, 3)
      s.position.x = ud.x * (1 - e)
      s.position.y = (ud.y - 0) * (1 - e)
      s.position.z = -0.5 * i
      s.rotation.z = ud.rz * (1 - e)
      const m = s.material as any
      m.uniforms.uMinY.value = 1.5
      m.uniforms.uMaxY.value = 12.5
    })
    const done = smooth(0.44, 0.5, l)
    if (done > 0.5 && !this.assembled) {
      this.assembled = true
      this.engine.flash(0.35)
      this.floor.uniforms.uRipple.value.set(0, -6, time, 1.0)
      bus.emit('sfx', 'solve')
    }
    if (done < 0.2) this.assembled = false
    this.mark.position.y = 7.1 + Math.sin(time * 0.6) * 0.1 * done
    this.mark.rotation.y = Math.sin(time * 0.24) * 0.05 * done

    const hm = this.halo.material as MeshBasicMaterial
    hm.opacity = done * (0.55 + Math.sin(time * 1.4) * 0.1)
    this.halo.quaternion.copy(this.engine.camera.quaternion)

    // chips rise with the assembly
    this.words.forEach((w, i) => {
      const on = smooth(0.3 + i * 0.07, 0.44 + i * 0.07, l)
      ;(w.material as MeshBasicMaterial).opacity = on * 0.95
      w.position.y = 3.4 + Math.sin(time * 0.9 + i * 2.1) * 0.1
      w.position.x = ((i - 1) * 5.2 - 2.2)
      w.quaternion.copy(this.engine.camera.quaternion)
    })

    this.protagonist.setIntensity(0.9 + done * 0.4 + Math.sin(time * 2) * 0.08)
    this.protagonist.update(time)
    this.protagonist.syncGradient()

    for (const r of this.rings) r.rotation.z += dt * (r as any).userData.spin

    // confetti sim (contact success)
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

const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

export function addStrativaBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'strativa-kicker',
    range: [0.915, 0.952],
    style: { left: '6vw', top: '18vh', maxWidth: '430px' },
    html: `
      <div class="kicker">10 · ${STORY.strativa.kicker}</div>
      <h2 style="font-size: clamp(28px, 3vw, 44px)">STRATEGY. TALENT.<br>TECHNOLOGY. <span class="g">ALIGNED.</span></h2>
      <p class="lead">${STORY.strativa.lead}</p>
    `,
  })
  blocks.add({
    id: 'contact',
    range: [0.955, 1.01],
    className: 'contact-block',
    style: { right: '7vw', top: '50%', transform: 'translateY(-50%)', maxWidth: '460px' },
    html: `
      <div class="kicker">LET'S BUILD TOGETHER</div>
      <h2 style="font-size: clamp(24px, 2.4vw, 34px)">${CONTACT.h[0]} <span class="g">${CONTACT.h[1]}</span></h2>
      <p class="lead" style="margin-top:12px">${CONTACT.lead}</p>
      <form id="contact-form" novalidate>
        <div class="field"><label for="cf-name">Name</label><input id="cf-name" required type="text" autocomplete="name" /></div>
        <div class="field"><label for="cf-email">Email</label><input id="cf-email" required type="email" autocomplete="email" /></div>
        <div class="field"><label for="cf-need">What do you need?</label>
          <select id="cf-need"><option>Staffing</option><option>Project delivery</option><option>Consulting</option></select>
        </div>
        <div class="field"><label for="cf-msg">Message</label><textarea id="cf-msg" rows="3"></textarea></div>
        <button class="btn primary" type="submit">${CONTACT.cta} <span class="arr">→</span></button>
        <button class="btn ghost" type="button" id="open-careers" style="margin-left:10px">${CONTACT.careers} →</button>
      </form>
      <div class="form-ok" id="contact-ok" hidden>
        <div class="ok-mark">✦</div>
        <h3>The search is over.</h3>
        <p>We'll reach out within one business day. Welcome to certainty.</p>
      </div>
    `,
    onToggle: (on) => {
      if (!on) return
      const form = document.getElementById('contact-form') as HTMLFormElement
      if (form && !(form as any)._wired) {
        ;(form as any)._wired = true
        form.addEventListener('submit', (e) => {
          e.preventDefault()
          const name = document.getElementById('cf-name') as HTMLInputElement
          const email = document.getElementById('cf-email') as HTMLInputElement
          if (!name.value.trim() || !email.checkValidity()) {
            name.value.trim() ? email.focus() : name.focus()
            return
          }
          form.hidden = true
          document.getElementById('contact-ok')!.hidden = false
          bus.emit('contact-success')
          bus.emit('sfx', 'success')
        })
        document.getElementById('open-careers')!.addEventListener('click', () => bus.emit('panel', 'careers'))
      }
    },
  })
}
