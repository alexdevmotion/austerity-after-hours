import * as T from 'three'
import { pitch } from './layout.ts'
import { lawn } from './pitch.ts'
import { beam } from './stands.ts'

/** Side of the square of real grass that travels with the camera. */
const span = 11.5
const tufts = [0, 6400, 14000] as const

/** Blades standing up out of the lawn, only where a lens can tell. One
 * square of tufts wraps around as the camera moves, so nothing is built or
 * uploaded while running. Not drawn on Performance. */
export function blades(
  root: T.Object3D,
  lamps: { lit: { value: number }; clock: { value: number } },
  quality: number
) {
  const count = tufts[quality]
  if (!count) return () => {}
  let seed = 1965
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const position: number[] = [],
    index: number[] = []
  const each = 8
  for (let i = 0; i < each; i++) {
    const a = (i / each) * Math.PI * 2 + rand(),
      r = 0.1 * Math.sqrt(rand()),
      lean = 0.006 + 0.022 * rand(),
      tall = 0.55 + 0.6 * rand(),
      turn = rand() * Math.PI * 2,
      wide = 0.0024 + 0.0012 * rand()
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r
    const c = Math.cos(turn) * wide,
      s = Math.sin(turn) * wide
    const n = position.length / 3
    // Metres across, but heights are scaled by the tuft.
    position.push(x - s, 0, z + c, x + s, 0, z - c)
    position.push(x + Math.cos(turn) * lean, tall, z + Math.sin(turn) * lean)
    index.push(n, n + 1, n + 2)
  }
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      position.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3
    )
  )
  geo.setIndex(index)
  const tuft = new Float32Array(count * 4)
  for (let i = 0; i < tuft.length; i++) tuft[i] = rand()
  geo.setAttribute('tuft', new T.InstancedBufferAttribute(tuft, 4))
  geo.instanceCount = count
  const centre = { value: new T.Vector2() }
  // Left out of the depth buffer: contact shading would turn every blade
  // into a black dot on the lawn behind it.
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide, depthWrite: false })
  material.name = 'Fire de iarbă'
  material.customProgramCacheKey = () => 'hagi-blades'
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, lamps, { centre, middle: { value: new T.Vector2(pitch.x, pitch.z) } })
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec4 tuft;uniform vec2 centre,middle;uniform float clock,lit;varying vec4 blade;
${lawn.replaceAll('fwidth(d)*.8', '.0')}${beam}`
      )
      .replace(
        '#include <begin_vertex>',
        `vec2 o=tuft.xy*${span.toFixed(1)};
  o+=${span.toFixed(1)}*floor((centre-o)/${span.toFixed(1)}+.5);
  vec2 p=o-middle;
  float far=distance(cameraPosition.xz,o);
  float inside=step(abs(p.x),HALF.x+1.6)*step(abs(p.y),HALF.y+3.4);
  float bare=worn(p);
  float grow=inside*(1.-smoothstep(.2,.5,bare))*(1.-smoothstep(3.6,5.7,distance(centre,o)))*smoothstep(.25,.7,far);
  float tall=(.022+.02*tuft.z)*grow,wide=min(1.,grow*3.);
  float a=tuft.z*6.283,c=cos(a),n=sin(a);
  vec3 transformed=vec3((position.x*c+position.z*n)*wide,position.y*tall,(position.z*c-position.x*n)*wide);
  float breeze=sin(clock*2.3+o.x*.9+o.y*.6)*.5+sin(clock*5.1+o.x*3.1)*.25;
  transformed.x+=position.y*position.y*.006*breeze;
  transformed+=vec3(o.x,.02,o.y);
  float swathe=sign(sin(p.y*3.14159/5.25))*step(abs(p.y),HALF.y)*step(abs(p.x),HALF.x);
  float toEye=normalize(cameraPosition-transformed).z;
  // A blade stands across the light that the ground only catches at a slant.
  vec3 shade=mix(vec3(.19,.27,.08),vec3(.32,.43,.16),position.y)*(.72+.56*tuft.w);
  shade*=1.+swathe*(.1+.17*toEye);
  float line=chalk(p);
  blade=vec4(mix(shade,vec3(1.1,1.1,1.05),line*.8)*mix(1.,beam(transformed),lit),grow);`
      )
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 blade;')
      .replace('#include <color_fragment>', 'if(blade.a<.02)discard;diffuseColor.rgb=blade.rgb;')
      // Both sides of a blade are lit like the lawn they stand in.
      .replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);'
      )
  }
  const mesh = new T.Mesh(geo, material)
  mesh.name = 'Fire de iarbă'
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  mesh.renderOrder = 1
  root.add(mesh)
  const ahead = new T.Vector3()
  return (camera: T.PerspectiveCamera) => {
    const { x, y, z } = camera.position
    const on = y < 7 && Math.abs(x - pitch.x) < pitch.w / 2 + 6 && Math.abs(z - pitch.z) < pitch.d / 2 + 6
    mesh.visible = on
    if (!on) return
    camera.getWorldDirection(ahead).setY(0).normalize()
    // Long lenses look further ahead.
    const reach = 5 + 2.2 * Math.max(0, 40 - camera.fov) * 0.1
    centre.value.set(x + ahead.x * reach, z + ahead.z * reach)
  }
}
