import { Group, Mesh, ShaderMaterial } from 'three'
import { getFigurineGeometry, gradientGlowMaterial } from '../materials/Palette'

/** The Right One — the gradient-glow figurine that travels the whole story. */
export class Protagonist {
  group = new Group()
  mesh: Mesh
  mat: ShaderMaterial

  constructor(scale = 1) {
    this.mat = gradientGlowMaterial(0x4f46e5, 0x8b5cf6, 1.0)
    this.mesh = new Mesh(getFigurineGeometry('high'), this.mat) // hero = smooth variant
    this.mesh.scale.setScalar(scale)
    this.group.add(this.mesh)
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

  update(time: number): void {
    this.mesh.position.y = Math.sin(time * 1.1) * 0.012
  }
}
