import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, IcosahedronGeometry,
  Mesh, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial,
} from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { makeWater } from '../actors/Water'
import { getParticleTexture, gradientGlowMaterial, makeHazeCard, makeText, porcelain, C } from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { DEPTH } from '../data/content'

/**
 * S6 · THE DEPTH — "About Strativa" (52–59.5%).
 * Vertical dive through the water plane · glowing tech-iceberg · split 3D type.
 */
export class DepthStation extends Station {
  private water!: Mesh
  private berg!: Mesh
  private core!: Mesh
  private bubbles!: Points
  private shafts: Mesh[] = []

  build(): void {
    // ——— water plane (shared actor) ———
    this.water = makeWater(300)
    this.group.add(this.water)

    // ——— the tech-iceberg (glowing crystalline mass below) ———
    const bergGeo = new IcosahedronGeometry(6.5, 3)
    const pos = bergGeo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
      const n = Math.sin(x * 0.9) * Math.cos(z * 1.0) * 0.9 + Math.sin(y * 1.4 + x) * 0.7
      const s = 1 + n * 0.16
      pos.setXYZ(i, x * s, y * s * 1.4, z * s) // stretched vertically
    }
    bergGeo.computeVertexNormals()
    // the glowing mass below is the whole metaphor: banked coal at the bottom of the mass
    // running up to sodium where it nears the waterline
    const bergMat = gradientGlowMaterial(C.ember, C.sodium, 0.9, false)
    this.berg = new Mesh(bergGeo, bergMat)
    this.berg.position.set(0, -19, -13)
    this.group.add(this.berg)
    ;(bergMat.uniforms.uMinY as any).value = -29
    ;(bergMat.uniforms.uMaxY as any).value = -6

    // the crisp BONE PEAK above the waterline — the duality the boards demand. Bone, never
    // white: on carbon a pure-white peak reads as a cut-out sticker instead of a lit mass.
    const peakGeo = new IcosahedronGeometry(4.2, 2)
    const ppos = peakGeo.attributes.position
    for (let i = 0; i < ppos.count; i++) {
      const x = ppos.getX(i), y = ppos.getY(i), z = ppos.getZ(i)
      const n = Math.sin(x * 1.3) * Math.cos(z * 1.2) * 0.8 + Math.sin(y * 1.6) * 0.5
      const s = 1 + n * 0.18
      ppos.setXYZ(i, x * s, Math.max(y * s * 1.55, -0.5), z * s)
    }
    peakGeo.computeVertexNormals()
    const peak = new Mesh(peakGeo, porcelain({ roughness: 0.62 }))
    peak.position.set(0, 1.2, -13)
    peak.castShadow = true
    this.group.add(peak)

    // the heat inside the mass — ember, so the sodium stays on the surface that faces up
    const coreMat = new MeshBasicMaterial({
      color: C.ember, transparent: true, opacity: 0.35, blending: AdditiveBlending, depthWrite: false, fog: false,
    } as any)
    this.core = new Mesh(new IcosahedronGeometry(3.4, 1), coreMat)
    this.core.position.copy(this.berg.position)
    this.group.add(this.core)

    // V2 — a RANGE of bergs: distant silhouettes for underwater scale
    const farMatA = gradientGlowMaterial(C.carbon, C.ember, 0.28, false)
    for (const [x, y, z, s] of [[-26, -22, -34, 0.8], [22, -25, -46, 1.15], [-8, -28, -62, 1.5]] as const) {
      const fb = new Mesh(this.berg.geometry.clone(), farMatA)
      fb.position.set(x, y, z)
      fb.scale.setScalar(s)
      fb.rotation.y = x
      ;(farMatA.uniforms.uMinY as any).value = -40
      ;(farMatA.uniforms.uMaxY as any).value = -8
      this.group.add(fb)
    }
    // deep glow haze behind everything
    const deepHaze = makeHazeCard(C.slate, 180, 70, 0.248)
    deepHaze.position.set(0, -18, -70)
    this.group.add(deepHaze)

    // ——— volumetric-fake light shafts ———
    for (let i = 0; i < 4; i++) {
      const sh = new Mesh(
        new PlaneGeometry(3.2 + i, 34),
        new MeshBasicMaterial({
          color: C.bone, transparent: true, opacity: 0.05, blending: AdditiveBlending,
          side: DoubleSide, depthWrite: false, fog: false,
        } as any),
      )
      sh.position.set(-8 + i * 5.4, -16, -3 - i * 2)
      sh.rotation.z = 0.16 - i * 0.06
      sh.rotation.y = 0.4 * i
      this.shafts.push(sh)
      this.group.add(sh)
    }

    // ——— bubbles ———
    const N = this.engine.q.particles
    const bg = new BufferGeometry()
    const bpos = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      bpos[i * 3] = (Math.random() - 0.5) * 40
      bpos[i * 3 + 1] = -Math.random() * 30
      bpos[i * 3 + 2] = (Math.random() - 0.5) * 30
    }
    bg.setAttribute('position', new BufferAttribute(bpos, 3))
    this.bubbles = new Points(bg, new PointsMaterial({
      color: C.smoke, size: 0.12, transparent: true, opacity: 0.55, sizeAttenuation: true,
      depthWrite: false, map: getParticleTexture(),
    }))
    this.group.add(this.bubbles)

    // ——— split 3D type (V2: monumental, tilted, interleaved with the berg) ———
    const above = makeText(DEPTH.above, { size: 1.9, color: C.bone })
    above.position.set(-1, 3.6, -7)
    above.rotation.z = 0.04
    const below = makeText(DEPTH.below, { size: 1.7, color: C.bone })
    below.position.set(0.5, -8.6, -4.5)
    below.rotation.z = -0.035
    ;(below.material as any).toneMapped = false
    ;(below.material as any).fog = false
    this.group.add(above, below)
  }

  camera(l: number, out: CamPose): void {
    const e = l * l * (3 - 2 * l)
    const y = 6.5 - 21 * e // +6.5 → -14.5, crosses 0 at e≈0.31
    this.w(0, y, 12 - 3.5 * e, out.pos)
    this.w(0, y - 1.7, -5, out.look)
    out.fov = 45 + 4 * e
    out.roll = -0.018 * Math.sin(e * Math.PI) // subtle roll through the dive
  }

  update(dt: number, time: number, l: number): void {
    ;(this.water as any).uniforms.uTime.value = time

    // crossing pulse — CA + flash exactly at the waterline
    const camY = this.engine.camera.position.y
    const near = Math.exp(-Math.abs(camY) / 1.1)
    if (near > 0.25) {
      this.engine.aberrate(near * 0.9)
      this.engine.flash(near * 0.35)
    }

    this.berg.rotation.y = time * 0.04
    this.core.rotation.y = -time * 0.06
    const cm = this.core.material as MeshBasicMaterial
    cm.opacity = 0.28 + Math.sin(time * 1.4) * 0.08

    // bubbles rise & wrap
    const p = this.bubbles.geometry.attributes.position as BufferAttribute
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i) + dt * (0.5 + (i % 7) * 0.12)
      if (y > -0.4) y = -30
      p.setY(i, y)
    }
    p.needsUpdate = true
  }
}

export function addDepthBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'about',
    range: [0.547, 0.588],
    className: 'light',
    style: { left: '6vw', top: '18vh', maxWidth: '460px' },
    html: `
      <div class="kicker" style="color:#78736a">${DEPTH.kicker}</div>
      <h2 style="font-size: clamp(26px, 2.8vw, 40px)">${DEPTH.h[0]}<br>${DEPTH.h[1]} <span class="g" style="background:linear-gradient(100deg,#78736a,#f5f1e8);-webkit-background-clip:text;background-clip:text">${DEPTH.h[2]}</span></h2>
      <p class="lead" style="color:rgba(245,241,232,.72)">${DEPTH.lead}</p>
    `,
    parallax: 16,
  })
  DEPTH.depthLabels.forEach((label, i) => {
    blocks.add({
      id: `depth-${i}`,
      range: [0.550 + i * 0.008, 0.578 + i * 0.006],
      className: 'light',
      style: { right: '7vw', top: `${34 + i * 13}vh`, maxWidth: '280px' },
      html: `<div class="kicker" style="color:#78736a">0${i + 1} — ${label}</div>`,
    })
  })
}
