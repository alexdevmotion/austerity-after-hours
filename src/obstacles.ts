import type { Actor, Physics, Cargo } from './physics.ts'
import { afi, distance, garage, kiosks, sites, start, type Box, type Pose, type PropKind } from './world.ts'

export const lamps: [number, number, number, number][] = []
for (let a = -4; a <= 4; a++)
  for (let b = -12; b < 12; b++)
    for (const sign of [-1, 1]) {
      const x = a * 100 + sign * 7.94,
        z = ((b + 0.5) * 100) / 3
      lamps.push([x, z, -sign, 0], [z, x, 0, -sign])
    }

export const contacts: Pose[] = [
  { ...sites.brief, yaw: 2.45 },
  { ...sites.alex, yaw: -Math.PI / 2 },
  { ...sites.nicu, yaw: Math.PI / 2 },
  ...Array.from({ length: 10 }, (_, i) => ({
    ...afi(19 + (i % 5) * 1.72, i < 5 ? 22.94 + Math.sin(i) * 0.43 : 29.01 + Math.sin(i) * 0.43),
    yaw: i < 5 ? Math.PI : 0,
  })),
]

export const facade: Box[] = [
  { x: 16.5, z: 19, w: 1, d: 10 },
  { x: 16.5, z: 34, w: 1, d: 12 },
  { x: 25, z: 14.5, w: 18, d: 1 },
  { x: 25, z: 39.5, w: 18, d: 1 },
  { x: 33.5, z: 27, w: 1, d: 26 },
]
// Leave a metre of walking space beside the north sofa.
export const workDesks = [
  { x: 26.5, z: 18 },
  { x: 26.5, z: 20 },
  { x: 22, z: 36 },
]
const inside = (x: number, z: number, w: number, d: number, height = 4.8, floor = 0, kind = 'metal'): Box => ({
  ...afi(x, z),
  w,
  d,
  height,
  floor,
  kind,
})
const fitting = (id: string, kind: PropKind, box: Box): Box => ({ ...box, prop: { id, kind } })
export const houseWalls: Box[] = [
  // Shutter slats, notices and mullions stand proud of the west wall.
  // Keep the corridor edge fixed and extend just the pavement side.
  ...facade.map((b) => {
    const trim = b.x === 16.5 ? 0.4 : 0
    return inside(b.x - trim / 2, b.z, b.w + trim, b.d, 42, -1, 'glass')
  }),
  ...[14.3, 20, 23.9, 28.1, 32, 36, 39.7].map((z) => inside(15.84, z, 0.52, 0.45)),
  ...[21.2, 30.8].map((z) => fitting('afi:canopy:' + z, 'pole', inside(14.47, z, 0.14, 0.14, 3.68))),
  inside(14.98, 17.26, 1.43, 4.52, 2.2),
  inside(28.1, 26, 1.68, 6),
  fitting('afi:storage', 'cabinet', inside(24, 19, 3, 4, 1)),
  fitting('afi:bench', 'bench', inside(22, 36, 6, 1.51, 1.2, 0, 'wood')),
  ...[21.5, 30.5].map((z) => inside(22, z, 0.62, 0.62)),
  inside(16.6, 26, 1.05, 4, 4.8, 1),
  fitting('reception', 'cabinet', inside(28, 26, 1.7, 6.16, 1.875, 1)),
  ...workDesks.map(({ x, z }) => fitting('afi:desk:' + z, 'bench', inside(x, z, 3, 1.36, 1.53, 1, 'wood'))),
  ...[-1, 1].flatMap((side) => [
    inside(27.5, 26 + side * 6.49, 0.22, 6.8),
    fitting('afi:planter:26:' + side, 'planter', inside(26, 26 + side * 4.85, 0.9, 0.9, 1.26)),
    fitting('afi:planter:30:' + side, 'planter', inside(30, 26 + side * 4.85, 0.9, 0.9, 1.26, 1)),
    fitting('afi:rack:' + side, 'cabinet', inside(31.3, 26 + side * 3.82, 0.89, 1.16, 2.98, 1)),
    fitting('afi:sofa:' + side, 'bench', inside(21, 26 + side * 5.09, 5.95, 1.45, 0.94, 1, 'wood')),
  ]),
  ...kiosks.map((p, i) =>
    fitting('relay:' + i, 'cabinet', { ...p, w: 1.34, d: 0.76, height: 2.4, kind: 'metal' })
  ),
  fitting('tvr', 'cabinet', { ...sites.tower, w: 1.65, d: 0.75, height: 2, kind: 'metal' }),
  ...lamps.map(([x, z], lamp) => ({ lamp, x, z, w: 0.22, d: 0.22, height: 6.5, kind: 'metal' })),
]

/** Solid but movable cargo. Keep the two central traffic lanes and mission
 * handoffs clear. A fixed seed keeps the street dressing stable across loads. */
export function scatterCargo(space: Physics) {
  const list: Actor[] = []
  const protectedSites = [garage, start, ...kiosks, ...Object.values(sites)]
  function put(kind: Cargo, x: number, z: number, yaw: number) {
    const p = { x, z, yaw }
    if (protectedSites.some((s) => distance(p, s) < 2.06)) return
    const a = space.actor(kind, p)
    if (!space.canSpawn(a, p)) {
      space.world.destroyBody(a.body)
      space.actors.pop()
      return
    }
    a.body.setAwake(false)
    list.push(a)
  }
  put('drum', -287.34, 231.8, 0.61)
  put('crate', -286.48, 232.3, 0.19)
  put('crate', -287.28, 232.9, 0.64)
  put('cone', -292.64, 229.9, 0.4)
  put('cone', -292.81, 223.4, 0.1)
  put('fence', -288.26, 214.75, -1.03)
  const kinds: Cargo[] = ['drum', 'fence', 'cone', 'crate']
  let seed = 812963
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let x = -400; x <= 400; x += 100)
    for (let z = -400; z < 400; z += 100) {
      for (let i = 0; i < 2; i++) {
        const r = x + (rng() > 0.5 ? 1 : -1) * (7.68 + rng() * 2.2),
          s = z + 19 + 61 * rng()
        if (Math.abs(r) > 409 || (i === 0 && Math.abs(r + 300) < 12 && s > 197 && s < 242)) continue
        const kind = kinds[Math.floor(rng() * kinds.length)]
        const yaw = (i === 0 ? Math.PI / 2 : 0) + rng() * 0.9 - 0.45
        put(kind, i === 0 ? r : s, i === 0 ? s : r, yaw)
        if (kind === 'cone' || kind === 'drum') {
          // On the north and west kerbs the stagger points into traffic.
          // Preserve the gap along the road and cap only the inward offset.
          const across = r + (i === 0 ? 0.87 : 1.24)
          const paired = r < x ? Math.min(x - 7.5, across) : across
          put(kind, i === 0 ? paired : s + 0.87, i === 0 ? s + 1.24 : paired, yaw * 0.84)
        }
      }
    }
  return list
}
