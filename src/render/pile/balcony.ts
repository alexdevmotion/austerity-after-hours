import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../city/atlas.ts'
import { launches, type Launch } from '../../pile/rockets.ts'

const { sin, cos, PI, exp, max } = Math
const { smoothstep: smooth } = T.MathUtils

/** One signal rocket, and its paint. */
type Rocket = Launch & { paint: T.Color }
const paints = [new T.Color(1, 0.13, 0.07), new T.Color(0.2, 1, 0.34), new T.Color(1, 0.86, 0.6)]
const rockets: Rocket[] = launches.map((l) => ({ ...l, paint: paints[l.shade] }))
/** Where people stand. Ilie holds the middle, and there is a second row. */
const stands: [number, number][] = [
  [-0.46, 0.36],
  [-0.98, 0.42],
  [0.66, 0.4],
  [-1.52, 0.4],
  [1.24, 0.46],
  [-1.28, 0.98],
  [1.62, 0.98],
  [-1.82, 0.92],
  [1.1, 1.02],
]
export function rail(i: number, ilie: boolean) {
  const s = ilie ? [0.1, 0.38] : stands[i]
  return s && { x: s[0], z: s[1], yaw: 0.1 * sin(i * 2.7) }
}
const climb = 1.35
/** A star on its way: up in a second and a half, then down as slowly as it can. */
function star(r: Rocket, t: number, out: T.Vector3) {
  const s = t - r.at
  const up = 1 - (1 - Math.min(1, max(0, s) / climb)) ** 2
  const down = max(0, s - climb)
  return out.set(r.x + r.lean * up + 0.7 * down, 2 + r.high * up - 2.1 * down - 0.35 * down * down, r.z)
}
const burn = (r: Rocket, t: number) => {
  const s = t - r.at
  if (s < 0 || s > climb + 4.2) return 0
  if (s < climb) return 0.16
  return (
    smooth(s, climb, climb + 0.12) *
    exp(-(s - climb) * 0.32) *
    (1 - smooth(s, climb + 3, climb + 4.2)) *
    (0.9 + 0.1 * sin(t * 37 + r.x))
  )
}
/** All the light the sky throws down, and roughly where it hangs. */
export function skylight(t: number, colour: T.Color, from: T.Vector3) {
  colour.setRGB(0, 0, 0)
  from.set(0, 0, 0)
  let sum = 1e-4
  for (const r of rockets) {
    const b = burn(r, t)
    if (b < 0.02) continue
    colour.r += r.paint.r * b
    colour.g += r.paint.g * b
    colour.b += r.paint.b * b
    from.addScaledVector(star(r, t, at), b)
    sum += b
  }
  from.multiplyScalar(1 / sum)
  return colour
}
const at = new T.Vector3()

function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, colour = true) {
  const c = document.createElement('canvas').getContext('2d')!
  c.canvas.width = w
  c.canvas.height = h
  draw(c)
  const t = new T.CanvasTexture(c.canvas)
  if (colour) t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}
/** Eight floors by eight bays of prefabricated panel, and who is still up. */
function facade() {
  const rng = random(1989)
  const wall = canvas(1024, 1024, (c) => {
    c.fillStyle = '#8d8a83'
    c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = `rgba(${rng() > 0.5 ? '40,38,36' : '210,206,196'},${0.02 + 0.05 * rng()})`
      const w = 4 + 60 * rng() ** 3
      c.fillRect(1024 * rng(), 1024 * rng(), w, 3 + w * rng())
    }
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        const [u, v] = [x * 128, y * 128]
        c.fillStyle = `rgba(${rng() > 0.5 ? '120,112,98' : '92,96,100'},${0.1 + 0.2 * rng()})`
        c.fillRect(u, v, 128, 128)
        // Rain has run from every sill for fifteen years.
        for (let i = 0; i < 9; i++) {
          c.fillStyle = `rgba(38,36,34,${0.05 + 0.09 * rng()})`
          c.fillRect(u + 24 + 80 * rng(), v + 92, 2 + 5 * rng(), 12 + 26 * rng())
        }
        c.fillStyle = '#4b4946'
        c.fillRect(u, v, 128, 3)
        c.fillRect(u, v, 3, 128)
        c.fillStyle = '#b9b5aa'
        c.fillRect(u + 22, v + 22, 84, 68)
        c.fillStyle = '#14181c'
        c.fillRect(u + 27, v + 27, 35, 58)
        c.fillRect(u + 66, v + 27, 35, 58)
        c.fillStyle = '#e9eef2'
        c.fillRect(u + 20, v + 88, 88, 5)
      }
  })
  const lit = canvas(1024, 1024, (c) => {
    c.fillStyle = '#000'
    c.fillRect(0, 0, 1024, 1024)
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        const [u, v] = [x * 128, y * 128]
        const r = rng()
        if (r < 0.34) continue
        const kind = r < 0.7 ? 'bulb' : r < 0.88 ? 'candle' : 'tv'
        for (const s of [27, 66]) {
          const g = c.createLinearGradient(0, v + 27, 0, v + 85)
          const p = { bulb: ['#ffcf86', '#c97a2e'], candle: ['#5c2c10', '#d4742a'], tv: ['#3c5f8f', '#24406e'] }[
            kind
          ]
          g.addColorStop(0, p[0])
          g.addColorStop(1, p[1])
          c.fillStyle = g
          c.fillRect(u + s, v + 27, 35, 58)
          // Net curtains and the folds of heavier ones.
          for (let i = 0; i < 6; i++) {
            c.fillStyle = `rgba(20,10,4,${0.1 + 0.3 * rng()})`
            c.fillRect(u + s + 35 * rng(), v + 27, 1 + 3 * rng(), 58)
          }
        }
        if (rng() < 0.4) {
          // Somebody at the window.
          const w = u + 38 + 46 * rng()
          c.fillStyle = 'rgba(8,5,4,.9)'
          c.beginPath()
          c.arc(w, v + 57, 6, 0, 7)
          c.fill()
          c.fillRect(w - 10, v + 64, 20, 21)
        }
        c.fillStyle = '#000'
        c.fillRect(u + 62, v + 27, 4, 58)
      }
  })
  for (const t of [wall, lit]) t.wrapS = t.wrapT = T.RepeatWrapping
  return { wall, lit }
}
type Block = [x: number, z: number, yaw: number, bays: number, floors: number]
const blocks: Block[] = [
  [-23, -58, 0.05, 12, 8],
  [15, -61, -0.03, 11, 10],
  [50, -74, -0.42, 12, 8],
  [-62, -78, 0.5, 13, 10],
  [-6, -112, 0.02, 14, 11],
  [38, -128, -0.1, 14, 11],
  [-48, -134, 0.16, 15, 9],
]
const bay = 3.2,
  floor = 2.75,
  street = -11.4

const cityVertex = /* glsl */ `
varying vec3 n; varying vec2 vuv; varying vec3 w; attribute float snowy; varying float vsnow;
void main() {
  vuv = uv; vsnow = snowy;
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix;
  #endif
  n = normalize(mat3(m) * normal); vec4 p = m * vec4(position, 1.); w = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * p;
}`
const cityFragment = /* glsl */ `
uniform sampler2D wall, lit; uniform vec3 flare, source, haze; uniform float time;
varying vec3 n; varying vec2 vuv; varying vec3 w; varying float vsnow;
void main() {
  vec3 base = vsnow > .5 ? vec3(.72, .76, .82) : texture2D(wall, vuv).rgb;
  vec3 glow = vsnow > .5 ? vec3(0.) : texture2D(lit, vuv).rgb;
  vec3 to = source - w; float d = length(to); to /= d;
  float l = max(0., dot(n, to)) * .85 + .15;
  vec3 sky = vec3(.0065, .0095, .017) * (1. + 1.6 * max(0., n.y));
  vec3 lamps = vec3(.05, .032, .014) * exp(-max(0., w.y - (${street.toFixed(1)})) * .16);
  vec3 c = base * (sky + lamps + flare * l * 1.35 * smoothstep(150., 15., d));
  c += glow * glow * 1.7 * (.94 + .06 * sin(time * 9. + floor(vuv.x * 8.) * 7. + floor(vuv.y * 8.) * 13.));
  float far = 1. - exp(-length(w - cameraPosition) * .0052);
  gl_FragColor = vec4(mix(c, haze + flare * .05, far), 1.);
}`

function flagPicture() {
  return canvas(768, 512, (c) => {
    const rng = random(22)
    ;['#16357c', '#e7bd1f', '#b81f2a'].forEach((p, i) => {
      c.fillStyle = p
      c.fillRect(i * 256, 0, 256, 512)
    })
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = `rgba(${rng() > 0.5 ? '255,255,255' : '0,0,0'},${0.015 + 0.03 * rng()})`
      if (i % 2) c.fillRect(0, 512 * rng(), 768, 1)
      else c.fillRect(768 * rng(), 0, 1, 512)
    }
    c.strokeStyle = 'rgba(30,20,10,.3)'
    c.lineWidth = 3
    c.strokeRect(5, 5, 758, 502)
    // The coat of arms came out with kitchen scissors.
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = '#000'
    c.beginPath()
    for (let i = 0; i <= 44; i++) {
      const a = (i / 44) * 2 * PI
      const r = 104 + 9 * sin(a * 3 + 1) + 7 * sin(a * 7) + 9 * (rng() - 0.5)
      c.lineTo(384 + r * cos(a), 250 + r * 1.06 * sin(a))
    }
    c.fill()
    // Loose threads.
    c.globalCompositeOperation = 'source-over'
    c.strokeStyle = '#d8b020'
    c.lineWidth = 1.6
    for (let i = 0; i < 26; i++) {
      const a = 2 * PI * rng()
      c.beginPath()
      c.moveTo(384 + 112 * cos(a), 250 + 118 * sin(a))
      c.quadraticCurveTo(
        384 + 98 * cos(a + 0.05),
        250 + 103 * sin(a + 0.05),
        384 + (82 + 14 * rng()) * cos(a + 0.12),
        250 + 92 * sin(a + 0.12)
      )
      c.stroke()
    }
  })
}
/** Painted concrete that has faced north since 1974. */
function render(rng: () => number) {
  return canvas(1024, 1024, (c) => {
    c.fillStyle = '#918b7d'
    c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 260; i++) {
      const [x, y, r] = [1024 * rng(), 1024 * rng(), 30 + 130 * rng()]
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      const ink = rng() > 0.45 ? '54,50,44' : '196,190,174'
      g.addColorStop(0, `rgba(${ink},${0.05 + 0.09 * rng()})`)
      g.addColorStop(1, `rgba(${ink},0)`)
      c.fillStyle = g
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    // Pebbledash.
    for (let i = 0; i < 26000; i++) {
      c.fillStyle =
        rng() > 0.5 ? `rgba(24,22,20,${0.1 + 0.22 * rng()})` : `rgba(226,220,204,${0.06 + 0.16 * rng()})`
      c.fillRect(1024 * rng(), 1024 * rng(), 1 + 2 * rng(), 1 + 2 * rng())
    }
    // What the rain carried down, and the joint between two panels.
    for (let i = 0; i < 70; i++) {
      c.fillStyle = `rgba(36,33,29,${0.03 + 0.07 * rng()})`
      c.fillRect(1024 * rng(), 1024 * rng() * 0.6, 3 + 14 * rng(), 160 + 420 * rng())
    }
    c.fillStyle = 'rgba(30,28,26,.75)'
    c.fillRect(0, 610, 1024, 5)
    c.fillRect(742, 0, 5, 1024)
    c.fillStyle = 'rgba(178,172,160,.5)'
    c.fillRect(0, 616, 1024, 9)
  })
}
const flagVertex = /* glsl */ `
uniform float time; varying vec2 vuv; varying vec3 n; varying vec3 w; varying vec3 along; attribute vec4 gust;
vec3 wave(vec2 q) {
  float t = time * gust.y + gust.x, k = q.x * gust.z;
  float z = k * (.105 * sin(q.x * 4.6 - t * 5.1 + q.y * .9) + .045 * sin(q.x * 9.7 - t * 8.3 - q.y * 2.1) + .05 * sin(q.y * 3. + t * 2.));
  return vec3(q.x - .06 * k, q.y - .1 * k * q.x + .02 * sin(t * 2. + q.x * 3.), z);
}
void main() {
  vuv = uv; vec2 q = position.xy; vec3 p = wave(q);
  vec3 dx = wave(q + vec2(.02, 0.)) - p, dy = wave(q + vec2(0., .02)) - p;
  mat4 m = modelMatrix * instanceMatrix; n = normalize(mat3(m) * cross(dx, dy)); along = mat3(m) * dx;
  vec4 at = m * vec4(p, 1.); w = at.xyz; gl_Position = projectionMatrix * viewMatrix * at;
}`
const flagFragment = /* glsl */ `
uniform sampler2D cloth; uniform float time; uniform vec3 flare, source, room, haze; varying vec2 vuv; varying vec3 n; varying vec3 w; varying vec3 along;
void main() {
  vec4 c = texture2D(cloth, vuv); if (c.a < .5) discard;
  // Creases too small for the mesh: they run down from the pole and shake.
  float bend = vuv.x * 21. + 3.2 * sin(vuv.y * 4.3 + time * 1.1) - time * 4.4, slack = .25 + .75 * vuv.x;
  float crease = slack * (.62 * cos(bend) + .38 * cos(bend * 2.3 + vuv.y * 9. + 1.7));
  vec3 to = normalize(source - w), eye = normalize(cameraPosition - w), m = dot(n, eye) < 0. ? -n : n;
  m = normalize(m + .42 * crease * normalize(along) + .1 * crease * vec3(0., 1., 0.));
  float front = max(0., dot(m, to)), through = max(0., -dot(m, to));
  vec3 l = vec3(.012, .017, .03) + flare * (front * 1.1 + through * .6 + .06) + room * (.3 + .7 * max(0., m.z));
  l *= .84 + .16 * crease;
  l /= 1. + .5 * dot(l, vec3(.34));
  float far = 1. - exp(-length(w - cameraPosition) * .0052), sheen = pow(1. - abs(dot(m, eye)), 3.);
  gl_FragColor = vec4(mix(c.rgb * c.rgb * l * 1.05 + c.rgb * l * .16 + l * .05 * sheen, haze, far), 1.);
}`

/** The night of 31 December from the balcony, in the metres of the plot. The
 * rail is at z = 0 and the city lies towards −z. */
export class Balcony {
  readonly root = new T.Group()
  private readonly uniforms = {
    time: { value: 0 },
    flare: { value: new T.Color() },
    source: { value: new T.Vector3() },
    haze: { value: new T.Color(0.0085, 0.0115, 0.02) },
    room: { value: new T.Color(0.2, 0.1, 0.035) },
  }
  private readonly from = new T.Vector3()
  private readonly trails: T.InstancedMesh
  private readonly o = new T.Object3D()
  private readonly c = new T.Color()
  readonly colour = new T.Color()
  constructor() {
    const { root, uniforms } = this
    root.name = 'Balconul'
    const rng = random(31)
    const { wall, lit } = facade()
    const own = { ...uniforms, wall: { value: wall }, lit: { value: lit } }
    const city = new T.ShaderMaterial({
      uniforms: own,
      vertexShader: cityVertex,
      fragmentShader: cityFragment,
      side: T.DoubleSide,
    })
    const mark = (g: T.BufferGeometry, snowy: number) => {
      g.setAttribute(
        'snowy',
        new T.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(snowy), 1)
      )
      return g.index ? g.toNonIndexed() : g
    }
    const walls: T.BufferGeometry[] = []
    const parapets: T.Matrix4[] = []
    const o = this.o
    for (const [k, [x, z, yaw, bays, floors]] of blocks.entries()) {
      const w = bays * bay,
        h = floors * floor + 1.1
      const box = new T.BoxGeometry(w, h, 11)
      const uv = box.getAttribute('uv') as T.BufferAttribute
      for (let i = 0; i < uv.count; i++) {
        const side = i < 8
        uv.setXY(i, (uv.getX(i) * (side ? 3 : bays)) / 8 + k * 0.375, (uv.getY(i) * h) / floor / 8 + k * 0.25)
      }
      box.translate(0, h / 2 + street, 0)
      const roof = new T.BoxGeometry(w + 0.5, 0.3, 11.5).translate(0, h + street + 0.1, 0)
      const hut = new T.BoxGeometry(4, 2.6, 4).translate(w * 0.2, h + street + 1.4, 0)
      o.position.set(x, 0, z)
      o.rotation.set(0, yaw, 0)
      o.scale.setScalar(1)
      o.updateMatrix()
      for (const [g, s] of [
        [box, 0],
        [roof, 1],
        [hut, 1],
      ] as const)
        walls.push(mark(g, s).applyMatrix4(o.matrix))
      const base = o.matrix.clone()
      for (let f = 1; f < floors; f++)
        for (let b = 1; b < bays; b += 3 + (k % 2)) {
          o.position.set((b + 0.5) * bay - w / 2, street + f * floor + 0.72, 6.1)
          o.rotation.set(0, 0, 0)
          o.updateMatrix()
          parapets.push(base.clone().multiply(o.matrix))
        }
    }
    root.add(new T.Mesh(mergeGeometries(walls), city))
    // Loggias: a parapet, a slab and the snow that nobody swept.
    const loggia = mergeGeometries([
      mark(new T.BoxGeometry(bay * 0.94, 0.95, 0.09).translate(0, 0, 0.55), 0),
      mark(new T.BoxGeometry(bay * 0.94, 0.14, 1.2).translate(0, -0.54, 0), 0),
      mark(new T.BoxGeometry(bay * 0.95, 0.07, 0.16).translate(0, 0.5, 0.55), 1),
    ])
    const plain = loggia.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < plain.count; i++) plain.setXY(i, 0.012 + 0.06 * plain.getX(i), 0.985)
    const rows = new T.InstancedMesh(loggia, city, parapets.length)
    parapets.forEach((m, i) => rows.setMatrixAt(i, m))
    rows.frustumCulled = false
    root.add(rows)

    // The boulevard, the snow on it, and everybody who came down.
    const road = mark(new T.PlaneGeometry(260, 220).rotateX(-PI / 2).translate(0, street, -90), 1)
    const banks: T.BufferGeometry[] = [road]
    for (let i = 0; i < 26; i++) {
      const s = 0.8 + 0.5 * rng()
      const car =
        i % 3
          ? new T.SphereGeometry(1, 10, 6).scale(2.1 * s, 0.82, 0.95)
          : new T.SphereGeometry(1, 9, 5).scale(2.6 * s, 0.5, 1.4 * s)
      banks.push(mark(car.translate(-60 + 130 * rng(), street + 0.35, -40 - 9 * (i % 2) + 2 * rng()), 1))
    }
    root.add(new T.Mesh(mergeGeometries(banks), city))
    const figure = mergeGeometries([
      mark(new T.CapsuleGeometry(0.24, 0.95, 3, 7).translate(0, 0.72, 0), 0),
      mark(new T.SphereGeometry(0.15, 8, 6).translate(0, 1.6, 0), 0),
    ])
    const plainer = figure.getAttribute('uv') as T.BufferAttribute
    for (let i = 0; i < plainer.count; i++) plainer.setXY(i, 0.26, 0.6)
    const crowd = new T.InstancedMesh(figure, city, 170)
    const sparks: number[] = []
    for (let i = 0; i < 170; i++) {
      const a = rng() * 2 * PI,
        r = 11 * Math.sqrt(rng())
      o.position.set(-3 + 1.7 * r * cos(a), street, -27 + 0.75 * r * sin(a))
      o.rotation.set(0, a, 0)
      o.scale.setScalar(0.92 + 0.16 * rng())
      o.updateMatrix()
      crowd.setMatrixAt(i, o.matrix)
      if (i % 3 === 0) sparks.push(o.position.x + 0.2, street + 1.35 + 0.5 * rng(), o.position.z + 0.2)
    }
    crowd.frustumCulled = false
    root.add(crowd)
    for (const [x, z] of [
      [-18, -33],
      [13, -34],
      [34, -36],
    ])
      sparks.push(x, street + 6.2, z)
    const lights = new T.BufferGeometry()
    lights.setAttribute('position', new T.Float32BufferAttribute(sparks, 3))
    root.add(new T.Points(lights, glimmer(uniforms.time)))

    const flags = new T.PlaneGeometry(1, 0.667, 44, 28).translate(0.5, 0, 0)
    const poles: [number, number, number, number, number, number][] = [
      // x, y, z, yaw, size, how freely it flies
      [0.62, 1.86, -0.72, 0.1, 1.5, 1],
      [-15.4, 2.5, -50.6, 0.3, 3, 1.1],
      [9.3, 5.3, -53.6, -0.1, 3, 0.9],
      [20.8, -0.4, -53.9, 0.2, 3, 1],
      [-28.8, 7.9, -50, 0.1, 3, 1],
      [-5.6, street + 3.1, -25, 0.2, 2.1, 1.2],
      [1.4, street + 2.9, -28, -0.2, 2.1, 1.1],
    ]
    flags.setAttribute(
      'gust',
      new T.InstancedBufferAttribute(
        new Float32Array(poles.flatMap((p, i) => [i * 2.7, 0.9 + 0.1 * (i % 3), p[5], 0])),
        4
      )
    )
    const flag = new T.InstancedMesh(
      flags,
      new T.ShaderMaterial({
        uniforms: { ...uniforms, cloth: { value: flagPicture() } },
        vertexShader: flagVertex,
        fragmentShader: flagFragment,
        side: T.DoubleSide,
      }),
      poles.length
    )
    poles.forEach(([x, y, z, yaw, size], i) => {
      o.position.set(x, y, z)
      o.rotation.set(0, yaw, 0)
      o.scale.setScalar(size)
      o.updateMatrix()
      flag.setMatrixAt(i, o.matrix)
    })
    flag.frustumCulled = false
    flag.name = 'Drapele'
    root.add(flag)

    // Our own balcony: iron, a board for the jars, and snow with a hand in it.
    const iron = new T.MeshStandardMaterial({
      name: 'Balustradă',
      color: 0x2d3a3c,
      roughness: 0.55,
      metalness: 0.3,
    })
    const bars: T.BufferGeometry[] = [
      new T.BoxGeometry(4.6, 0.045, 0.06).translate(0, 1.02, 0),
      new T.BoxGeometry(4.6, 0.035, 0.04).translate(0, 0.14, 0),
    ]
    for (let i = 0; i < 34; i++)
      bars.push(new T.BoxGeometry(0.016, 0.88, 0.016).translate(-2.24 + i * 0.136, 0.58, 0))
    bars.push(
      new T.CylinderGeometry(0.017, 0.019, 2.9, 8).rotateZ(0.04).rotateX(-0.2).translate(0.56, 1.05, -0.42)
    )
    const rail = new T.Mesh(mergeGeometries(bars), iron)
    const white = new T.MeshStandardMaterial({ name: 'Zăpadă', color: 0xdfe6ee, roughness: 0.9 })
    const heap: T.BufferGeometry[] = [new T.PlaneGeometry(4.6, 1.3).rotateX(-PI / 2).translate(0, 0.01, 0.62)]
    for (let i = 0; i < 40; i++) {
      const x = -2.25 + i * 0.115
      if (i > 13 && i < 18) continue
      heap.push(
        new T.SphereGeometry(1, 8, 5).scale(0.085, 0.036 + 0.014 * sin(i * 2.1), 0.045).translate(x, 1.05, 0)
      )
    }
    const snow = new T.Mesh(mergeGeometries(heap), white)
    const jar = new T.InstancedMesh(
      new T.LatheGeometry(
        [
          [0.001, 0],
          [0.055, 0.004],
          [0.06, 0.02],
          [0.06, 0.13],
          [0.04, 0.155],
          [0.042, 0.175],
          [0.001, 0.177],
        ].map(([x, y]) => new T.Vector2(x, y)),
        14
      ),
      new T.MeshStandardMaterial({ name: 'Murături', color: 0x5d6b2c, roughness: 0.12 }),
      9
    )
    for (let i = 0; i < 9; i++) {
      o.position.set(-2.1 + 0.15 * (i % 5), 0.02 + (i > 4 ? 0.18 : 0), 0.13 + 0.02 * sin(i * 3))
      o.rotation.set(0, i, 0)
      o.scale.setScalar(1)
      o.updateMatrix()
      jar.setMatrixAt(i, o.matrix)
    }
    // The wall they came out of, and the room behind it by candlelight.
    const panel = new T.MeshStandardMaterial({ name: 'Panou', map: render(rng), roughness: 0.95 })
    const part = (w: number, h: number, x: number, y: number) => {
      const g = new T.BoxGeometry(w, h, 0.12).translate(x, y, 1.42)
      const p = g.getAttribute('position'),
        uv = g.getAttribute('uv') as T.BufferAttribute
      for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 6 + 0.5, p.getY(i) / 6)
      return g
    }
    const back = new T.Mesh(
      mergeGeometries([
        part(1, 4.4, -2.7, 2.1),
        part(0.5, 4.4, -1, 2.1),
        part(0.95, 0.95, -1.725, 0.38),
        part(0.95, 2.3, -1.725, 3.15),
        part(2.6, 4.4, 2.25, 2.1),
        part(1.7, 2.2, 0.1, 3.2),
      ]),
      panel
    )
    // White paint on the door and the window, from a year when there was paint.
    const frames: T.BufferGeometry[] = []
    const bar = (w: number, h: number, x: number, y: number) =>
      frames.push(new T.BoxGeometry(w, h, 0.09).translate(x, y, 1.39))
    for (const x of [-0.72, 0.92]) bar(0.07, 2.12, x, 1.06)
    bar(1.7, 0.07, 0.1, 2.12)
    for (const x of [-2.17, -1.725, -1.28]) bar(0.055, 1.16, x, 1.43)
    for (const y of [0.88, 1.98]) bar(0.95, 0.06, -1.725, y)
    frames.push(new T.BoxGeometry(1.05, 0.035, 0.2).translate(-1.725, 0.84, 1.33))
    const joinery = new T.Mesh(
      mergeGeometries(frames),
      new T.MeshStandardMaterial({ name: 'Tâmplărie', color: 0xc9c5b8, roughness: 0.6 })
    )
    const inside = new T.Mesh(
      mergeGeometries([
        new T.PlaneGeometry(1.7, 2.15).rotateY(PI).translate(0.1, 1.07, 1.5),
        new T.PlaneGeometry(0.95, 1.16).rotateY(PI).translate(-1.725, 1.43, 1.46),
      ]),
      new T.MeshBasicMaterial({
        map: canvas(128, 160, (c) => {
          const g = c.createRadialGradient(58, 104, 4, 58, 96, 110)
          g.addColorStop(0, '#ffd08a')
          g.addColorStop(0.16, '#d07a30')
          g.addColorStop(0.5, '#5a2c12')
          g.addColorStop(1, '#170a05')
          c.fillStyle = g
          c.fillRect(0, 0, 128, 160)
          for (let i = 0; i < 26; i++) {
            c.fillStyle = `rgba(20,8,2,${0.06 + 0.16 * rng()})`
            c.fillRect(128 * rng(), 0, 1 + 4 * rng(), 160)
          }
        }),
      })
    )
    root.add(inside)
    for (const m of [rail, snow, jar, back, joinery]) {
      m.castShadow = m.receiveShadow = true
      root.add(m)
    }

    // Sky: low cloud that takes the colour of whatever burns under it.
    const sky = new T.Mesh(
      new T.SphereGeometry(300, 24, 14),
      new T.ShaderMaterial({
        uniforms,
        side: T.BackSide,
        depthWrite: false,
        vertexShader:
          'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: /* glsl */ `
          uniform vec3 flare, source, haze; uniform float time; varying vec3 d;
          float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
          float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
          void main() {
            vec3 v = normalize(d); vec2 p = v.xz / max(.08, v.y + .12) * 1.6 + time * .01;
            float c = n(p) * .5 + n(p * 2.1) * .28 + n(p * 4.3) * .14 + n(p * 9.) * .08;
            vec3 base = mix(haze * 1.5, vec3(.004, .006, .012), smoothstep(0., .6, v.y));
            base += vec3(.02, .013, .008) * exp(-max(0., v.y) * 9.) + c * c * vec3(.012, .013, .017);
            float near = max(0., dot(v, normalize(source - vec3(0., 1.5, 1.))));
            base += flare * (pow(near, 60.) * .16 + pow(near, 9.) * .07 + .016) * (.35 + 1.1 * c);
            gl_FragColor = vec4(base, 1.);
          }`,
      })
    )
    sky.renderOrder = -10
    root.add(sky)

    // Stars and their smoke: soft discs, brightest first in the row.
    this.trails = new T.InstancedMesh(new T.PlaneGeometry(1, 1), puff(), rockets.length * 15)
    this.trails.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.trails.frustumCulled = false
    this.trails.renderOrder = 8
    root.add(this.trails)
    root.add(flakes(uniforms))
    root.traverse((m) => {
      m.matrixAutoUpdate = false
    })
  }
  /** Returns where the brightest star hangs, for the lamp that stands in for it. */
  update(t: number, camera: T.Camera) {
    const { uniforms: u, o, c, trails } = this
    u.time.value = t
    skylight(t, this.colour, this.from)
    u.flare.value.copy(this.colour).multiplyScalar(0.8)
    // The shaders work in the metres of the world.
    this.root.updateWorldMatrix(true, false)
    u.source.value.copy(this.from).applyMatrix4(this.root.matrixWorld)
    const turn = this.root.getWorldQuaternion(new T.Quaternion()).invert().multiply(camera.quaternion)
    let i = 0
    for (const r of rockets)
      for (let k = 0; k < 15; k++, i++) {
        const age = k === 0 ? 0 : k * 0.11
        const b = burn(r, t)
        const s = t - r.at - age
        if (b <= 0 || s < 0) o.scale.setScalar(0)
        else {
          star(r, t - age, o.position)
          o.position.x += 0.25 * age * age * 3
          o.scale.setScalar(k === 0 ? (t - r.at < climb ? 2 : 15) : 0.7 + 0.3 * k)
        }
        o.quaternion.copy(turn)
        o.updateMatrix()
        trails.setMatrixAt(i, o.matrix)
        if (k === 0) c.copy(r.paint).multiplyScalar(7 * b)
        else
          c.copy(r.paint)
            .lerp(new T.Color(1, 0.8, 0.6), 0.25)
            .multiplyScalar(0.55 * b * (1 - k / 15))
        trails.setColorAt(i, c)
      }
    trails.instanceMatrix.needsUpdate = true
    trails.instanceColor!.needsUpdate = true
    return this.from
  }
}
function puff() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 p; varying vec3 c;
      void main() { p = uv * 2. - 1.; c = instanceColor; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      varying vec2 p; varying vec3 c;
      void main() {
        float r = dot(p, p), l = max(c.r, max(c.g, c.b));
        float core = exp(-r * 90.) * step(.9, l) * 3.;
        gl_FragColor = vec4(c * (exp(-r * 6.) * (l > .9 ? .22 : 1.) + core) * smoothstep(1., .5, r) + vec3(core) * .5 * l, 1.);
      }`,
  })
}
/** Candles in the crowd and three street lamps that work. */
function glimmer(time: { value: number }) {
  return new T.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float time; varying float s;
      void main() {
        s = .8 + .2 * sin(time * 11. + position.x * 9.); float lamp = step(${(street + 4).toFixed(1)}, position.y);
        vec4 q = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; s *= 1. + 2. * lamp;
        gl_PointSize = projectionMatrix[1][1] * 160. * (1. + 5. * lamp) / -q.z;
      }`,
    fragmentShader: /* glsl */ `
      varying float s;
      void main() { vec2 p = gl_PointCoord * 2. - 1.; float r = dot(p, p); gl_FragColor = vec4(vec3(1., .56, .2) * s * (exp(-r * 5.) * .5 + exp(-r * 60.) * 2.) * smoothstep(1., .6, r), 1.); }`,
  })
}
function flakes(uniforms: { time: { value: number }; flare: { value: T.Color } }) {
  const rng = random(5)
  const g = new T.BufferGeometry()
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      new Float32Array(900 * 3).map((_, i) => (rng() - 0.5) * [16, 9, 14][i % 3] + [0, 1, -7][i % 3]),
      3
    )
  )
  const m = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        uniform float time; varying float a;
        void main() {
          vec3 p = position; p.y = mod(p.y - time * .62 + 3.5, 9.) - 3.5; p.x += .3 * sin(time * .7 + position.z * 3.) + mod(time * .25, 1.) * 0.;
          vec4 q = modelViewMatrix * vec4(p, 1.); a = smoothstep(.5, 1.6, -q.z) * smoothstep(-3.5, -2.5, p.y) * smoothstep(5.5, 4.5, p.y);
          gl_Position = projectionMatrix * q; gl_PointSize = projectionMatrix[1][1] * 6.5 / -q.z;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 flare; varying float a;
        void main() { float r = length(gl_PointCoord * 2. - 1.); gl_FragColor = vec4(vec3(.05, .055, .07) + flare * .5, a * .7 * smoothstep(1., .2, r)); }`,
    })
  )
  m.frustumCulled = false
  m.renderOrder = 9
  return m
}
