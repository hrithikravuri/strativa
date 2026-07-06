import {
  BoxGeometry, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, SphereGeometry, TorusGeometry,
} from 'three'
import { C, chrome, keyShape, porcelain, violetGlass } from '../materials/Palette'

/**
 * Story props shared across chapters. Each chapter's hero object is built here when
 * more than one chapter needs it (the key appears in ch3's tease, ch4's turn and
 * ch5's socket) — single source of truth keeps the morph continuity honest.
 */

/** Brass-age telescope reimagined in chrome + navy — chapter 1's hero. Points +Z. */
export function makeTelescope(scale = 1): Group {
  const g = new Group()
  const metal = chrome()
  const navy = new MeshPhysicalMaterial({
    color: 0x1a2150, roughness: 0.32, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.2,
  })

  // barrel — three telescoping segments
  const segs: Array<[number, number, number]> = [
    [0.62, 0.68, 2.6],   // main tube (navy)
    [0.5, 0.55, 1.7],
    [0.4, 0.44, 1.3],
  ]
  let z = 0
  segs.forEach(([r0, r1, len], i) => {
    const m = new Mesh(new CylinderGeometry(r0, r1, len, 36), i === 0 ? navy : metal)
    m.rotation.x = Math.PI / 2
    m.position.z = z + len / 2
    z += len * 0.92
    m.castShadow = true
    g.add(m)
  })
  // objective lens — violet glass disc at the far end (the eye to the stars)
  const lens = new Mesh(new CylinderGeometry(0.37, 0.37, 0.07, 36), violetGlass(0.55))
  lens.rotation.x = Math.PI / 2
  lens.position.z = z + 0.1
  g.add(lens)
  // chrome collars
  const collarR = (cz: number): number => (cz < 1 ? 0.66 : cz < 3 ? 0.56 : 0.45)
  for (const cz of [0.2, 2.35, 3.9]) {
    const c = new Mesh(new TorusGeometry(collarR(cz), 0.06, 12, 40), metal)
    c.position.z = cz
    g.add(c)
  }
  // eyepiece
  const eye = new Mesh(new CylinderGeometry(0.16, 0.22, 0.5, 24), metal)
  eye.rotation.x = Math.PI / 2
  eye.position.z = -0.42
  g.add(eye)

  // mount fork + tripod
  const hinge = new Mesh(new SphereGeometry(0.34, 20, 16), metal)
  hinge.position.set(0, -0.72, 1.3)
  const arm = new Mesh(new CylinderGeometry(0.1, 0.12, 0.9, 16), metal)
  arm.position.set(0, -0.35, 1.3)
  g.add(hinge, arm)
  const legMat = porcelain({ color: 0xe9ebf5, roughness: 0.4 })
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6
    const leg = new Mesh(new CylinderGeometry(0.09, 0.13, 3.4, 12), legMat)
    leg.position.set(Math.sin(a) * 0.85, -2.2, 1.3 + Math.cos(a) * 0.85)
    leg.rotation.z = Math.sin(a) * 0.42
    leg.rotation.x = -Math.cos(a) * 0.42
    leg.castShadow = true
    g.add(leg)
  }
  g.scale.setScalar(scale)
  return g
}

/** The S-key — chrome blade (keyShape) + violet glass bow inlay. Blade points +X. */
export function makeKey(scale = 1): Group {
  const g = new Group()
  const blade = new Mesh(
    new ExtrudeGeometry(keyShape(), { depth: 0.22, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.045, bevelSegments: 3, curveSegments: 24 }),
    chrome(),
  )
  blade.position.z = -0.11
  blade.castShadow = true
  g.add(blade)
  // violet glass disc set inside the bow
  const inlay = new Mesh(new CylinderGeometry(0.44, 0.44, 0.3, 32), violetGlass(0.6))
  inlay.rotation.x = Math.PI / 2
  inlay.position.set(-1.6, 0, 0)
  g.add(inlay)
  // glowing ring around the inlay — the key carries the story's indigo spark
  const ring = new Mesh(new TorusGeometry(0.46, 0.045, 10, 40), new MeshBasicMaterial({
    color: C.violet, fog: false, toneMapped: false,
  } as any))
  ring.position.set(-1.6, 0, 0)
  g.add(ring)
  g.scale.setScalar(scale)
  return g
}

/** One rounded porcelain block — chapters 6/7 building unit. */
export function makeBlockGeometry(size = 1, bevel = 0.08): BoxGeometry {
  // three has no rounded box in core; a bevel-lite via slightly-shrunk box + clearcoat
  // reads round enough at our scales, and keeps instancing trivial.
  return new BoxGeometry(size - bevel, size - bevel, size - bevel)
}
