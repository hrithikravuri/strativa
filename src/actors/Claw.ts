import { CylinderGeometry, Group, Mesh, SphereGeometry } from 'three'
import { chrome } from '../materials/Palette'

/** The selection claw — chrome, 3 fingers, keyframed grip/lift (Blueprint S4c). */
export class Claw {
  group = new Group()
  private fingers: Group[] = []
  private arm: Mesh

  constructor() {
    const m = chrome()

    this.arm = new Mesh(new CylinderGeometry(0.22, 0.3, 16, 16), m)
    this.arm.position.y = 9.6
    this.group.add(this.arm)

    const hub = new Mesh(new CylinderGeometry(0.85, 0.62, 1.0, 20), m)
    hub.position.y = 1.2
    this.group.add(hub)

    const knuckle = new Mesh(new SphereGeometry(0.68, 18, 14), m)
    knuckle.position.y = 0.7
    this.group.add(knuckle)

    for (let i = 0; i < 3; i++) {
      const f = new Group()
      const seg1 = new Mesh(new CylinderGeometry(0.13, 0.1, 1.5, 10), m)
      seg1.position.y = -0.65
      seg1.rotation.z = 0.55
      seg1.position.x = 0.42
      const seg2 = new Mesh(new CylinderGeometry(0.1, 0.045, 1.3, 10), m)
      seg2.position.set(0.86, -1.85, 0)
      seg2.rotation.z = -0.28
      f.add(seg1, seg2)
      f.position.y = 0.65
      f.rotation.y = (i / 3) * Math.PI * 2
      this.fingers.push(f)
      this.group.add(f)
    }
  }

  /** @param grip 0 open … 1 closed */
  setGrip(grip: number): void {
    for (const f of this.fingers) {
      f.rotation.x = 0
      f.rotation.z = 0
      const g = grip * 0.52
      // rotate each finger inward around its own azimuth
      const az = f.rotation.y
      f.rotation.set(Math.sin(az) * -g, az, Math.cos(az) * g, 'YXZ')
    }
  }
}
