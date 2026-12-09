import { Color, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three'
import { C, chrome } from '../materials/Palette'

/** The selection claw — chrome, 3 fingers, keyframed grip/lift (Blueprint S4c).
 *
 *  Carbon direction: the claw is machinery, i.e. STRUCTURE, so its body spends no colour at
 *  all — chrome() is now dark metal with a sharp specular rather than a white mirror, which
 *  is what lets it read as a silhouette against the black instead of a bright blob.
 *
 *  The single sanctioned exception in this file is the GRIP. When the fingers actually close
 *  on the one that burns, their tips pick up its heat — and only then. The tip emissive is
 *  driven from setGrip(), so an empty claw hanging in the sky is pure dark metal and not one
 *  pixel of sodium is spent. Ember (not sodium) and a ceiling below the bloom threshold keep
 *  it as reflected heat on steel; the protagonist keeps the bloom to itself. */
export class Claw {
  group = new Group()
  private fingers: Group[] = []
  private arm: Mesh
  /** shared material for the three distal segments — the only part that ever warms */
  private tipMat: MeshStandardMaterial

  constructor() {
    const m = chrome()

    // Fingertip metal: same dark chrome, but with an ember emissive channel that is DARK
    // until the hand closes. C.ember is the palette's "inactive heat / glow falloff" key.
    this.tipMat = chrome()
    this.tipMat.emissive = new Color(C.ember)
    this.tipMat.emissiveIntensity = 0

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
      // distal segment — the part that touches the found one, so it gets the tip material
      const seg2 = new Mesh(new CylinderGeometry(0.1, 0.045, 1.3, 10), this.tipMat)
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
    // The tips only carry heat while the hand is actually closed. Squared so a half-open
    // claw is still cold and the warmth arrives with the last of the close. Ceiling 1.1 puts
    // linear ember at ~0.05 luma — well under the 0.16 bloom threshold, so the tips glow
    // warm without haloing; the figure they are holding is the only thing that blooms.
    this.tipMat.emissiveIntensity = Math.max(0, Math.min(1, grip)) ** 2 * 1.1
  }
}
