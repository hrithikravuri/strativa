import {
  CanvasTexture, Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh,
  Matrix4, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Vector3,
} from 'three'
import { C, getFigurineGeometry } from '../materials/Palette'

/**
 * GPU-instanced BONE crowd (Blueprint S1). Idle sway in vertex shader,
 * lens lift + emissive lift via the uLens uniform (world xz + radius).
 *
 * Carbon direction: the crowd is the only light in the frame — thousands of identical
 * warm off-white figures standing in a black world. They carry NO hue: the lens
 * highlight is a brightness lift, not a tint, because sodium belongs to exactly one
 * figure and spending it on a patch of the crowd destroys the whole mechanism.
 */
export class Crowd {
  mesh: InstancedMesh
  /** soft AO discs under every figure (V2 grounding) */
  shadows: InstancedMesh
  group = new Group()
  private uniforms = {
    uTime: { value: 0 },
    uLens: { value: new Vector3(9999, 9999, 1.6) }, // x, z, radius
    uSway: { value: 1 },
  }

  constructor(count: number, area = 90, clearing = 3.2, seed = 1) {
    const geo = getFigurineGeometry()
    // Bone, never #ffffff / never the old cool 0xf6f7fb: a cool near-white on neutral carbon
    // reads as a cut-out sticker, a warm bone reads as LIT. Roughness up and env way down to
    // match porcelain() — the environment is a near-black box now, so anything relying on it
    // for fill just goes flat; the key + bone rim are what carve these silhouettes.
    const mat = new MeshStandardMaterial({ color: C.bone, roughness: 0.52, metalness: 0.02, envMapIntensity: 0.42 })

    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = this.uniforms.uTime
      sh.uniforms.uLens = this.uniforms.uLens
      sh.uniforms.uSway = this.uniforms.uSway
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
          attribute float aPhase;
          uniform float uTime; uniform vec3 uLens; uniform float uSway;
          varying float vLift;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          // idle sway (amplitude grows with height)
          float sway = sin(uTime * (0.9 + aPhase * 0.35) + aPhase * 6.2831) * 0.018 * uSway;
          transformed.x += sway * transformed.y;
          // lens lift
          vec4 wp0 = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          #ifdef USE_INSTANCING
            wp0 = modelMatrix * wp0;
          #endif
          float dLens = distance(wp0.xz, uLens.xy);
          float lift = smoothstep(uLens.z, uLens.z * 0.25, dLens);
          transformed.y += lift * 0.34;
          vLift = lift;`)
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying float vLift;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          // The lens lift used to add a periwinkle tint — a second hue on a whole PATCH of
          // the crowd. It is now a pure brightness lift in warm bone: the search light lands
          // here, it does not recolour anyone. totalEmissiveRadiance is LINEAR working space
          // (fact A/B), so these are the linear channels of #f5f1e8, not the sRGB bytes.
          // Held at 0.26 on purpose: raw bloom threshold is now 0.16 luma, so the lifted
          // figures get a whisper of halo without competing with the one that burns.
          totalEmissiveRadiance += vec3(0.913, 0.880, 0.807) * vLift * 0.26;`)
    }

    this.mesh = new InstancedMesh(geo, mat, count)
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)

    // AO contact discs — one draw call for the whole crowd's grounding
    const sc = document.createElement('canvas')
    sc.width = sc.height = 128
    const sx = sc.getContext('2d')!
    const sg = sx.createRadialGradient(64, 64, 4, 64, 64, 62)
    // carbon, not navy — same values as makeContactShadow(). On a black floor this no longer
    // reads as a shadow so much as an occluder that eats the LIFTED grid seams under each
    // figure, which is exactly what grounds them now that the floor's structure is additive.
    sg.addColorStop(0, 'rgba(6,6,7,0.5)')
    sg.addColorStop(0.6, 'rgba(6,6,7,0.18)')
    sg.addColorStop(1, 'rgba(6,6,7,0)')
    sx.fillStyle = sg
    sx.fillRect(0, 0, 128, 128)
    const shadowGeo = new PlaneGeometry(0.9, 0.9)
    shadowGeo.rotateX(-Math.PI / 2)
    this.shadows = new InstancedMesh(shadowGeo, new MeshBasicMaterial({
      map: new CanvasTexture(sc), transparent: true, depthWrite: false,
    }), count)
    this.shadows.frustumCulled = false
    this.shadows.renderOrder = 1

    const phases = new Float32Array(count)
    const d = new Object3D()
    const sd = new Object3D()
    const rnd = mulberry(seed)
    let placed = 0
    while (placed < count) {
      // loose grid + jitter
      const gx = (rnd() - 0.5) * area
      const gz = (rnd() - 0.5) * area
      const x = Math.round(gx / 1.35) * 1.35 + (rnd() - 0.5) * 0.55
      const z = Math.round(gz / 1.35) * 1.35 + (rnd() - 0.5) * 0.55
      if (Math.hypot(x, z) < clearing) continue // clearing for the protagonist
      d.position.set(x, 0, z)
      d.rotation.y = (rnd() - 0.5) * 0.9
      // V2: figures diminish toward the horizon — aggressive scale depth cue
      const distFade = Math.max(0, 1 - Math.hypot(x, z) / (area * 0.72))
      const s = (0.82 + rnd() * 0.16) * (0.72 + distFade * 0.38)
      d.scale.setScalar(s)
      d.updateMatrix()
      this.mesh.setMatrixAt(placed, d.matrix)
      sd.position.set(x, 0.02 + (placed % 7) * 0.001, z)
      sd.scale.setScalar(s)
      sd.updateMatrix()
      this.shadows.setMatrixAt(placed, sd.matrix)
      phases[placed] = rnd()
      placed++
    }
    geo.setAttribute('aPhase', new InstancedBufferAttribute(phases, 1))
    this.mesh.frustumCulled = false
    this.group.add(this.mesh, this.shadows)
  }

  /** world-space lens position */
  setLens(x: number, z: number, r = 3.4): void {
    this.uniforms.uLens.value.set(x, z, r)
  }

  update(time: number, swayAmp = 1): void {
    this.uniforms.uTime.value = time
    this.uniforms.uSway.value = swayAmp
  }
}

function mulberry(a: number) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
