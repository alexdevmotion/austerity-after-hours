import * as T from 'three'
import { elevation } from '../../../carpati/terrain.ts'
import { hash } from '../../../carpati/terrain/field.ts'
import { smooth } from '../../../carpati/terrain/shore.ts'
import { shard } from './scree.ts'
import type { Palette } from './paint.ts'

// Each column carries its own horizontal and downstream coordinates.
// Water accelerates over the lips and breaks up again on the lower shelves.
const sprayVertex = `
 varying vec2 trail;
 varying vec3 course;
 #include <fog_pars_vertex>
 void main(){
   trail=uv;
   course=position;
   vec4 mvPosition=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*mvPosition;
   #include <fog_vertex>
 }
`
const sprayFragment = `
 uniform sampler2D rough;
 uniform float clock,haze;
 varying vec2 trail;
 varying vec3 course;
 #include <fog_pars_fragment>
 void main(){
   float y=trail.y;
   float t=clock*5.7;
   float ch=trail.x;
   float stria=texture2D(rough,vec2(ch*.53,y*.063)*.036).g;
   float sheet=texture2D(rough,vec2(ch*1.7,y*.23-t*.32)*.016).g;
   float air=texture2D(rough,vec2(ch*4.,y*.66-t)*.013+vec2(.3,.2)).b;
   float foam=texture2D(rough,vec2(ch,y*.87-t*1.44)*.012).r;
   float crash=1.-smoothstep(.0,.44,abs(fract(y/24.-.3)-.5));
   float sun=.21*sheet+.13*air+.23*stria+.15*foam+.11*crash;
   vec3 col=mix(vec3(.107,.247,.25),vec3(.923,.993,1.),smoothstep(.047,.544,sun));
   float upper=smoothstep(2083.,2120.,-course.z);
   col=mix(vec3(.109,.324,.359)*(.63+sun),col,.13+.87*upper);
   float edge=1.-smoothstep(.77,1.08,abs(ch)+.29*(sheet-.46));
   float a=edge*(.55+.33*stria+.33*foam)*(1.-smoothstep(2181.,2187.,-course.z));
   gl_FragColor=vec4(col*(.98-.82*haze),a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   #include <fog_fragment>
 }
`

const mistVertex = `
 uniform float clock;
 varying float opacity;
 #include <fog_pars_vertex>
 void main(){
   float t=fract(position.z+clock*position.x);
   float phase=position.z*171.;
   float high=step(0.,position.y);
   vec3 p=mix(vec3(-1061.7,66.,-2176.4),vec3(-1066.,87.,-2154.),high);
   p.x+=sin(phase)*(6.1+2.64*t);
   p.z+=cos(phase)*2.12-5.7*t;
   p.y+=t*(abs(position.y)*1.3+2.)-t*t*3.1;
   opacity=.096*sin(3.141592*t);
   vec4 mvPosition=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*mvPosition;
   gl_PointSize=clamp((1321.+2145.*t)/max(1.,-mvPosition.z),1.,159.);
   #include <fog_vertex>
 }
`
const mistFragment = `
 uniform float haze;
 varying float opacity;
 #include <fog_pars_fragment>
 void main(){
   float a=opacity*(1.-smoothstep(.0,.48,distance(gl_PointCoord,vec2(.5))));
   gl_FragColor=vec4(vec3(.796,.858,.889)*(1.-.81*haze),a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   #include <fog_fragment>
 }
`

const drops = [
  [2053, 139.01],
  [2060, 138.79],
  [2066, 138.37],
  [2072, 137.63],
  [2079, 136.54],
  [2086, 135.74],
  [2096, 135.57],
  [2107, 135.17],
  [2114, 134.29],
  [2119, 132.54],
  [2123, 132.11],
  [2128, 126.82],
  [2134, 124.01],
  [2138, 123.73],
  [2142, 112.51],
  [2145, 107.39],
  [2147, 106.27],
  [2151, 91.74],
  [2154, 89.41],
  [2157, 87.29],
  [2160, 74.59],
  [2163, 72.11],
  [2167, 71.34],
  [2172, 66.59],
  [2175, 65.56],
  [2177, 64.63],
  [2186, 64.46],
]
function channel(v: number) {
  return -1064 + 1.97 * Math.sin(v * 0.127) + 1.87 * Math.sin(v * 0.18) + 2.21 * Math.sin(v * 0.063)
}
function sheets() {
  const xyz: number[] = [],
    uv: number[] = [],
    triangles: number[] = []
  const m = 13
  for (const col of [0, -1, 1]) {
    const levels = col === 0 ? drops : drops.slice(9)
    const start = xyz.length / 3
    for (let j = 0; j < levels.length; j++) {
      const [v, y] = levels[j]
      const path = channel(v)
      const spread =
        (0.46 + 0.54 * smooth(2088, 2107, v)) * (3.05 + 0.71 * Math.sin(v * 0.124) + 1.44 * smooth(2141, 2172, v))
      const offset = col * spread * (1.16 + 0.42 * Math.cos(v * 0.19))
      for (let k = 0; k < m; k++) {
        const w = (k / (m - 1)) * 2 - 1,
          i = start + j * m + k
        const x = path + offset + w * spread * (col === 0 ? 1 : 0.56)
        const z = -v - 0.45 * w - 0.36 * hash(j, k)
        const h = Math.max(
          elevation(x, z) + 0.24,
          y - 0.39 * w * w + 0.27 * hash(k, j - 21) - 0.77 * Math.abs(col),
          64.47
        )
        xyz.push(x, h, z)
        uv.push(w, v + (135 - h) * 0.27)
        if (k && j) triangles.push(i - m - 1, i - m, i, i, i - 1, i - m - 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(triangles)
  geo.computeBoundingSphere()
  return geo
}
function bed(root: T.Group, palette: Palette) {
  const ledges = new T.InstancedMesh(shard(false), palette.mica, 446)
  const p = new T.Object3D(),
    c = new T.Color()
  let n = 0
  function place(x: number, y: number, z: number, width: number, h: number, depth: number, angle: number) {
    p.position.set(x, y, z)
    p.scale.set(width, h, depth)
    p.rotation.set(0.27 * hash(n, 7), angle, 0.19 * hash(41, n), 'YXZ')
    p.updateMatrix()
    ledges.setMatrixAt(n, p.matrix)
    const light = 0.41 + 0.28 * hash(n, 43)
    ledges.setColorAt(n++, c.setRGB(light * 0.88 + 0.05, light, light * 1.02))
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 97; i++) {
      const v = 2111 + i * 0.754
      const l = hash(i + 34, s) + 1
      const x = channel(v) + s * (5 + l * 9)
      const size = 2.2 + 1.86 * hash(i + 23, s + 62) + l * 1.89
      place(
        x,
        elevation(x, -v) - 0.26 * size,
        -v,
        size * 1.38,
        size * 1.21,
        0.97 * size,
        s * 0.35 + hash(i + 31, s) * 0.93
      )
    }
  for (const side of [-1, 1])
    for (let i = 0; i < 44; i++) {
      const v = 2053 + i * 1.35,
        x = channel(v) + side * (3.25 + hash(i, side) * 1.13)
      place(
        x,
        elevation(x, -v) + 0.26 * hash(i, 218),
        -v,
        1.43 + 0.75 * hash(i, 2),
        1.2,
        1.85,
        0.73 * hash(i, 712)
      )
    }
  for (let i = 0; i < 38; i++) {
    const v = 2051 + hash(676, i) * 2.1
    const x = channel(v) + hash(349, i) * 6.7
    place(x, elevation(x, -v) + 2.21 * hash(i + 1, 19), -v, 3.8, 4.2, 3.6, 0.43 * hash(857, i))
  }
  for (const [v, y] of drops.slice(8, -3)) {
    for (let i = 0; i < 4; i++) {
      const x = channel(v) + (i - 1.6) * 2.79
      place(x, y - 2.95 - hash(v, i) * 0.41, -v + 1.1, 3.98, 3.43, 2.4, 0.11 * hash(i, v))
    }
  }
  for (let i = 0; i < 28; i++) {
    const a = (2 * Math.PI * i) / 28,
      x = -1064 + 31 * Math.cos(a),
      z = -2194 + 18 * Math.sin(a)
    const w = 2.19 + 1.2 * hash(i, 131)
    place(x, elevation(x, z) - 0.098, z, w, 1.08 + 0.68 * hash(41, i), 1.85, a)
  }
  ledges.count = n
  ledges.name = 'Cascada Bâlea / praguri'
  ledges.castShadow = ledges.receiveShadow = true
  root.add(ledges)
}

export function cascade(root: T.Group, palette: Palette) {
  const { clock, rough, haze } = palette.common
  function ink(vertexShader: string, fragmentShader: string) {
    return new T.ShaderMaterial({
      uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), clock, rough, haze },
      transparent: true,
      fog: true,
      side: T.DoubleSide,
      depthWrite: false,
      forceSinglePass: true,
      vertexShader,
      fragmentShader,
    })
  }
  bed(root, palette)
  const stream = new T.Mesh(sheets(), ink(sprayVertex, sprayFragment))
  stream.name = 'Urlătoarea Bâlei / praguri de apă'
  root.add(stream)
  const droplets = new T.BufferGeometry()
  const xyz: number[] = []
  for (let i = 0; i < 202; i++) xyz.push(0.32 + 0.26 * hash(i, 2), hash(68, i) * 6, 0.5 + 0.5 * hash(i, 777))
  droplets.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  droplets.boundingSphere = new T.Sphere(new T.Vector3(-1064, 78, -2165), 32)
  const vapour = new T.Points(droplets, ink(mistVertex, mistFragment))
  vapour.name = 'Urlătoarea Bâlei / stropi'
  root.add(vapour)
  return (camera: T.PerspectiveCamera) => {
    vapour.visible = camera.position.distanceToSquared(droplets.boundingSphere!.center) < 430 ** 2
  }
}
