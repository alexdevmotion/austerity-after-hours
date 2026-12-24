import * as T from 'three'

export type Flames = { root: T.Object3D; update(time: number, level: number): void }
type Spot = readonly [number, number, number]

/** Candle flames: one card each, turned to the camera about its wick. */
export function flames(spots: readonly Spot[]): Flames {
  const geo = new T.InstancedBufferGeometry()
  const card = new T.PlaneGeometry(1, 1)
  geo.setIndex(card.index)
  geo.setAttribute('position', card.getAttribute('position'))
  geo.setAttribute('uv', card.getAttribute('uv'))
  geo.setAttribute('wick', new T.InstancedBufferAttribute(new Float32Array(spots.flat()), 3))
  const uniforms = { time: { value: 0 }, level: { value: 0 } }
  const m = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 wick; uniform float time; varying vec2 p; varying float seed;
      void main() {
        seed = wick.x * 7. + wick.z * 3.;
        p = vec2(uv.x * 2. - 1., uv.y);
        vec4 at = modelViewMatrix * vec4(wick, 1.);
        vec3 up = normalize((modelViewMatrix * vec4(0., 1., 0., 0.)).xyz);
        vec3 side = normalize(cross(up, vec3(0., 0., 1.)));
        float sway = .012 * uv.y * uv.y * sin(time * 5.3 + seed) + .006 * uv.y * sin(time * 13.1 + seed * 2.);
        at.xyz += side * (position.x * .13 + sway) + up * ((uv.y - .32) * .16);
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: /* glsl */ `
      uniform float level, time; varying vec2 p; varying float seed;
      void main() {
        float y = (p.y - .22) / .5;
        float tall = 1. + .06 * sin(time * 11. + seed) + .05 * sin(time * 17.3 + seed * 1.7);
        y /= tall;
        float w = .17 * sqrt(max(0., y + .02)) * pow(max(0., 1. - y), .62) * 1.9;
        float body = smoothstep(w, w * .35, abs(p.x)) * step(0., y) * step(y, 1.);
        vec3 c = mix(vec3(.25, .42, 1.) * .5, vec3(1., .62, .2) * 2.4, smoothstep(.02, .3, y));
        c = mix(c, vec3(1., .86, .56) * 4.2, smoothstep(.25, .6, y) * smoothstep(1.05, .55, y));
        float halo = exp(-dot(vec2(p.x, (p.y - .42) * 1.25), vec2(p.x, (p.y - .42) * 1.25)) * 7.);
        halo *= smoothstep(1., .6, abs(p.x)) * smoothstep(0., .15, p.y) * smoothstep(1., .8, p.y);
        gl_FragColor = vec4((c * body + vec3(1., .5, .16) * halo * .2) * level, 1.);
      }`,
  })
  const root = new T.Mesh(geo, m)
  root.name = 'Flăcări'
  root.frustumCulled = false
  root.renderOrder = 6
  return {
    root,
    update(time, level) {
      root.visible = level > 0.01
      uniforms.time.value = time
      uniforms.level.value = Math.min(1, level * 1.2)
    },
  }
}

/** The gas, lit for heat: two crowns of small blue tongues. */
export function gasRing(spots: readonly Spot[]): Flames {
  const n = 18
  const geo = new T.InstancedBufferGeometry()
  const card = new T.PlaneGeometry(0.017, 0.034).translate(0, 0.015, 0)
  geo.setIndex(card.index)
  geo.setAttribute('position', card.getAttribute('position'))
  geo.setAttribute('uv', card.getAttribute('uv'))
  const at: number[] = []
  for (const [x, y, z] of spots)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      at.push(x + 0.046 * Math.cos(a), y - 0.024, z + 0.046 * Math.sin(a), -a + Math.PI / 2)
    }
  geo.setAttribute('jet', new T.InstancedBufferAttribute(new Float32Array(at), 4))
  const uniforms = { time: { value: 0 }, level: { value: 1 } }
  const m = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec4 jet; uniform float time; varying vec2 p;
      void main() {
        p = vec2(uv.x * 2. - 1., uv.y);
        float s = sin(jet.w), c = cos(jet.w);
        vec3 q = position; q.y *= 1. + .16 * sin(time * 21. + jet.w * 5.); q.z += q.y * .55;
        q = vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(jet.xyz + q, 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform float level; varying vec2 p;
      void main() {
        float w = .85 * sqrt(p.y + .03) * (1. - p.y);
        float body = smoothstep(w, w * .2, abs(p.x));
        vec3 c = mix(vec3(.3, .62, 1.6), vec3(.1, .2, 1.1), p.y) + vec3(.8, .9, 1.) * smoothstep(.3, .0, p.y) * .5;
        gl_FragColor = vec4(c * body * level * 1.5, 1.);
      }`,
  })
  const root = new T.Mesh(geo, m)
  root.name = 'Ochiul de aragaz'
  root.frustumCulled = false
  root.renderOrder = 6
  return {
    root,
    update(time, level) {
      root.visible = level > 0.01
      uniforms.time.value = time
      uniforms.level.value = level
    },
  }
}
