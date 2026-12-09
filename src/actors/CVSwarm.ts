import {
  DoubleSide, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry,
  ShaderMaterial, UniformsLib, UniformsUtils, Vector2,
} from 'three'
import { cvTexture } from '../materials/Palette'

/**
 * S2 — the résumé tornado. GPU-instanced cards on a curl spiral (Blueprint S2).
 * Sim time accumulates on CPU so the freeze beat is scrub-safe & continuous.
 */
export class CVSwarm {
  mesh: InstancedMesh
  simTime = 0
  private uniforms = {
    uTime: { value: 0 },
    uPointer: { value: new Vector2(9999, 9999) },
    uHeight: { value: 26 },
    map: { value: cvTexture() },
    ...UniformsUtils.clone(UniformsLib.fog),
  }

  constructor(count: number) {
    const geo = new PlaneGeometry(0.62, 0.86)
    const rand = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      rand[i * 4] = Math.random()
      rand[i * 4 + 1] = Math.random()
      rand[i * 4 + 2] = Math.random()
      rand[i * 4 + 3] = Math.random()
    }
    geo.setAttribute('aRand', new InstancedBufferAttribute(rand, 4))

    const mat = new ShaderMaterial({
      uniforms: this.uniforms,
      side: DoubleSide,
      transparent: false,
      vertexShader: /* glsl */ `
        attribute vec4 aRand;
        uniform float uTime; uniform vec2 uPointer; uniform float uHeight;
        varying vec2 vUv; varying float vShade;
        #include <fog_pars_vertex>
        void main() {
          vUv = uv;
          float h = fract(aRand.y + uTime * 0.018 * (0.5 + aRand.w));
          float y = h * uHeight;
          float r = mix(1.9, 15.5, pow(h, 1.65)) * (0.82 + aRand.x * 0.36);
          float a = aRand.z * 6.2831 + uTime * (0.5 + aRand.w * 0.55) - h * 4.2;
          vec3 center = vec3(cos(a) * r, y, sin(a) * r);

          // cursor repulsion (world xz)
          vec2 toP = center.xz - uPointer;
          float pd = length(toP);
          center.xz += normalize(toP + 0.0001) * smoothstep(4.0, 0.0, pd) * 1.7;

          vec3 tangent = normalize(vec3(-sin(a), 0.10, cos(a)));
          vec3 nrm = normalize(vec3(cos(a), 0.3, sin(a)));
          vec3 up2 = normalize(cross(nrm, tangent));
          float tumble = uTime * (0.9 + aRand.x * 2.2) + aRand.z * 21.0;
          float c = cos(tumble), s = sin(tumble);
          vec2 pr = vec2(position.x * c - position.y * s, position.x * s + position.y * c);
          vec3 world = center + pr.x * tangent + pr.y * up2;

          vShade = 0.82 + 0.18 * sin(tumble + aRand.y * 9.0);
          vec4 wp = modelMatrix * vec4(world, 1.0);
          vec4 mvPosition = viewMatrix * wp;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map;
        varying vec2 vUv; varying float vShade;
        #include <fog_pars_fragment>
        void main() {
          vec3 col = texture2D(map, vUv).rgb * vShade;
          gl_FragColor = vec4(col, 1.0);
          #include <fog_fragment>
        }`,
      fog: true,
    })

    this.mesh = new InstancedMesh(geo, mat, count)
    // instancing handled purely in shader; identity matrices
    const m = new Matrix4()
    for (let i = 0; i < count; i++) this.mesh.setMatrixAt(i, m)
    this.mesh.frustumCulled = false
  }

  /** @param freeze 0..1 — time-stop beat */
  update(dt: number, freeze: number, pointerWX: number, pointerWZ: number): void {
    this.simTime += dt * (1 - freeze)
    this.uniforms.uTime.value = this.simTime
    this.uniforms.uPointer.value.set(pointerWX, pointerWZ)
  }
}
