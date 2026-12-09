import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute,
  InstancedMesh, Matrix4, Mesh, PlaneGeometry, Points, PointsMaterial, ShaderMaterial,
  UniformsLib, UniformsUtils,
} from 'three'
import { cvTexture, getParticleTexture } from '../materials/Palette'

/**
 * S1 — one sheet becomes ten thousand. GPU-instanced pages on a spiral funnel.
 *
 * uSpawn 0..1 staggers instances in (dozens → hundreds → thousands),
 * uAccel 0..1 tightens the funnel and speeds the swirl (the final dive),
 * sim time accumulates on CPU so scrubbing stays continuous.
 */
export class PaperVortex {
  mesh: InstancedMesh
  /** the original page — the one opportunity (separate hero mesh) */
  hero: Mesh
  motes: Points
  simTime = 0
  private uniforms = {
    uTime: { value: 0 },
    uSpawn: { value: 0 },
    uAccel: { value: 0 },
    uHeight: { value: 24 },
    map: { value: cvTexture() },
    ...UniformsUtils.clone(UniformsLib.fog),
  }

  constructor(count: number) {
    const geo = new PlaneGeometry(0.62, 0.86)
    const rand = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      rand[i * 4] = Math.random()      // spawn order + radius jitter
      rand[i * 4 + 1] = Math.random()  // height fraction
      rand[i * 4 + 2] = Math.random()  // azimuth seed
      rand[i * 4 + 3] = Math.random()  // speed seed
    }
    geo.setAttribute('aRand', new InstancedBufferAttribute(rand, 4))

    const mat = new ShaderMaterial({
      uniforms: this.uniforms,
      side: DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec4 aRand;
        uniform float uTime; uniform float uSpawn; uniform float uAccel; uniform float uHeight;
        varying vec2 vUv; varying float vShade;
        #include <fog_pars_vertex>
        void main() {
          vUv = uv;
          // staggered arrival: each sheet blooms in once uSpawn passes its order
          float born = smoothstep(aRand.x, aRand.x + 0.06, uSpawn);
          // height fraction drifts upward forever (slow conveyor)
          float h = fract(aRand.y + uTime * 0.016 * (0.5 + aRand.w));
          float y = 1.2 + h * uHeight;
          // funnel: pinched at the base, vast at the crown; uAccel reels it in
          float r = mix(2.1, 17.0 + aRand.x * 9.0, pow(h, 1.55))
                  * (0.82 + aRand.x * 0.36)
                  * (1.0 - uAccel * 0.58);
          float a = aRand.z * 6.2831
                  + uTime * (0.38 + aRand.w * 0.5 + uAccel * 1.7)
                  - h * 4.6;
          vec3 center = vec3(cos(a) * r, y, sin(a) * r);

          vec3 tangent = normalize(vec3(-sin(a), 0.10, cos(a)));
          vec3 nrm = normalize(vec3(cos(a), 0.3, sin(a)));
          vec3 up2 = normalize(cross(nrm, tangent));
          float tumble = uTime * (0.8 + aRand.x * 2.0) + aRand.z * 21.0;
          float c = cos(tumble), s = sin(tumble);
          vec2 pr = vec2(position.x * c - position.y * s, position.x * s + position.y * c) * born;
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
    const m = new Matrix4()
    for (let i = 0; i < count; i++) this.mesh.setMatrixAt(i, m)
    this.mesh.frustumCulled = false

    // ——— the one opportunity: a single crisp page, floating ———
    this.hero = new Mesh(
      new PlaneGeometry(1.05, 1.45, 8, 12),
      new ShaderMaterial({
        uniforms: { uTime: { value: 0 }, map: { value: cvTexture() }, ...UniformsUtils.clone(UniformsLib.fog) },
        side: DoubleSide,
        vertexShader: /* glsl */ `
          uniform float uTime;
          varying vec2 vUv;
          #include <fog_pars_vertex>
          void main() {
            vUv = uv;
            vec3 p = position;
            // living paper: gentle two-axis flutter
            p.z += sin(p.x * 3.2 + uTime * 1.3) * 0.035 + sin(p.y * 2.6 - uTime * 0.9) * 0.03;
            vec4 wp = modelMatrix * vec4(p, 1.0);
            vec4 mvPosition = viewMatrix * wp;
            gl_Position = projectionMatrix * mvPosition;
            #include <fog_vertex>
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D map;
          varying vec2 vUv;
          #include <fog_pars_fragment>
          void main() {
            vec3 col = texture2D(map, vUv).rgb;
            gl_FragColor = vec4(col, 1.0);
            #include <fog_fragment>
          }`,
        fog: true,
      }),
    )
    this.hero.position.set(0, 3.6, 0)
    this.hero.scale.setScalar(1.18)

    // ——— subtle motes drifting around the page ———
    const MN = 140
    const mg = new BufferGeometry()
    const mp = new Float32Array(MN * 3)
    for (let i = 0; i < MN; i++) {
      mp[i * 3] = (Math.random() - 0.5) * 14
      mp[i * 3 + 1] = 0.5 + Math.random() * 8
      mp[i * 3 + 2] = (Math.random() - 0.5) * 14
    }
    mg.setAttribute('position', new BufferAttribute(mp, 3))
    this.motes = new Points(mg, new PointsMaterial({
      color: 0xb9bede, size: 0.06, transparent: true, opacity: 0.55, map: getParticleTexture(),
      sizeAttenuation: true, depthWrite: false, blending: AdditiveBlending,
    }))
    this.motes.frustumCulled = false
  }

  /** @param spawn 0..1 sheets in flight · @param accel 0..1 the dive */
  update(dt: number, time: number, spawn: number, accel: number): void {
    this.simTime += dt * (1 + accel * 2.4)
    this.uniforms.uTime.value = this.simTime
    this.uniforms.uSpawn.value = spawn
    this.uniforms.uAccel.value = accel
    ;(this.hero.material as ShaderMaterial).uniforms.uTime.value = time

    // hero page: faces the visitor, breathing on a gentle figure-eight —
    // never edge-on (a sheet of paper, not a sliver)
    this.hero.position.y = 3.6 + Math.sin(time * 0.55) * 0.22
    this.hero.rotation.set(
      Math.sin(time * 0.33) * 0.16 - 0.05,
      Math.sin(time * 0.24) * 0.38,
      Math.sin(time * 0.41 + 1.2) * 0.1,
    )

    // motes orbit lazily
    this.motes.rotation.y = time * 0.05
  }
}
