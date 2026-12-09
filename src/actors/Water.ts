import { Color, DoubleSide, Mesh, PlaneGeometry, ShaderMaterial, UniformsLib, UniformsUtils } from 'three'
import { C } from '../materials/Palette'

/** Shared waterline surface (S3 dive · S5 breach). Front face = sky mirror, back face =
 *  luminous ceiling.
 *
 *  Carbon direction: this is structure — a surface, not a character — so it spends nothing.
 *  The three stops were a navy deep, a cool blue-white sky and a violet underglow; all three
 *  are now neutral. What the water actually is in this world is a BLACK MIRROR: the body
 *  falls to carbon, and the surface only declares itself where it turns edge-on to the eye
 *  and picks up the pale horizon, or where a crest catches the key. That grazing band is the
 *  waterline — the one line the whole dive/breach beat is built on — so it is the one thing
 *  here allowed real value. Seen from underneath, the ceiling glows bone: it is the light
 *  above, which is the entire point of the ascent. */
export function makeWater(size = 300): Mesh {
  const uniforms = {
    uTime: { value: 0 },
    // the body of the water — true carbon, so depth resolves to nothing
    uDeep: { value: new Color(C.carbon) },
    // the reflected sky. Smoke, not bone: the sky in this world is carbon, and a full-bone
    // horizon band would lay a white stripe across the frame instead of a waterline.
    uSky: { value: new Color(C.smoke) },
    // the underside — the luminous ceiling you swim up toward. This one is bone.
    uGlow: { value: new Color(C.bone) },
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
          // Underside. The old base term was uDeep alone, which was a dark NAVY and so still
          // read as "water overhead" with no help; carbon has nothing left to read, and
          // looking straight up (fres → 0) the ceiling would resolve to the void. A small
          // constant floor of ceiling-glow keeps the surface present directly above you,
          // which is the entire premise of the ascent — there is light up there.
          col = mix(uDeep * 1.4, uGlow * 0.7, 0.08 + fres * 0.46);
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
