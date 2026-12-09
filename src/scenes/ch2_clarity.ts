import {
  AdditiveBlending, CylinderGeometry, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion,
  TorusGeometry, Vector3,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus } from '../core/Bus'
import { state } from '../core/Bus'
import {
  C, chipTexture, dashedRingTexture, makeContactShadow, makeFloor, makeGlowSprite,
  makeGradientText, makeHazeCard, makeMist, makeShadowCatcher, makeText, porcelain,
} from '../materials/Palette'
import { Crowd } from '../actors/Crowd'
import { Magnifier } from '../actors/Magnifier'
import { Protagonist } from '../actors/Protagonist'
import { Blocks } from '../ui/Blocks'
import { STORY } from '../data/content'

/**
 * CHAPTER 2 · CLARITY — the magnifying glass (11.5 – 20%).
 * We arrive INSIDE the telescope's view: the same circular chrome ring, now a
 * magnifier floating over a porcelain crowd. One figure glows under the glass.
 * Candidate. Skills. Experience. Potential — the details become visible.
 * At the end the camera dives into the glowing one; its light expands and
 * becomes chapter 3's compass. No cuts — only light.
 */
export class ClarityStation extends Station {
  private floor!: ReturnType<typeof makeFloor>
  private crowd!: Crowd
  private magnifier!: Magnifier
  private protagonist!: Protagonist
  private chips: Mesh[] = []
  private focusRing!: Mesh
  private puckRing!: Mesh
  private heroGlow!: Mesh
  private t1!: any
  private t2!: any
  private mist!: Mesh
  private focused = false

  build(): void {
    this.floor = makeFloor(300, { grid: 0.045, cell: 2.2, glow: C.violet })
    this.group.add(this.floor, makeShadowCatcher(90, 0.12))

    // ——— the crowd of sameness — and the one who is different ———
    const count = Math.min(1500, Math.floor(this.engine.q.crowdCount * 0.34))
    this.crowd = new Crowd(count, 62, 3.6, 7)
    this.group.add(this.crowd.group)

    const puck = new Mesh(new CylinderGeometry(1.5, 1.7, 0.34, 40), porcelain({ color: 0xffffff, roughness: 0.22 }))
    puck.position.y = 0.17
    puck.castShadow = true
    this.puckRing = new Mesh(new TorusGeometry(1.72, 0.035, 10, 64),
      new MeshBasicMaterial({ color: C.violet, transparent: true, opacity: 1, fog: false } as any))
    this.puckRing.rotation.x = Math.PI / 2
    this.puckRing.position.y = 0.1
    this.group.add(puck, this.puckRing, makeContactShadow(2.6, 0.3))

    this.protagonist = new Protagonist(1.5)
    this.protagonist.group.position.y = 0.34
    this.group.add(this.protagonist.group)
    this.protagonist.syncGradient()

    // hero glow — grows until it swallows the frame (the portal to chapter 3)
    this.heroGlow = makeGlowSprite(4.5, 'rgba(233,225,255,0.98)', 'rgba(167,139,250,0.6)')
    this.heroGlow.position.set(0, 1.5, 0)
    this.group.add(this.heroGlow)

    // ——— the magnifier — chapter 1's lens ring, reborn ———
    // its glass stays face-on to the camera so the visitor looks THROUGH it
    this.magnifier = new Magnifier(2.0)
    this.magnifier.group.position.set(1.2, 2.5, 1.2)
    this.group.add(this.magnifier.group)

    // dashed focus circle on the floor — target acquired
    this.focusRing = new Mesh(new PlaneGeometry(7.4, 7.4), new MeshBasicMaterial({
      map: dashedRingTexture(), transparent: true, opacity: 0.85, depthWrite: false,
      blending: AdditiveBlending, fog: false, toneMapped: false,
    } as any))
    this.focusRing.rotation.x = -Math.PI / 2
    this.focusRing.position.y = 0.04
    this.group.add(this.focusRing)

    // ——— the facets: CANDIDATE · SKILLS · EXPERIENCE · POTENTIAL ———
    const chipSpots: Array<[number, number, number]> = [
      [-6.2, 2.7, 0.5], [6.4, 3.4, -2.4], [-3.8, 4.2, -4.6], [3.2, 2.4, -6.2],
    ]
    STORY.clarity.facets.forEach((label, i) => {
      const chip = new Mesh(new PlaneGeometry(2.0, 0.58), new MeshBasicMaterial({
        map: chipTexture(label), transparent: true, depthWrite: false, fog: false, toneMapped: false,
      } as any))
      chip.position.set(...chipSpots[i])
      ;(chip as any).userData = { y: chipSpots[i][1], phase: i * 1.7 }
      this.chips.push(chip)
      this.group.add(chip)
    })

    // ——— story typography ———
    this.t1 = makeText(STORY.clarity.lines[0], { size: 1.7, color: C.ink, opacity: 0 })
    this.t1.curveRadius = 24
    this.t1.position.set(-5, 6.4, -14)
    this.t1.rotation.y = 0.5
    this.t2 = makeGradientText(STORY.clarity.lines[1], { size: 1.1, opacity: 0 }, C.indigo, 0xc026d3)
    this.t2.curveRadius = 24
    this.t2.position.set(-5, 5.15, -14)
    this.t2.rotation.y = 0.5
    this.group.add(this.t1, this.t2)

    const hz = makeHazeCard(0xe2e4f4, 200, 62, 0.5)
    hz.position.set(0, 10, -70)
    this.mist = makeMist(130, 0xffffff, 0.16)
    this.group.add(hz, this.mist)
  }

  camera(l: number, out: CamPose): void {
    if (l < 0.15) {
      // we materialise INSIDE the glass — looking down at the one who glows
      const u = ss(l / 0.15)
      out.pos.set(
        this.ox + lerp(0.7, 4.7, u),
        lerp(7.0, 4.6, u),
        lerp(2.4, 8.4, u),
      )
      out.look.set(this.ox, lerp(1.0, 1.6, u), 0)
      out.fov = lerp(36, 44, u)
    } else if (l < 0.8) {
      // the inspection — a slow reverent arc around the tableau
      const u = ss((l - 0.15) / 0.65)
      const a = 0.5 + u * 0.72
      const r = 10.6 - u * 2.0
      out.pos.set(this.ox + Math.sin(a) * r, 4.3 - u * 1.0, Math.cos(a) * r)
      out.look.set(this.ox, 2.1, 0)
      out.fov = 44
      out.roll = 0.006
    } else {
      // dive into the light — the point expands and becomes the compass
      const u = ss((l - 0.8) / 0.2)
      out.pos.set(
        this.ox + lerp(8.6 * Math.sin(1.22), 0.5, u),
        lerp(3.3, 1.9, u),
        lerp(8.6 * Math.cos(1.22), 1.5, u),
      )
      out.look.set(this.ox, lerp(1.7, 1.4, u), 0)
      out.fov = 44 - u * 11
      out.roll = 0.006 + u * 0.015
    }
  }

  update(dt: number, time: number, l: number): void {
    ;(this.floor as any).uniforms.uTime.value = time
    ;(this.mist as any).uniforms.uTime.value = time

    // magnifier drifts with the visitor's cursor — YOU hold the glass —
    // while its glass plane stays turned toward the camera (look THROUGH it)
    const px = state.pointer.x * 0.9
    const pz = -state.pointer.y * 0.6
    const mg = this.magnifier.group
    mg.position.x += (1.2 + px - mg.position.x) * Math.min(1, dt * 3)
    mg.position.z += (1.2 + pz - mg.position.z) * Math.min(1, dt * 3)
    mg.position.y = 2.5 + Math.sin(time * 0.8) * 0.08
    _toCam.copy(this.engine.camera.position).sub(_wp.set(this.ox + mg.position.x, mg.position.y, mg.position.z)).normalize()
    _q1.setFromUnitVectors(_up, _toCam)
    mg.quaternion.slerp(_q1, Math.min(1, dt * 4))
    this.crowd.setLens(this.ox + mg.position.x * 0.4, mg.position.z * 0.4, 4.2)
    this.crowd.update(time, 1)

    // the one under the glass — light breathing, chips orbiting
    this.protagonist.update(time)
    this.protagonist.setIntensity(1.0 + Math.sin(time * 1.6) * 0.12)
    this.focusRing.rotation.z += dt * 0.12

    for (const chip of this.chips) {
      const ud = (chip as any).userData
      chip.position.y = ud.y + Math.sin(time * 0.9 + ud.phase) * 0.12
      chip.quaternion.copy(this.engine.camera.quaternion)
    }
    // chips fade in as the camera settles, out as we dive
    const chipOn = ss(clamp((l - 0.16) / 0.1)) * (1 - ss(clamp((l - 0.78) / 0.12)))
    for (const chip of this.chips) (chip.material as MeshBasicMaterial).opacity = chipOn

    // "found" chime once the inspection begins
    if (l > 0.2 && !this.focused) {
      this.focused = true
      bus.emit('sfx', 'found')
    }
    if (l < 0.1) this.focused = false

    // typography
    const out1 = 1 - ss(clamp((l - 0.78) / 0.14))
    this.t1.fillOpacity = ss(clamp((l - 0.12) / 0.1)) * out1
    this.t2.fillOpacity = ss(clamp((l - 0.22) / 0.1)) * out1

    // ——— the glow that carries us across both station seams ———
    const dive = ss(clamp((l - 0.8) / 0.2))
    // the violet puck ring must not streak across the lens during the close fly-by
    ;(this.puckRing.material as MeshBasicMaterial).opacity = 1 - dive
    const arrive = 1 - ss(clamp(l / 0.1))            // still hot from the telescope lens
    this.heroGlow.scale.setScalar(1 + arrive * 3.2 + dive * 9.5 + Math.sin(time * 1.8) * 0.05)
    ;(this.heroGlow.material as MeshBasicMaterial).opacity = 0.28 + Math.max(arrive, dive) * 0.72
    this.heroGlow.quaternion.copy(this.engine.camera.quaternion)
    if (l < 0.045) this.engine.flash(0.55)   // held whiteout across the seam from chapter 1
    if (l > 0.955) this.engine.flash(0.62)   // held whiteout into chapter 3
  }
}

const _toCam = new Vector3()
const _wp = new Vector3()
const _up = new Vector3(0, 1, 0)
const _q1 = new Quaternion()
const clamp = (x: number) => Math.min(1, Math.max(0, x))
const ss = (x: number) => x * x * (3 - 2 * x)
const lerp = (a: number, b: number, u: number) => a + (b - a) * u

export function addClarityBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'clarity',
    range: [0.128, 0.186],
    style: { left: '6vw', top: '16vh', maxWidth: '420px' },
    parallax: 12,
    html: `
      <div class="kicker">02 · CLARITY — ${STORY.clarity.kicker}</div>
      <p class="lead" style="margin-top:0">${STORY.clarity.lead}</p>`,
  })
  blocks.add({
    id: 'clarity-side',
    range: [0.13, 0.186],
    style: { right: '6vw', bottom: '14vh', textAlign: 'right' },
    html: `
      <div style="font-family:var(--font-mono);font-size:11px;letter-spacing:0.26em;line-height:2.2;opacity:0.62">
        ${STORY.clarity.side.join('<br>')}
      </div>`,
  })
}
