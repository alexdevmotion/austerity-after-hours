import { lakeDepth, resortTrack, seaDepth } from '../../litoral.ts'
import type { Box } from '../../world.ts'
import { random } from '../atlas.ts'
import { type Batch, surface, type Vec } from '../batch.ts'
import { placement } from '../capital/placement.ts'
import type { Place } from './index.ts'
import { art } from './paint.ts'
import { bed, bench, blue, coral, lantern } from './props.ts'
import { turn } from './shape.ts'

type Crown = { x: number; z: number; slender: boolean; seed: number }
const leaves = [0xf1edc7, 0xbce294, 0xe4f6c3, 0xe2efc9, 0xc3deaa]

function tree(g: Batch, b: Batch, t: Crown) {
  const rand = random(t.seed),
    thin = t.slender
  const h = thin ? 11.684 + 6.42 * rand() : 7.972 + 3.26 * rand()
  const fork = thin ? 1.661 : 2.489 + rand() * 0.884
  const scale = thin ? 0.148 : 0.218,
    wind = (rand() - 0.5) * 0.51
  const angle = rand() * turn
  const leaf = leaves[t.seed % leaves.length]
  for (const q of [g, b]) {
    q.frame(t.x, t.z, angle)
    q.surface = surface.canvas
  }
  // The coast has its own obstacle list. Stable local IDs keep these
  // trees independent of the street:* numbers in the main city batch.
  const id = 'litoral:tree:' + Math.round(t.x * 100) + ':' + Math.round(t.z * 100)
  b.beginProp('tree', g.beginProp('tree', id))
  g.solid(0, 0, scale * 1.745, scale * 1.745, h * 0.646, 'tree')
  g.pool(0.322, 0.11, thin ? 4.6 : 8.7, thin ? 3.7 : 7.8)
  g.pool(0, 0, 2.1, 2.1)
  // Limewash stops at the first split. Folded sprays taper from a dark
  // wooden crotch into a much lighter, sea-facing crown.
  const at = (j: number, y: number, r: number): Vec => [
    Math.cos((j * turn) / 5) * r + (y * wind) / fork,
    y,
    Math.sin((j * turn) / 5) * r,
  ]
  for (let i = 0; i < 5; i++) {
    const a = at(i, 1.116, scale * 0.787),
      c = at(i + 1, 1.116, scale * 0.787)
    g.quad(at(i, 0.004, scale), at(i + 1, 0.004, scale), c, a, t.seed % 3 === 0 ? 0xc1bba4 : 0x765d46)
    g.quad(a, c, at(i + 1, fork, scale * 0.529), at(i, fork, scale * 0.529), 0x6a5237)
  }
  const main: Vec = [wind, fork, 0]
  const size = thin ? h * 0.155 : h * 0.376
  const count = thin ? 5 : 6
  for (let i = 0; i < count; i++) {
    const a = i * 2.39 + rand() * 0.421,
      head = i === count - 1
    const c = Math.cos(a),
      s = Math.sin(a)
    const mult = head ? 0.076 : thin ? 0.193 : 0.402 + rand() * 0.27
    const reach = mult * size,
      high = head ? h : h * (0.711 + rand() * 0.248)
    const extent = size * (thin ? 0.97 : 0.715 + rand() * 0.457)
    const joint: Vec = [wind + reach * 0.49 * c, fork + (high - fork) * 0.243, reach * 0.49 * s]
    const end: Vec = [wind + reach * c, high, reach * s]
    const base = (u: number): Vec => [main[0] - u * s * 0.79, main[1], main[2] + u * c * 0.79]
    const tip = (u: number): Vec => [end[0] - u * s, end[1] - 0.12 * Math.abs(u), end[2] + u * c]
    g.surface = surface.canvas
    g.strut(main, joint, thin ? 0.056 : 0.081, 0x6c5133)
    g.quad(base(-extent), base(extent), tip(extent), tip(-extent), leaf, art.leaf, 0.769 + rand() * 0.229)
    const outer = thin ? 2.151 : 1.549
    const off = (u: number, v: number): Vec => [
      end[0] + u * c + v * s,
      end[1] * 0.846 + u * 0.14,
      end[2] + u * s - v * c,
    ]
    b.surface = surface.fabric
    b.quad(
      [joint[0] - extent * 0.72 * c, joint[1], joint[2] - extent * 0.72 * s],
      [joint[0] + extent * 0.72 * c, joint[1], joint[2] + extent * 0.72 * s],
      off(extent * 0.721, -extent * 0.164),
      off(-extent * 0.731, -extent * 0.206),
      leaf,
      art.leaf,
      0.748
    )
    if (!thin && i < 3) {
      const bend = (u: number): Vec => [
        wind + reach * c * outer - u * s,
        joint[1] + 1.211 + rand() * 0.889,
        reach * s * outer + u * c,
      ]
      b.quad(
        base(-extent * 0.709),
        base(extent * 0.709),
        bend(extent * 0.642),
        bend(-extent * 0.641),
        leaf,
        art.leaf,
        0.792
      )
    }
  }
  b.endProp()
  g.endProp()
}

function promenade(g: Batch, section: number) {
  g.surface = surface.canvas
  const local = (z: number) => Math.floor((z - 690) / 144) === section
  for (const [i, z] of [705, 747, 817, 865, 902, 919, 961, 998, 1022, 1078, 1105].entries()) {
    if (!local(z)) continue
    const x = 1030.362
    g.frame(x, z, Math.PI / 2)
    bed(g, 0, 0, 5.289, 1.533)
    bench(g, x + 1.559, z, Math.PI / 2, i % 2 ? blue : coral)
    lantern(g, x + 1.555, z + 3.637)
  }
  for (const z of [742, 864, 904, 997, 1091]) if (local(z)) lantern(g, 999.5, z)
  // Two planted beds frame the pedestrian approach.
  if (local(936))
    for (const s of [-1, 1]) {
      g.frame(1031.44, 936 + 7.976 * s)
      bed(g, 0, 0, 1.688, 7.114)
    }
}

export function gardens(place: Place, where: Box[]) {
  for (let i = 0; i < 3; i++) place('Faleza / ' + (i + 1), (g) => promenade(g, i), 37, 216)
  place(
    'Grădina teatrului',
    (g) => {
      for (const s of [-1, 1]) {
        for (let j = 0; j < 4; j++) {
          g.frame(900 + s * 5.87, 1078.818 + j * 6.736, Math.PI / 2)
          bed(g, 0, 0, 5.613, 1.49)
          if (j % 2 === 0) lantern(g, 900 + s * 4.084, 1081.942 + j * 6.736)
        }
        for (const j of [0, 1, 2]) {
          bench(g, 900 + s * (13.737 + 6.964 * j), 1081.074, 0, 0x965139)
          bench(g, 900 + s * 29.17, 1031.519 + 9.178 * j, (-s * Math.PI) / 2, blue)
        }
      }
    },
    52
  )
  const safe = placement(where),
    rand = random(19760216)
  const groves = new Map<number, Crown[]>()
  function plant(x: number, z: number, slender: boolean, forced = false) {
    if (resortTrack(x, z) < 10.718 || seaDepth(x, z) > -11 || lakeDepth(x, z) > -4.9) return
    if (x > 1032 || x < 642 || z < 614 || z > 1178 || x + z < 1365) return
    if (x > 994 && x < 1005 && z > 932 && z < 978) return
    if (x > 1003 && x < 1031 && z > 929 && z < 945) return
    if (x > 1011 && x < 1032 && z > 762 && z < 799) return
    if (x > 748 && x < 765 && z > 846 && z < 866) return
    if (x > 895 && x < 917 && z > 845 && z < 866) return
    if (x > 874 && x < 926 && z > 1025 && z < 1067) return
    if (Math.abs(x - 900) < 6 && z >= 1067 && z < 1118) return
    if (!safe({ x, z }, forced ? 1.553 : slender ? 2.16 : 3.298)) return
    const k = Math.floor((x - 618) / 118) * 10 + Math.floor((z - 590) / 122)
    let grove = groves.get(k)
    if (!grove) {
      grove = []
      groves.set(k, grove)
    }
    if (grove.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 27)) return
    grove.push({ x, z, slender, seed: 1 + Math.floor(rand() * 909922) })
  }
  // Plant in groups with deliberate gaps, keeping the major axial views,
  // the speaker walk, the chess plaza and the verandas open.
  for (const [x, z] of [
    [1004, 926],
    [1027, 925],
    [1028, 951],
    [1011, 943],
    [1009, 961],
    [1027, 963],
    [1021, 862],
    [1024, 894],
    [1024, 915],
    [1009, 906],
    [1002, 898],
    [1026, 834],
    [1001, 841],
    [1024, 823],
    [1028, 803],
    [1006, 794],
    [1002, 765],
    [1027, 756],
    [999, 998],
    [1002, 1085],
    [1016, 1089],
    [1028, 1107],
    [1030, 1040],
    [1030, 1064],
    [878, 858],
    [924, 856],
    [938, 870],
    [967, 890],
    [947, 944],
    [865, 951],
    [895, 963],
    [916, 965],
  ])
    plant(x, z, false, true)
  for (const [x, z] of [
    [752, 746],
    [768, 745],
    [753, 779],
    [767, 783],
    [740, 781],
    [781, 751],
    [729, 812],
    [798, 814],
    [727, 725],
    [797, 726],
    [800, 732],
    [746, 774],
    [766, 795],
    [853, 746],
    [889, 756],
    [921, 748],
    [943, 757],
    [879, 784],
    [865, 774],
    [914, 776],
    [928, 807],
    [865, 810],
    [947, 735],
    [879, 733],
    [741, 889],
    [775, 888],
    [746, 908],
    [774, 905],
    [750, 932],
    [764, 940],
    [787, 952],
    [778, 965],
    [720, 885],
    [740, 962],
    [800, 942],
    [936, 1082],
    [854, 1069],
    [928, 1089],
    [889, 1040],
    [918, 1017],
    [961, 1055],
    [943, 1049],
    [853, 1091],
    [861, 1022],
  ])
    plant(x, z, false)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) plant(900 + s * (25.74 + rand() * 3.25), 1014.6 + i * 7.641, i < 4)
    for (let i = 0; i < 4; i++) plant(900 + s * 8.857, 1074.114 + i * 9.336, false, true)
    for (let i = 0; i < 4; i++) plant(900 + s * (5.489 + 6.875 * i), 1020, !!(i % 2), true)
  }
  for (let j = 0; j < 22; j++) {
    const a = (turn * j) / 22
    plant(903 + Math.cos(a) * 57.618, 908 + Math.sin(a) * 51.26, j % 3 === 0)
  }
  for (const x of [683, 710, 811, 837, 971, 998]) {
    const tall = x === 837 || x === 971
    for (let i = 0; i < 35; i++) plant(x + 2.661 * (rand() - 0.5), 682 + i * 13.333 + rand() * 4.616, tall)
  }
  for (const z of [676, 703, 825, 851, 971, 997, 1104, 1131]) {
    for (let j = 0; j < 19; j++) plant(685 + j * 16.211 + rand() * 6.782, z + rand() * 3.134, !!(j % 3))
  }
  for (let j = 0; j < 157; j++) {
    const x = 647 + rand() * 371,
      z = 627 + rand() * 532
    if (x < 677 || x > 990 || z < 676 || z > 1136) plant(x, z, false)
  }
  for (const [key, stems] of groves) {
    place(
      'Alei / ' + key,
      (g, b) => {
        for (const t of stems) tree(g, b, t)
      },
      35,
      244
    )
  }
}
