import * as T from 'three'
import { wiperThreshold } from '../../life/weather.ts'

export const carRain = { value: 1 }

type XY = readonly [number, number]
type Blade = { x: number; y: number; from: XY; to: XY; arc: number }
type Field = { left: number; right: number; low: number; high: number; glass: (x: number, y: number) => number }

/** Phase of a physical wipe. The return stroke retraces the same path.
 * Audio uses these same 520 ms half-cycles with a park between strokes. */
export function sweep(time: number, rain = carRain.value) {
  if (rain < wiperThreshold) return 0
  return 0.5 - 0.5 * Math.cos((Math.min(1.04, time % 2.4) * Math.PI) / 0.52)
}

/** The radius of a droplet gives the blade station which can reach it. Solve
 * for that point along the rubber strip, then invert the crank motion. */
function crossing(px: number, py: number, b: Blade) {
  const x = px - b.x,
    y = py - b.y,
    [ax, ay] = b.from,
    dx = b.to[0] - ax,
    dy = b.to[1] - ay
  const rr = x * x + y * y,
    aa = dx * dx + dy * dy,
    ab = dx * ax + dy * ay
  const disc = ab * ab - aa * (ax * ax + ay * ay - rr)
  if (disc < 0 || !aa) return -1
  const root = Math.sqrt(disc)
  const u = (-ab + root) / aa,
    t = u >= 0 && u <= 1 ? u : (-ab - root) / aa
  if (t < 0 || t > 1) return -1
  const vx = ax + t * dx,
    vy = ay + t * dy
  const stroke = Math.atan2(vx * y - vy * x, vx * x + vy * y) / b.arc
  return stroke < 0 || stroke > 1 ? -1 : (0.52 * Math.acos(1 - 2 * stroke)) / Math.PI
}

/** Use the same local XY frame and pivot geometry as the wiper mechanism.
 * One immutable mesh carries the arrival time and wipe phase of every drop. */
export function rainFilm(parent: T.Group, surface: Field, blades: Blade[]) {
  const position: number[] = [],
    timing: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  let seed = 184181
  const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const { left, right, low, high } = surface
  const count = Math.ceil(Math.min(188, (right - left) * (high - low) * 139))
  for (let i = 0; i < count; i++) {
    const x = left + (right - left) * random(),
      y = low + (high - low) * random()
    const phase = blades.map((b) => crossing(x, y, b)).find((t) => t >= 0) ?? -1
    const radius = 0.0011 + 0.0041 * random() ** 2
    const fall = 0.035 + random() * 1.296
    const stretch = 0.86 + random() * 0.55
    const start = position.length / 3
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const a = x + radius * u,
        b = y + radius * v * stretch
      position.push(a, b, surface.glass(a, b))
      timing.push(phase, fall)
      uv.push(u, v)
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('timing', new T.Float32BufferAttribute(timing, 2))
  geo.setIndex(indices)
  const clock = { value: 0 }
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { clock, rainfall: carRain },
    vertexShader: `
      attribute vec2 timing;
      uniform float clock, rainfall;
      varying vec2 point;
      varying float wet;
      void main(){
        float phase=timing.x, last=1.04-phase;
        float age=mod(clock-last,2.4);
        float free=2.4-last+phase;
        wet=phase<0.? .53+.16*cos(clock*2.618+timing.y*27.) :
              smoothstep(timing.y,timing.y+.128,age)*(1.-smoothstep(free-.018,free,age));
        wet*=rainfall;
        point=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 point;
      varying float wet;
      void main(){
        vec2 p=point;
        p.x*=1.+p.y*.071;
        float r=dot(p,p);
        float edge=smoothstep(.22,.62,r)*(1.-smoothstep(.59,.94,r));
        float highlight=1.-smoothstep(.001,.117,dot(p-vec2(-.268,.53),p-vec2(-.268,.53)));
        vec3 color=mix(vec3(.012,.026,.037),vec3(.692,.757,.79),(1.-smoothstep(-.61,.13,p.y)));
        color+=highlight*vec3(1.,.945,.84);
        gl_FragColor=vec4(color,(.31*edge+.66*highlight+.054*(1.-smoothstep(.0,.85,r)))*wet);
        #include <colorspace_fragment>
      }`,
  })
  const film = new T.Mesh(geo, material)
  film.renderOrder = 9
  film.name = 'Windscreen droplets'
  parent.add(film)
  return (time: number) => {
    film.visible = carRain.value > 0.004
    clock.value = time % 2.4
  }
}
