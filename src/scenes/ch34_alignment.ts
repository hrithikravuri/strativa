import {
  AdditiveBlending, BoxGeometry, CanvasTexture, CylinderGeometry, ExtrudeGeometry, Group,
  Mesh, MeshBasicMaterial, MeshPhysicalMaterial, OctahedronGeometry, PlaneGeometry,
  PointLight, Shape, SphereGeometry, TorusGeometry,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { bus } from '../core/Bus'
import {
  C, FONT_MONO, chrome, dialTexture, gradientGlowMaterial, inkMat, makeContactShadow,
  makeFloor, makeGlowSprite, makeGradientText, makeHazeCard, makeMist, makeShadowCatcher,
  makeText, porcelain, violetGlass,
} from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { STORY } from '../data/content'

const DOOR_Z = -30

/**
 * CHAPTERS 3+4 · ALIGNMENT → CONNECTION (20 – 40%).
 * The expanding point of light condenses into a monumental compass. The needle
 * searches… aligns north. Stillness. Then the needle LIFTS, stretches, and its
 * geometry becomes a key — south blade retracting as the bow ring grows, teeth
 * sliding out of the blade. The key flies to a porcelain gate, inserts, turns —
 * click — purple light floods the world, the doors open, and the camera travels
 * through. One object, one motion, no cuts.
 */
export class AlignmentStation extends Station {
  private floor!: ReturnType<typeof makeFloor>
  private compass = new Group()
  private spin = new Group()      // needle azimuth + flight position
  private lay = new Group()       // -90° = lying on the face · 0 = upright key
  private assembly = new Group()  // key profile in XY, +X forward; roll = key turn
  private southBlade!: Mesh
  private northBlade!: Mesh
  private bow!: Mesh
  private teeth: Mesh[] = []
  private dome!: Mesh
  private bezel!: Mesh
  private hubGlow!: Mesh
  private door = new Group()
  private leafL = new Group()
  private leafR = new Group()
  private keyGlowRing!: Mesh
  private glowWall!: Mesh
  private rays: Mesh[] = []
  private flood!: PointLight
  private t1!: any
  private t2!: any
  private d1!: any
  private d2!: any
  private d3!: any
  private mist!: Mesh
  private lockedBeat = false
  private clickBeat = false

  build(): void {
    this.floor = makeFloor(300, { grid: 0.05, cell: 2.4, glow: C.violet, circuit: 0.4 })
    ;(this.floor as any).uniforms.uBoot.value = 0.02
    ;(this.floor as any).uniforms.uSquare.value.set(0, DOOR_Z, 0, 0)
    this.group.add(this.floor, makeShadowCatcher(120, 0.12))

    // engraved dials under the instrument
    for (const [r, o] of [[8.6, 0.8], [14, 0.35]] as const) {
      const plate = new Mesh(new PlaneGeometry(r * 2, r * 2), new MeshBasicMaterial({
        map: dialTexture(), transparent: true, opacity: o, depthWrite: false,
      }))
      plate.rotation.x = -Math.PI / 2
      plate.position.y = 0.02 + r * 0.001
      this.group.add(plate)
    }

    // ——— the compass ———
    const body = new Mesh(new CylinderGeometry(5.2, 5.55, 0.95, 64), porcelain({ color: 0xfbfcff, roughness: 0.3 }))
    body.position.y = 0.48
    body.castShadow = true
    this.bezel = new Mesh(new TorusGeometry(5.02, 0.44, 20, 96), chrome())
    this.bezel.rotation.x = Math.PI / 2
    this.bezel.position.y = 1.0
    const face = new Mesh(new CylinderGeometry(4.68, 4.68, 0.08, 64), porcelain({ color: 0xffffff, roughness: 0.2 }))
    face.position.y = 1.0
    const ticks = new Mesh(new PlaneGeometry(8.9, 8.9), new MeshBasicMaterial({
      map: dialTexture(1024, 'rgba(11,16,46,0.5)', 'rgba(99,82,236,0.75)'), transparent: true, opacity: 0.9, depthWrite: false,
    }))
    ticks.rotation.x = -Math.PI / 2
    ticks.position.y = 1.06
    this.compass.add(body, this.bezel, face, ticks)

    // rose — 8-point star under the needle
    const roseMat = porcelain({ color: 0xe9ebf6, roughness: 0.34 })
    for (let i = 0; i < 8; i++) {
      const long = i % 2 === 0
      const pt = new Mesh(new OctahedronGeometry(1, 0), roseMat)
      pt.scale.set(long ? 0.4 : 0.26, 0.09, long ? 2.05 : 1.3)
      pt.rotation.y = (i / 8) * Math.PI * 2
      pt.position.y = 1.12
      this.compass.add(pt)
    }
    // cardinal letters — N faces the gate (north = the way forward)
    const cards: Array<[string, number, number]> = [['N', 0, -3.7], ['S', 0, 3.7], ['E', 3.7, 0], ['W', -3.7, 0]]
    for (const [ch, x, z] of cards) {
      const t = makeText(ch, { size: 0.72, color: ch === 'N' ? C.indigo : 0x8b90ad, font: FONT_MONO })
      t.rotation.x = -Math.PI / 2
      t.position.set(x, 1.09, z)
      this.compass.add(t)
    }
    // glass dome
    this.dome = new Mesh(new SphereGeometry(9.9, 64, 24, 0, Math.PI * 2, 0, 0.52), violetGlass(0.13))
    this.dome.position.y = 1.0 - 8.58
    this.compass.add(this.dome)
    this.compass.add(makeContactShadow(6.4, 0.28))
    this.group.add(this.compass)

    // ——— the needle that will become the key ———
    // profile lives in assembly-local XY (+X forward); `lay` flattens it onto the
    // face; `spin` steers azimuth on the compass and later carries the flight.
    const bladeShape = (dir: 1 | -1) => {
      const s = new Shape()
      s.moveTo(0, 0.36)
      s.lineTo(3.7 * dir, 0)
      s.lineTo(0, -0.36)
      s.closePath()
      return s
    }
    const extrude = { depth: 0.22, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 3 }
    this.northBlade = new Mesh(new ExtrudeGeometry(bladeShape(1), extrude), gradientGlowMaterial(C.indigo, C.violet, 1.15, false))
    this.northBlade.geometry.translate(0, 0, -0.11)
    this.southBlade = new Mesh(new ExtrudeGeometry(bladeShape(-1), extrude), chrome())
    this.southBlade.geometry.translate(0, 0, -0.11)
    const hub = new Mesh(new CylinderGeometry(0.52, 0.52, 0.2, 32), chrome())
    hub.rotation.x = Math.PI / 2
    this.bow = new Mesh(new TorusGeometry(0.72, 0.24, 18, 48), chrome())
    this.bow.position.x = -1.55
    this.bow.scale.setScalar(0.001)
    for (const [x, w, h] of [[2.05, 0.32, 0.52], [2.55, 0.28, 0.4]] as const) {
      const tooth = new Mesh(new BoxGeometry(w, h, 0.22), chrome())
      tooth.geometry.translate(0, -h / 2, 0)
      tooth.position.set(x, -0.1, 0)
      tooth.scale.setScalar(0.001)
      this.teeth.push(tooth)
      this.assembly.add(tooth)
    }
    this.assembly.add(this.northBlade, this.southBlade, hub, this.bow)
    this.lay.rotation.x = -Math.PI / 2
    this.lay.add(this.assembly)
    this.spin.position.set(0, 1.38, 0)
    this.spin.add(this.lay)
    this.group.add(this.spin)

    // the light we arrived inside — condenses onto the compass hub
    this.hubGlow = makeGlowSprite(7, 'rgba(236,229,255,0.98)', 'rgba(167,139,250,0.6)')
    this.hubGlow.position.set(0, 1.6, 0)
    this.group.add(this.hubGlow)

    // ——— the gate ———
    this.door.position.set(0, 0, DOOR_Z)
    const white = porcelain({ color: 0xfbfcff, roughness: 0.3 })
    for (const side of [-1, 1]) {
      const pillar = new Mesh(new BoxGeometry(1.5, 11.8, 1.9), white)
      pillar.position.set(side * 5.6, 5.9, 0)
      pillar.castShadow = true
      this.door.add(pillar)
      const trim = new Mesh(new BoxGeometry(0.14, 10.9, 0.14),
        new MeshBasicMaterial({ color: C.indigo, fog: false, toneMapped: false } as any))
      trim.position.set(side * 4.78, 5.45, 0.92)
      this.door.add(trim)
    }
    const lintel = new Mesh(new BoxGeometry(12.9, 1.5, 1.9), white)
    lintel.position.y = 12.15
    lintel.castShadow = true
    this.door.add(lintel)
    // the two leaves — hinged at the pillars, they swing INWARD into the light
    const leafGeo = new BoxGeometry(4.92, 11.4, 0.55)
    leafGeo.translate(2.46, 5.7, 0)
    const leafMat = porcelain({ color: 0xf6f7fd, roughness: 0.26 })
    const meshL = new Mesh(leafGeo, leafMat)
    meshL.castShadow = true
    this.leafL.position.set(-4.85, 0, 0)
    this.leafL.add(meshL)
    // own geometry with the pivot translated to the opposite edge — a baked
    // scale(-1,1,1) mirror would flip triangle winding and render inside-out
    const leafGeoR = new BoxGeometry(4.92, 11.4, 0.55)
    leafGeoR.translate(-2.46, 5.7, 0)
    const meshR = new Mesh(leafGeoR, leafMat)
    meshR.castShadow = true
    this.leafR.position.set(4.85, 0, 0)
    this.leafR.add(meshR)
    this.door.add(this.leafL, this.leafR)

    // the lock — a circular chrome escutcheon riding the right leaf's edge
    const lock = new Group()
    const ring = new Mesh(new TorusGeometry(1.55, 0.17, 18, 64), chrome())
    const plate = new Mesh(new CylinderGeometry(1.38, 1.38, 0.2, 48), new MeshPhysicalMaterial({
      color: 0x232852, roughness: 0.32, metalness: 0.35,
    }))
    plate.rotation.x = Math.PI / 2
    // keyhole silhouette — circle + slot
    const kh = new Shape()
    kh.absarc(0, 0.16, 0.3, 0, Math.PI * 2, false)
    const khSlot = new Shape()
    khSlot.moveTo(-0.16, 0)
    khSlot.lineTo(0.16, 0)
    khSlot.lineTo(0.26, -0.75)
    khSlot.lineTo(-0.26, -0.75)
    khSlot.closePath()
    const khMat = new MeshBasicMaterial({ color: 0xc4b5fd, fog: false, toneMapped: false } as any)
    const khMesh = new Mesh(new ExtrudeGeometry([kh, khSlot], { depth: 0.08, bevelEnabled: false }), khMat)
    khMesh.position.set(0, 0.1, 0.12)
    this.keyGlowRing = new Mesh(new TorusGeometry(1.06, 0.055, 12, 48),
      new MeshBasicMaterial({
        color: C.violet, transparent: true, opacity: 0.35, fog: false, toneMapped: false,
        blending: AdditiveBlending, depthWrite: false,
      } as any))
    this.keyGlowRing.position.z = 0.14
    lock.add(ring, plate, khMesh, this.keyGlowRing)
    lock.position.set(0, 5.5, 0.42)
    this.leafR.add(lock)
    lock.position.x = -4.85 + 0.0 // seam-centered (leaf pivot compensation)

    // beyond the door: pure light
    const wallTex = (() => {
      const c = document.createElement('canvas')
      c.width = 64; c.height = 256
      const x = c.getContext('2d')!
      const g = x.createLinearGradient(0, 0, 0, 256)
      g.addColorStop(0, 'rgba(255,255,255,0.95)')
      g.addColorStop(0.5, 'rgba(216,196,255,0.85)')
      g.addColorStop(1, 'rgba(167,139,250,0.55)')
      x.fillStyle = g
      x.fillRect(0, 0, 64, 256)
      return new CanvasTexture(c)
    })()
    this.glowWall = new Mesh(new PlaneGeometry(10.6, 11.8), new MeshBasicMaterial({
      map: wallTex, transparent: true, opacity: 0, depthWrite: false,
      blending: AdditiveBlending, fog: false, toneMapped: false,
    } as any))
    this.glowWall.position.set(0, 5.9, -1.4)
    this.door.add(this.glowWall)
    // god-rays fanning out of the seam
    for (let i = 0; i < 5; i++) {
      const ray = new Mesh(new PlaneGeometry(1.6 + i * 0.5, 13.2), new MeshBasicMaterial({
        map: wallTex, transparent: true, opacity: 0, depthWrite: false,
        blending: AdditiveBlending, fog: false, toneMapped: false, side: 2,
      } as any))
      ray.position.set(0, 5.9, 1.2 + i * 0.7)
      ray.rotation.y = (i - 2) * 0.24
      ray.rotation.x = (i % 2 ? 0.06 : -0.05)
      this.rays.push(ray)
      this.door.add(ray)
    }
    this.flood = new PointLight(0x9b7df2, 0, 60, 1.6)
    this.flood.position.set(0, 6.5, 2.5)
    this.door.add(this.flood)
    this.door.add(makeContactShadow(6, 0.13))
    this.group.add(this.door)

    // ——— story typography ———
    this.t1 = makeText(STORY.alignment.lines[0], { size: 1.7, color: C.ink, opacity: 0 })
    this.t1.curveRadius = 24
    this.t1.position.set(0, 7.5, -15)
    this.t2 = makeGradientText(STORY.alignment.lines[1], { size: 0.95, opacity: 0 }, C.signal, C.violet)
    this.t2.curveRadius = 24
    this.t2.position.set(0, 6.05, -15)
    this.d1 = makeText(STORY.connection.lines[0], { size: 1.3, color: C.ink, opacity: 0 })
    this.d1.position.set(-7.9, 8.4, -24.5)
    this.d1.rotation.y = 0.3
    this.d2 = makeGradientText(STORY.connection.lines[1], { size: 1.9, opacity: 0 }, C.indigo, 0xc026d3)
    this.d2.position.set(4.6, 7.8, -25)
    this.d2.rotation.y = -0.3
    this.d3 = makeText(STORY.connection.lines[2], { size: 0.78, color: C.ink, opacity: 0 })
    this.d3.position.set(4.6, 6.5, -25)
    this.d3.rotation.y = -0.3
    this.group.add(this.t1, this.t2, this.d1, this.d2, this.d3)

    const hz = makeHazeCard(0xe4e2f6, 210, 66, 0.5)
    hz.position.set(0, 11, -75)
    this.mist = makeMist(140, 0xffffff, 0.15)
    this.group.add(hz, this.mist)
  }

  camera(l: number, out: CamPose): void {
    const o = this.ox
    if (l < 0.1) {
      // the point of light condenses into an instrument
      const u = ss(l / 0.1)
      out.pos.set(o + lerp(0.5, 7.6, u), lerp(5.2, 8.4, u), lerp(2.2, 11.2, u))
      out.look.set(o, lerp(1.5, 1.0, u), lerp(0, -0.6, u))
      out.fov = lerp(33, 46, u)
    } else if (l < 0.5) {
      // aerial three-quarter — the dial fills the lower frame, words hang above
      const u = ss((l - 0.1) / 0.4)
      const a = -0.36 + u * 0.62
      const r = 13.6 - u * 2.2
      out.pos.set(o + Math.sin(a) * r, 8.2 - u * 1.6, Math.cos(a) * r)
      out.look.set(o, 1.7, -1.2)
      out.fov = 46
      out.roll = -0.006
    } else if (l < 0.62) {
      // drop behind the needle as it lifts
      const u = ss((l - 0.5) / 0.12)
      out.pos.set(o + lerp(3.1, 2.9, u), lerp(6.9, 5.6, u), lerp(11.2, 9.8, u))
      out.look.set(o, lerp(0.9, 3.8, u), lerp(-0.9, -6, u))
      out.fov = lerp(46, 44, u)
    } else if (l < 0.78) {
      // chase the key toward the gate — close beside it, watching IT, not the door
      const u = ss((l - 0.62) / 0.16)
      const kz = lerp(-6, -26.2, u)
      out.pos.set(o + lerp(4.6, 3.4, u), lerp(6.2, 6.3, u), kz + lerp(9.5, 5.6, u))
      out.look.set(o, lerp(4.2, 5.5, u), kz + lerp(-3, -3.4, u))
      out.fov = 44
      out.roll = 0.008
    } else if (l < 0.9) {
      // hero close-up — the turn, the click, the flood
      const u = ss((l - 0.78) / 0.12)
      out.pos.set(o + lerp(3.4, 2.0, u), lerp(6.3, 5.9, u), lerp(-20.6, -23.2, u))
      out.look.set(o, 5.5, DOOR_Z + 0.4)
      out.fov = 42
    } else {
      // through the doorway, into the light
      const u = ss((l - 0.9) / 0.1)
      out.pos.set(o + lerp(2.0, 0, u), lerp(5.9, 5.3, u), lerp(-23.2, -31.4, u))
      out.look.set(o, 5.1, DOOR_Z - 12)
      out.fov = lerp(42, 47, u)
    }
  }

  update(dt: number, time: number, l: number): void {
    const fu = (this.floor as any).uniforms
    fu.uTime.value = time
    ;(this.mist as any).uniforms.uTime.value = time

    // ——— arrival: the expanding point condenses into the compass ———
    const arrive = 1 - ss(clamp(l / 0.11))
    this.hubGlow.scale.setScalar(0.7 + arrive * 8.5)
    ;(this.hubGlow.material as MeshBasicMaterial).opacity = 0.25 + arrive * 0.75
    this.hubGlow.quaternion.copy(this.engine.camera.quaternion)
    if (l < 0.04) this.engine.flash(0.55)

    // ——— chapter 3: searching… aligning… stillness ———
    const lockP = ss(clamp((l - 0.40) / 0.09))
    const wander = Math.sin(time * 0.9) * 1.7 + Math.sin(time * 0.37 + 1.2) * 0.8
    this.spin.rotation.y = Math.PI / 2 + wander * (1 - lockP)
    if (lockP > 0.95 && !this.lockedBeat && l < 0.55) {
      this.lockedBeat = true
      fu.uRipple.value.set(0, 0, time, 1.0)
      this.engine.flash(0.1)
      bus.emit('sfx', 'found')
    }
    if (lockP < 0.3) this.lockedBeat = false

    // ——— chapter 4: the needle becomes the key ———
    const morph = ss(clamp((l - 0.55) / 0.13))
    // lift + upright
    this.lay.rotation.x = -Math.PI / 2 * (1 - morph)
    // the needle STRETCHES…
    this.northBlade.scale.x = 1 + morph * 0.26
    // …the south blade folds away as the bow ring grows in its place…
    this.southBlade.scale.x = Math.max(0.001, 1 - morph * 0.98)
    const bowS = Math.max(0.001, morph)
    this.bow.scale.setScalar(bowS)
    // …and the teeth slide out of the blade
    for (const tooth of this.teeth) tooth.scale.setScalar(Math.max(0.001, ss(clamp((morph - 0.4) / 0.6))))
    // the compass bows out — sinking softly, its work complete
    this.compass.position.y = -3.1 * ss(clamp((l - 0.58) / 0.14))
    this.compass.visible = this.compass.position.y > -3.0

    // flight path: hover → glide → insert
    const flyU = ss(clamp((l - 0.62) / 0.16))
    const insU = ss(clamp((l - 0.78) / 0.05))
    const bob = Math.sin(time * 1.3) * 0.12 * (1 - insU)
    this.spin.position.set(
      0,
      lerp(lerp(1.38, 4.9, morph), 5.5, flyU) + bob * flyU,
      lerp(lerp(0, -6, morph), -26.2, flyU) - insU * 2.1,
    )
    // during flight the whole key points -Z (spin.y stays π/2 post-lock), leaning
    // its face a touch toward the camera; the turn spins the blade's own axis
    this.spin.rotation.y += 0.3 * flyU * (1 - insU) * lockP
    this.assembly.rotation.x = -Math.PI / 2 * ss(clamp((l - 0.83) / 0.05))

    // the CLICK — flare, ripple, circuit boot, purple flood
    const turned = l > 0.878
    if (turned && !this.clickBeat) {
      this.clickBeat = true
      this.engine.flash(0.32)
      this.engine.aberrate(0.8)
      fu.uRipple.value.set(0, DOOR_Z, time, 1.3)
      bus.emit('sfx', 'key')
    }
    if (l < 0.83) this.clickBeat = false

    // keyhole glow anticipates, then blazes
    const anticipate = 0.35 + ss(clamp((l - 0.7) / 0.17)) * 0.5 + Math.sin(time * 2.2) * 0.08
    const blaze = ss(clamp((l - 0.878) / 0.05))
    ;(this.keyGlowRing.material as MeshBasicMaterial).opacity = Math.min(1, anticipate + blaze)
    this.keyGlowRing.scale.setScalar(1 + blaze * 0.25)

    // doors open INWARD, into the light
    const open = ss(clamp((l - 0.885) / 0.08))
    this.leafL.rotation.y = open * 1.85
    this.leafR.rotation.y = -open * 1.85
    ;(this.glowWall.material as MeshBasicMaterial).opacity = open * 0.95 + blaze * 0.2
    for (let i = 0; i < this.rays.length; i++) {
      ;(this.rays[i].material as MeshBasicMaterial).opacity =
        open * (0.5 - i * 0.07) * (0.85 + Math.sin(time * 1.7 + i) * 0.15)
    }
    this.flood.intensity = open * 2.6 + blaze * 0.8
    fu.uBoot.value = 0.02 + open * 0.98
    fu.uSquare.value.set(0, DOOR_Z, 5.4, open * 0.5)

    // the key rides the opening leaf — still seated in its lock
    if (open > 0.001) {
      const phi = -open * 1.85
      const relX = this.spin.position.x - 4.85
      const relZ = this.spin.position.z - DOOR_Z
      this.spin.position.x = 4.85 + Math.cos(phi) * relX + Math.sin(phi) * relZ
      this.spin.position.z = DOOR_Z - Math.sin(phi) * relX + Math.cos(phi) * relZ
      this.spin.rotation.y = Math.PI / 2 + phi
    }

    // ——— typography ———
    const ch3out = 1 - ss(clamp((l - 0.53) / 0.09))
    this.t1.fillOpacity = ss(clamp((l - 0.13) / 0.1)) * ch3out
    this.t2.fillOpacity = ss(clamp((l - 0.44) / 0.07)) * ch3out
    const ch4out = 1 - ss(clamp((l - 0.93) / 0.07))
    this.d1.fillOpacity = ss(clamp((l - 0.63) / 0.08)) * ch4out
    this.d2.fillOpacity = ss(clamp((l - 0.68) / 0.08)) * ch4out
    this.d3.fillOpacity = ss(clamp((l - 0.72) / 0.08)) * ch4out

    // held whiteout into the room (chapter 5's station)
    if (l > 0.962) this.engine.flash(0.62)
  }
}

const clamp = (x: number) => Math.min(1, Math.max(0, x))
const ss = (x: number) => x * x * (3 - 2 * x)
const lerp = (a: number, b: number, u: number) => a + (b - a) * u

export function addAlignmentBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'alignment',
    range: [0.215, 0.29],
    style: { left: '6vw', top: '16vh', maxWidth: '420px' },
    parallax: 12,
    html: `
      <div class="kicker">03 · ALIGNMENT — ${STORY.alignment.kicker}</div>
      <p class="lead" style="margin-top:0">${STORY.alignment.lead}</p>`,
  })
  blocks.add({
    id: 'alignment-pills',
    range: [0.225, 0.29],
    style: { right: '6vw', bottom: '16vh', textAlign: 'right' },
    html: `
      <div style="display:flex;gap:10px;justify-content:flex-end">
        ${STORY.alignment.pills.map((p) => `
          <span style="font-family:var(--font-mono);font-size:10px;letter-spacing:0.3em;padding:10px 18px;border:1px solid rgba(79,70,229,0.35);border-radius:999px;color:var(--indigo);background:rgba(255,255,255,0.5);backdrop-filter:blur(8px)">${p}</span>`).join('')}
      </div>`,
  })
  blocks.add({
    id: 'connection',
    range: [0.318, 0.383],
    style: { left: '6vw', bottom: '12vh', maxWidth: '430px' },
    parallax: 10,
    html: `
      <div class="kicker">04 · CONNECTION — ${STORY.connection.kicker}</div>
      <p class="lead" style="margin-top:0">${STORY.connection.lead}</p>`,
  })
}
