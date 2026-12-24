import * as T from 'three'
import type { P } from '../forms.ts'
import { Coach, black, iron, chrome, parked, tau } from './fabrication.ts'
import type { Profile } from './profiles.ts'
import { DamageRig, type VehicleDamage } from './damage.ts'
import { parts } from './parts.ts'

export type MirrorProfile = Pick<
  Profile,
  'vintage' | 'wide' | 'pickup' | 'belt' | 'doorStart' | 'modern' | 'side' | 'color' | 'size'
> &
  Partial<Pick<Profile, 'fit'>>

/** One mounting for the door shell, outer lip and reflected image. The
 * portrait mirror on the Papuc is carried on both ends of a tubular stalk. */
function mounting(p: MirrorProfile, s: number) {
  const x = s * (p.vintage ? 0.912 : p.wide - (p.fit?.flare ?? 0) + (p.pickup ? 0.102 : 0.073))
  const y = p.vintage ? 0.953 : p.belt(p.doorStart) + (p.pickup ? 0.154 : 0.102)
  const z = p.vintage ? -0.753 : p.doorStart + (p.pickup ? 0.122 : 0.134)
  const width = p.vintage ? 0.084 : p.pickup ? 0.071 : 0.094,
    height = p.vintage ? 0.052 : p.pickup ? 0.116 : 0.056
  const depth = p.vintage ? 0.066 : p.pickup ? 0.047 : 0.079
  const exponent = p.vintage ? 0.885 : p.pickup ? 0.23 : p.modern ? 0.49 : 0.67
  const a = -s * (s === -1 ? 0.255 : 0.413),
    sin = Math.sin(a),
    cos = Math.cos(a)
  const power = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), exponent)
  const shape = (u: number) => [power(Math.cos(u * tau)), power(Math.sin(u * tau))]
  const project = (u: number, v: number, d: number): P => [
    x + width * u * cos + d * sin,
    y + height * v,
    z - width * u * sin + d * cos,
  ]
  return { x, y, z, depth, shape, project, width, height }
}

export function wingMirror(f: Coach, p: MirrorProfile, s: number) {
  const { x, y, z, depth, shape, project } = mounting(p, s)
  const anchor = p.vintage
    ? ([s * 0.771, 0.848, -0.788] as P)
    : p.side(s, p.doorStart + 0.085, p.belt(p.doorStart))
  f.rod(iron, anchor, [x, y, z - 0.03], p.pickup ? 0.021 : 0.014, 7, 0.47)
  if (p.pickup) f.rod(iron, [x, y - 0.144, z - 0.035], [x, y + 0.161, z - 0.035], 0.012, 6, 0.27)
  const count = f.detailed ? 28 : 12
  const ring = (color: number, bands: number[][], finish: number) => {
    f.grid(
      color,
      count,
      bands.length - 1,
      (u, v) => {
        const [a, b] = shape(u)
        const [r, d] = bands[Math.round(v * (bands.length - 1))]
        return project(a * r, b * r, d)
      },
      finish
    )
  }
  ring(
    p.modern && !p.pickup ? p.color : black,
    [
      [0, -depth],
      [0.74, -depth * 0.88],
      [0.97, -depth * 0.47],
      [1, -0.005],
      [0.94, 0],
    ],
    0.218
  )
  ring(
    p.vintage ? chrome : iron,
    [
      [0.95, -0.0004],
      [0.924, 0.002],
      [0.89, 0],
    ],
    p.vintage ? 0.55 : 0.263
  )
  ring(
    black,
    [
      [0.895, 0],
      [0.86, -0.003],
    ],
    0.065
  )
  ring(
    0x687278,
    [
      [0.872, -0.003],
      [0, -0.002],
    ],
    f.detailed ? parked(0.63) : 0.63
  )
}

/** Glass of a door mirror as the bake measured it. */
export type MirrorFace = { s: -1 | 1; at: P; size: [number, number]; out: P }
function measured({ s, at, size, out }: MirrorFace) {
  const [w, h] = size,
    n = new T.Vector3(...out),
    across = new T.Vector3(0, 1, 0).cross(n).normalize(),
    up = n.clone().cross(across)
  // A rounded rectangle, a hair in front of the glass.
  const shape = (u: number) => {
    const power = (v: number) => Math.sign(v) * Math.abs(v) ** 0.45
    return [power(Math.cos(u * tau)), power(Math.sin(u * tau))]
  }
  const project = (u: number, v: number, d: number): P => {
    const p = new T.Vector3(...at)
      .addScaledVector(across, u * w * 1.06)
      .addScaledVector(up, v * h * 1.06)
      .addScaledVector(n, d + 0.0065)
    return [p.x, p.y, p.z]
  }
  return { s, shape, project, width: w, height: h }
}

/** The rear camera already covers both lanes. Sample its two outer fields
 * with a convex distortion, folded into one draw for both door mirrors. */
export function wingGlass(
  p: MirrorProfile,
  body: T.Group,
  group: T.Group,
  highCab = false,
  faces?: readonly MirrorFace[]
) {
  const position: number[] = [],
    uv: number[] = [],
    side: number[] = [],
    indices: number[] = []
  const frames = faces?.map(measured) ?? [-1, 1].map((s) => ({ s, ...mounting(p, s) }))
  for (const { s, shape, project, width, height } of frames) {
    const start = position.length / 3
    function add(x: number, y: number) {
      side.push(s < 0 ? parts.mirrorLeft : parts.mirrorRight)
      position.push(...project(x * 0.866, y * 0.866, -0.0026 + 0.002 * (1 - x * x - y * y)))
      uv.push(0.5 - s * 0.239 - (x * 0.41 * (width / height)) / 3.48, 0.5 + y * 0.41)
    }
    add(0, 0)
    for (let i = 0; i < 28; i++) {
      const [x, y] = shape(i / 28)
      add(x, y)
      indices.push(start, start + i + 1, start + ((i + 1) % 28) + 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('part', new T.Float32BufferAttribute(side, 1))
  geo.setIndex(indices)
  const source = { value: null as T.Texture | null }
  const material = new T.ShaderMaterial({
    uniforms: { rear: source },
    vertexShader: `
      varying vec2 pane;
      void main(){
        pane=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 pane;
      uniform sampler2D rear;
      void main(){
        vec2 center=vec2(pane.x<.5?.261:.739,.5);
        vec2 p=pane-center;
        vec2 tile=center+p*(.894+.68*dot(p,p));
        vec3 traffic=texture2D(rear,tile).rgb;
        float dust=fract(sin(dot(floor(pane*251.),vec2(29.72,13.849)))*2593.3);
        vec3 color=traffic*vec3(.69,.78,.85)*(.91+.14*dust);
        color+=vec3(.018,.021,.024)*(.44+.78*dust+1.-tile.y);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  })
  const mirrors = new T.Mesh(geo, material)
  mirrors.name = 'Wing mirrors'
  mirrors.onBeforeRender = () => {
    source.value = body.userData.rearTexture ?? null
  }
  group.add(mirrors)
  const rig = new DamageRig(highCab ? 'van' : 'dacia', p.vintage ? undefined : p.size)
  // The housing outside is what falls on the road.
  rig.sheds = false
  rig.register(mirrors)
  return (damage: VehicleDamage) => rig.update(damage)
}
