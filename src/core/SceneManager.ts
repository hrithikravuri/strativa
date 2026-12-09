import { Group, Vector3 } from 'three'
import { Engine, CamPose } from './Engine'
import { state } from './Bus'

export const STATION_SPACING = 200

/** Base class for the 10 stations along +X (Blueprint §6 — scene management). */
export abstract class Station {
  group = new Group()
  built = false
  active = false

  constructor(
    public engine: Engine,
    public index: number,
    public range: [number, number],
  ) {
    this.group.position.x = index * STATION_SPACING
    this.group.visible = false
    engine.scene.add(this.group)
  }

  get ox(): number { return this.index * STATION_SPACING }

  localT(t: number): number {
    const [a, b] = this.range
    return Math.min(1, Math.max(0, (t - a) / (b - a)))
  }

  /** build synchronously (all assets procedural) */
  abstract build(): void
  /** write WORLD-space camera pose for local progress l (0..1) */
  abstract camera(l: number, out: CamPose): void
  /** per-frame update while active */
  update(dt: number, time: number, l: number): void {}

  activate(): void { this.active = true; this.group.visible = true }
  deactivate(): void { this.active = false; this.group.visible = false }

  /** helper: local → world */
  w(x: number, y: number, z: number, out: Vector3): Vector3 {
    return out.set(x + this.ox, y, z)
  }
}

export class SceneManager {
  stations: Station[] = []
  private margin = 0.035
  private lastIndex = -1

  constructor(private engine: Engine) {}

  add(s: Station): void {
    this.stations.push(s)
    s.build()
    s.built = true
  }

  update(dt: number, time: number): void {
    const t = state.t
    let current: Station | null = null
    for (const s of this.stations) {
      const [a, b] = s.range
      const near = t >= a - this.margin && t <= b + this.margin
      if (near && !s.active) s.activate()
      else if (!near && s.active) s.deactivate()
      if (s.active) s.update(dt, time, s.localT(t))
      if (t >= a && (t < b || b === 1)) current = s
    }
    if (current) {
      this.engine.target.roll = 0   // scenes opt IN to roll; it must never leak between shots
      current.camera(current.localT(t), this.engine.target)
      // station boundary = designed match-cut: snap, never swoosh across the void
      if (current.index !== this.lastIndex) {
        if (this.lastIndex !== -1) this.engine.snapCamera()
        this.lastIndex = current.index
      }
    }
  }
}
