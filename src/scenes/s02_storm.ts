import { AdditiveBlending, CylinderGeometry, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, Raycaster, Vector2 } from 'three'
import { CamPose } from '../core/Engine'
import { Station } from '../core/SceneManager'
import { state } from '../core/Bus'
import { CVSwarm } from '../actors/CVSwarm'
import { makeContactShadow, makeFloor, makeHazeCard, makeMist, gradientGlowMaterial, C } from '../materials/Palette'
import { Blocks } from '../ui/Blocks'
import { STORM, QUOTES } from '../data/content'

/**
 * S2 · THE STORM — "10,000 Résumés" (10–20%).
 * Helical descent around the tornado · time-stop beat · the One falls toward the water.
 */
export class StormStation extends Station {
  private swarm!: CVSwarm
  private glowCard!: Mesh
  private godray!: Mesh
  private floor!: ReturnType<typeof makeFloor>
  private ray = new Raycaster()
  private ndc = new Vector2()

  build(): void {
    this.floor = makeFloor(240, { grid: 0.22, cell: 1.6, glow: C.violet })
    this.group.add(this.floor)

    this.swarm = new CVSwarm(this.engine.q.swarmCount)
    this.group.add(this.swarm.mesh)

    // god-ray core of the funnel
    const core = new CylinderGeometry(0.8, 2.6, 27, 24, 1, true)
    this.godray = new Mesh(core, new MeshBasicMaterial({
      color: C.violet, transparent: true, opacity: 0.10, blending: AdditiveBlending,
      side: DoubleSide, depthWrite: false, fog: false,
    } as any))
    this.godray.position.y = 13.5
    this.group.add(this.godray)

    // the One — glowing CV that escapes the storm
    const gm = gradientGlowMaterial(C.indigo, C.violet, 1.6)
    gm.side = DoubleSide
    this.glowCard = new Mesh(new PlaneGeometry(0.72, 1.0), gm)
    this.glowCard.visible = false
    this.group.add(this.glowCard)

    // V2 — atmosphere: cool haze bands behind the funnel + storm-lit ground mist
    for (const [z, y, o] of [[-42, 12, 0.5], [-28, 6, 0.3]] as const) {
      const hz = makeHazeCard(0xc9c5e8, 170, 60, o + 0.15)
      hz.position.set(6, y, z)
      this.group.add(hz)
    }
    const mist = makeMist(110, 0xdcd8f0, 0.3)
    ;(this as any).mist = mist
    this.group.add(mist)

    // V2 — ground the vortex: heavy contact shadow + debris skirt sliding on the floor
    const funnelShadow = makeContactShadow(7, 0.4)
    this.group.add(funnelShadow)
    const skirt = new Mesh(
      new CylinderGeometry(5.2, 6.8, 0.9, 40, 1, true),
      new MeshBasicMaterial({
        color: 0xcfd0ea, transparent: true, opacity: 0.16, blending: AdditiveBlending,
        side: DoubleSide, depthWrite: false, fog: false,
      } as any),
    )
    skirt.position.y = 0.45
    ;(this as any).skirt = skirt
    this.group.add(skirt)
  }

  camera(l: number, out: CamPose): void {
    const e = l
    const ang = -0.45 * Math.PI + e * 2.1 * Math.PI
    const r = 27 - 8 * e
    const y = 11 - 6 * e
    this.w(Math.cos(ang) * r, y, Math.sin(ang) * r, out.pos)
    this.w(0, 8.2 - 3.6 * e, 0, out.look)
    out.fov = 46 + 4 * Math.sin(e * Math.PI)
    out.roll = 0.02 * Math.sin(e * Math.PI) // bank into the helix
  }

  update(dt: number, time: number, l: number): void {
    // freeze beat 62→78%
    const freeze = smooth(0.62, 0.78, l)

    // pointer → world xz (approx ray to y=8 plane through funnel)
    this.ndc.set(state.pointer.x, state.pointer.y)
    this.ray.setFromCamera(this.ndc, this.engine.camera)
    const o = this.ray.ray.origin, d = this.ray.ray.direction
    let px = 9999, pz = 9999
    const denom = d.y
    if (Math.abs(denom) > 0.02) {
      const tt = (8 - o.y) / denom
      if (tt > 0) { px = o.x + d.x * tt - this.ox; pz = o.z + d.z * tt }
    }
    this.swarm.update(dt, freeze, px, pz)

    // the One: appears during freeze, falls to the waterline
    const fall = smooth(0.66, 0.97, l)
    this.glowCard.visible = fall > 0
    if (fall > 0) {
      const yy = 12 - 11.4 * ease(fall)
      this.glowCard.position.set(2.2 * (1 - fall), yy, 3.4 * (1 - fall))
      this.glowCard.rotation.set(fall * 0.8, time * (1 - fall) * 2.0, fall * 0.3)
      const m = this.glowCard.material as any
      m.uniforms.uMinY.value = yy - 0.5
      m.uniforms.uMaxY.value = yy + 0.5
      // the falling One pierces toward the waterline — faint anticipation flash at the end
      if (l > 0.985) this.engine.aberrate(0.3)
    }

    this.godray.rotation.y = time * 0.5
    ;(this.godray.material as MeshBasicMaterial).opacity = 0.10 * (1 - freeze * 0.6)
    const skirt = (this as any).skirt as Mesh
    skirt.rotation.y = -time * 1.4 * (1 - freeze)
    ;(skirt.material as MeshBasicMaterial).opacity = 0.16 * (1 - freeze * 0.7)
    ;(this.floor as any).uniforms.uTime.value = time
    ;(this as any).mist.uniforms.uTime.value = time
  }
}

const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
const ease = (x: number) => 1 - Math.pow(1 - x, 3)

export function addStormBlocks(blocks: Blocks): void {
  blocks.add({
    id: 'storm',
    range: [0.108, 0.185],
    style: { left: '6vw', top: '16vh', maxWidth: '440px' },
    html: `
      <div class="kicker">02 · THE STORM</div>
      <h2 style="font-size: clamp(30px, 3.4vw, 46px)">${STORM.h[0]}<br>${STORM.h[1]} <span class="g">${STORM.h[2]}</span></h2>
      <p class="lead">${STORM.lead}</p>
    `,
    parallax: 20,
  })

  // floating hiring-wisdom shards (Blueprint content map #2)
  const shards: Array<[number, [number, number], Partial<CSSStyleDeclaration>]> = [
    [0, [0.112, 0.15], { right: '9vw', top: '20vh' }],
    [1, [0.13, 0.168], { right: '14vw', bottom: '24vh' }],
    [2, [0.152, 0.19], { right: '7vw', top: '44vh' }],
  ]
  shards.forEach(([qi, range, style], i) => {
    const q = QUOTES[qi as number]
    blocks.add({
      id: `quote-${i}`,
      range: range as [number, number],
      className: 'quote-shard-holder',
      style: style as any,
      html: `<div class="quote-shard">“${q.text}”<cite>— ${q.author}</cite></div>`,
      parallax: 34,
    })
  })
}
