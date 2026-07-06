import {
  CylinderGeometry, Group, Mesh, MeshPhysicalMaterial, SphereGeometry, TorusGeometry,
} from 'three'
import { chrome } from '../materials/Palette'

/** Chrome magnifying glass — S1 hero prop. Lens ring + violet glass + handle. */
export class Magnifier {
  group = new Group()
  private glass: Mesh

  constructor(radius = 2.1) {
    const ring = new Mesh(new TorusGeometry(radius, 0.16, 24, 72), chrome())
    ring.rotation.x = Math.PI / 2

    const glassMat = new MeshPhysicalMaterial({
      color: 0xbfb4ff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.28,
      clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.4, side: 2, depthWrite: false,
    })
    this.glass = new Mesh(new CylinderGeometry(radius * 0.96, radius * 0.96, 0.06, 48), glassMat)

    const handle = new Mesh(new CylinderGeometry(0.14, 0.18, 2.6, 20), chrome())
    handle.position.set(radius + 1.25, 0, 0)
    handle.rotation.z = Math.PI / 2
    const tip = new Mesh(new SphereGeometry(0.2, 16, 12), chrome())
    tip.position.set(radius + 2.55, 0, 0)

    this.group.add(ring, this.glass, handle, tip)
    this.group.rotation.z = 0.14
  }

  /** gentle float + tilt */
  update(time: number): void {
    this.group.position.y += Math.sin(time * 0.8) * 0.0016
    this.group.rotation.x = Math.sin(time * 0.5) * 0.05
    this.group.rotation.y = Math.cos(time * 0.4) * 0.06
  }
}
