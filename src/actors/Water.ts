import { Color, DoubleSide, Mesh, PlaneGeometry, ShaderMaterial, UniformsLib, UniformsUtils } from 'three'
import { C } from '../materials/Palette'

/** Shared waterline surface (S3 dive · S5 breach). Front face = sky mirror, back face = luminous ceiling. */
export function makeWater(size = 300): Mesh {
  const uniforms = {
    uTime: { value: 0 },
    uDeep: { value: new Color(0x0a0e2e) },
    uSky: { value: new Color(0xe9ebf5) },
    uGlow: { value: new Color(C.violet) },
    ...UniformsUtils.clone(UniformsLib.fog),
  }
  const mat = new ShaderMaterial({
    uniforms,
    transparent: true,
    side: DoubleSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vW; varying vec2 vXZ;
      #include <fog_pars_vertex>
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vW = wp.xyz; vXZ = wp.xz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uDeep; uniform vec3 uSky; uniform vec3 uGlow;
      varying vec3 vW; varying vec2 vXZ;
      #include <fog_pars_fragment>
      float wave(vec2 p) {
        return sin(p.x * 2.6 + uTime * 0.9) * 0.4 + sin(p.y * 3.1 - uTime * 0.7) * 0.4
             + sin((p.x + p.y) * 1.7 + uTime * 0.5) * 0.4
             + sin(p.x * 6.3 - p.y * 5.1 + uTime * 1.3) * 0.25;
      }
      void main() {
        float w = wave(vXZ * 0.8);
        vec3 vDir = normalize(cameraPosition - vW);
        float fres = pow(1.0 - abs(vDir.y), 2.2);
        vec3 col;
        if (gl_FrontFacing) {
          col = mix(uDeep * 0.85, uSky, fres * 0.85 + 0.06);
          col += uSky * smoothstep(0.85, 1.3, w) * 0.35;
        } else {
          col = mix(uDeep * 1.4, uGlow * 0.7, fres * 0.5);
          col += uGlow * smoothstep(0.8, 1.3, w) * 0.25;
        }
        float alpha = 0.94 - fres * 0.12;
        gl_FragColor = vec4(col, alpha);
        #include <fog_fragment>
      }`,
    fog: true,
  })
  const m = new Mesh(new PlaneGeometry(size, size), mat)
  m.rotation.x = -Math.PI / 2
  ;(m as any).uniforms = uniforms
  return m
}
