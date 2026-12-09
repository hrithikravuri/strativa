import { Group, Mesh, ShaderMaterial, SphereGeometry, CapsuleGeometry, ExtrudeGeometry, Shape, BufferGeometry, Vector3 } from 'three'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { duotoneFigureMaterial } from '../materials/Palette'

let cachedHumanGeo: BufferGeometry | null = null
let isLoadingHuman = false
const humanMeshesToUpdate: Group[] = []

function loadHumanStl() {
  const loader = new STLLoader()
  loader.load('/models/human_lowpoly.stl', geo => {
    geo.rotateX(-Math.PI / 2)
    geo.computeBoundingBox()
    const box = geo.boundingBox!
    const height = box.max.y - box.min.y
    const center = new Vector3()
    box.getCenter(center)
    
    geo.translate(-center.x, -box.min.y, -center.z)
    const scale = 1.1 / height
    geo.scale(scale, scale, scale)
    geo.computeVertexNormals()
    
    cachedHumanGeo = geo
    
    for (const m of humanMeshesToUpdate) {
      m.clear()
      const stlMesh = new Mesh(cachedHumanGeo, m.userData.mat)
      // The old procedural mesh's origin is at Y=0, and its height was ~1.1.
      // We matched the scale, so it sits flush on Y=0 perfectly.
      stlMesh.castShadow = true
      m.add(stlMesh)
    }
    humanMeshesToUpdate.length = 0
  })
}

/** The Right One — the gradient-glow figurine that travels the whole story. */
export class Protagonist {
  group = new Group()
  mesh = new Group() // Container for the rig
  mat: ShaderMaterial

  head: Mesh
  torso: Mesh
  armL: Mesh
  armR: Mesh
  legL: Mesh
  legR: Mesh

  constructor(scale = 1) {
    this.mat = duotoneFigureMaterial(1.0)
    this.mesh.userData.mat = this.mat // stash for the loader callback
    
    // Torso
    const W = 0.25, H = 0.38, R = 0.075, Y0 = 0.45
    const s = new Shape()
    s.moveTo(-W / 2 + R, Y0)
    s.lineTo(W / 2 - R, Y0)
    s.quadraticCurveTo(W / 2, Y0, W / 2, Y0 + R)
    s.lineTo(W / 2, Y0 + H - R)
    s.quadraticCurveTo(W / 2, Y0 + H, W / 2 - R, Y0 + H)
    s.lineTo(-W / 2 + R, Y0 + H)
    s.quadraticCurveTo(-W / 2, Y0 + H, -W / 2, Y0 + H - R)
    s.lineTo(-W / 2, Y0 + R)
    s.quadraticCurveTo(-W / 2, Y0, -W / 2 + R, Y0)
    const torsoGeo = new ExtrudeGeometry(s, {
      depth: 0.06, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.032, bevelSegments: 5, curveSegments: 10
    })
    torsoGeo.translate(0, 0, -0.03)
    this.torso = new Mesh(torsoGeo, this.mat)
    this.torso.castShadow = true

    // Head
    const headGeo = new SphereGeometry(0.13, 26, 18)
    headGeo.translate(0, 0.97, 0)
    this.head = new Mesh(headGeo, this.mat)
    this.head.castShadow = true

    // Arms
    const armGeo = new CapsuleGeometry(0.04, 0.3, 6, 14)
    armGeo.translate(0, -0.19, 0) // pivot at shoulder
    this.armL = new Mesh(armGeo, this.mat)
    this.armL.position.set(-0.175, 0.79, 0)
    this.armL.rotation.z = -0.08
    this.armL.castShadow = true
    this.armR = new Mesh(armGeo, this.mat)
    this.armR.position.set(0.175, 0.79, 0)
    this.armR.rotation.z = 0.08
    this.armR.castShadow = true

    // Legs
    const legGeo = new CapsuleGeometry(0.058, 0.3, 6, 14)
    legGeo.translate(0, -0.208, 0) // pivot at hip
    this.legL = new Mesh(legGeo, this.mat)
    this.legL.position.set(-0.073, 0.433, 0)
    this.legL.castShadow = true
    this.legR = new Mesh(legGeo, this.mat)
    this.legR.position.set(0.073, 0.433, 0)
    this.legR.castShadow = true

    this.mesh.scale.setScalar(scale)
    this.group.add(this.mesh)

    // Async STL loading and hot-swap
    if (cachedHumanGeo) {
      const stlMesh = new Mesh(cachedHumanGeo, this.mat)
      stlMesh.castShadow = true
      this.mesh.add(stlMesh)
    } else {
      // Fallback: add the procedural rig temporarily
      this.mesh.add(this.torso, this.head, this.armL, this.armR, this.legL, this.legR)
      humanMeshesToUpdate.push(this.mesh)
      if (!isLoadingHuman) {
        isLoadingHuman = true
        loadHumanStl()
      }
    }
  }

  /** keep gradient mapped to current world height */
  syncGradient(): void {
    const y = this.group.getWorldPosition(this.mesh.position.clone()).y
    this.mat.uniforms.uMinY.value = y
    this.mat.uniforms.uMaxY.value = y + 0.95 * this.mesh.scale.y
  }

  setIntensity(v: number): void {
    this.mat.uniforms.uIntensity.value = v
  }

  /** backward compatibility for scenes that just want the idle bob */
  update(time: number): void {
    this.walk(false, time)
  }

  /** Walk cycle driven by time and a walking flag */
  walk(isWalking: boolean, time: number): void {
    if (isWalking) {
      // Body mechanics
      this.mesh.position.y = Math.abs(Math.sin(time * 8.0)) * 0.05
      this.mesh.rotation.x = 0.08
      this.mesh.rotation.z = Math.sin(time * 8.0) * 0.05
      this.mesh.rotation.y = Math.cos(time * 8.0) * 0.08
      
      const swing = Math.sin(time * 8.0)
      this.mat.uniforms.uSwing.value = swing
      
      // Limbs swinging (for the old procedural rig)
      this.legL.rotation.x = swing * 0.6
      this.legR.rotation.x = -swing * 0.6
      this.armL.rotation.x = -swing * 0.5
      this.armR.rotation.x = swing * 0.5
    } else {
      // Rest pose
      this.mesh.position.y = Math.sin(time * 1.1) * 0.012
      this.mesh.rotation.x = 0
      this.mesh.rotation.z = 0
      this.mesh.rotation.y = 0
      this.mat.uniforms.uSwing.value = 0
      
      this.legL.rotation.x = 0
      this.legR.rotation.x = 0
      this.armL.rotation.x = 0
      this.armR.rotation.x = 0
    }
  }
}
