import type { Pose } from '../../world.ts'

export type Knot = Pose & { y: number; s: number }
export type Terrace = Knot & { w: number; d: number }
export type PassPlace = 'gate' | 'dam' | 'summit' | 'falls' | 'village'

const points: Knot[] = []
let u = 984,
  v = 400,
  s = 0
// Draft in westings and northings. Only this station table changes signs.
// Each cubic is tangent to the preceding section, even at the four turnbacks.
function put(a: number, b: number) {
  s += Math.hypot(a - u, b - v)
  u = a
  v = b
  points.push({ x: -u, z: -v, s, y: 0, yaw: 0 })
}
function line(a: number, b: number) {
  const x = u,
    z = v,
    n = Math.ceil(Math.hypot(x - a, z - b) / 4)
  for (let i = 1; i <= n; i++) put(x + ((a - x) * i) / n, z + ((b - z) * i) / n)
  return s
}
function sweep(x1: number, z1: number, x2: number, z2: number, x3: number, z3: number) {
  const x0 = u,
    z0 = v
  const samples = Math.ceil(
    Math.hypot(x1 - x0, z1 - z0) + Math.hypot(x2 - x1, z2 - z1) + Math.hypot(x3 - x2, z3 - z2)
  )
  const fine: [[number, number, number]] = [[x0, z0, 0]]
  for (let i = 1; i <= samples; i++) {
    const t = i / samples,
      b = 1 - t,
      at = (a: number, c: number, d: number, e: number) =>
        a * b * b * b + 3 * c * b * b * t + 3 * d * b * t * t + e * t * t * t
    const x = at(x0, x1, x2, x3),
      z = at(z0, z1, z2, z3)
    const p = fine[i - 1]
    fine.push([x, z, p[2] + Math.hypot(x - p[0], z - p[1])])
  }
  const span = fine[samples][2],
    n = Math.ceil(span / 4)
  let j = 1
  for (let i = 1; i < n; i++) {
    const d = (i / n) * span
    while (fine[j][2] < d) j++
    const a = fine[j - 1],
      b = fine[j],
      t = (d - a[2]) / (b[2] - a[2])
    put(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]))
  }
  put(x3, z3)
}
export const turnbacks: { start: number; end: number }[] = []
function turn(dir: number, z: number) {
  const x = u,
    a = v,
    r = (z - a) / 2,
    n = 2 * Math.ceil((Math.PI * r) / 8),
    start = s
  for (let i = 1; i <= n; i++)
    put(x + dir * r * Math.sin((i * Math.PI) / n), a + r * (1 - Math.cos((i * Math.PI) / n)))
  turnbacks.push({ start, end: s })
}

put(u, v)
const mainland = line(984, 612),
  gateIn = line(984, 667),
  gateAt = line(984, 740),
  gateOut = line(984, 810)
sweep(984, 864, 1084, 861, 1084, 918)
sweep(1084, 961, 1060, 995, 1113, 1044)
sweep(1166, 1093, 1240, 1051, 1240, 978)
sweep(1240, 920, 1200, 883, 1226, 832)
sweep(1246, 793, 1284, 796, 1305, 817)
const damFlat = line(1334, 846),
  damAt = line(1398, 910)
const radius = 610 / Math.PI,
  arcNorth = 1112 - radius * Math.SQRT2
const damStart = line(1600 - radius * Math.SQRT1_2, arcNorth + radius * Math.SQRT1_2)
for (let i = 1; i <= 80; i++) {
  const a = -Math.PI * 0.25 + (Math.PI * 0.5 * i) / 80
  put(1600 + radius * Math.sin(a), arcNorth + radius * Math.cos(a))
}
export const arch = { start: damStart, end: s, radius, x: -1600, z: -arcNorth }
const gorgeOut = line(1779, 935)
line(1867, 847)
sweep(1930, 784, 1990, 789, 2055, 850)
sweep(2112, 903, 2154, 892, 2193, 813)
sweep(2250, 698, 2370, 758, 2365, 859)
sweep(2360, 960, 2221, 978, 2160, 1032)
sweep(2099, 1086, 2083, 1128, 2004, 1092)
sweep(1908, 1048, 1844, 1170, 1933, 1220)
sweep(2022, 1270, 2095, 1263, 2163, 1340)
sweep(2216, 1400, 2254, 1365, 2296, 1287)
sweep(2334, 1216, 2415, 1244, 2411, 1326)
sweep(2406, 1431, 2284, 1443, 2160, 1458)
sweep(2086, 1467, 2048, 1503, 2048, 1556)
const portalIn = s
line(2048, 1738)
export const tunnel = { start: portalIn, end: s }
sweep(2048, 1787.7, 2007.7, 1828, 1958, 1828)
const summitIn = line(1855, 1828),
  summitAt = line(1690, 1828),
  summitOut = line(1584, 1828)
sweep(1490, 1828, 1453, 1864, 1377, 1864)
sweep(1309, 1864, 1254, 1828, 1190, 1828)
turn(-1, 1937)
sweep(1315, 1937, 1364, 1962, 1450, 1962)
sweep(1552, 1962, 1620, 1922, 1718, 1922)
sweep(1766, 1922, 1808, 1937, 1850, 1937)
turn(1, 2044)
sweep(1774, 2044, 1685, 2023, 1610, 2023)
sweep(1490, 2023, 1401, 2058, 1329, 2058)
sweep(1272, 2058, 1244, 2044, 1195, 2044)
turn(-1, 2145)
sweep(1299, 2145, 1386, 2128, 1490, 2128)
sweep(1588, 2128, 1668, 2161, 1736, 2161)
sweep(1790, 2161, 1814, 2145, 1870, 2145)
turn(1, 2278)
sweep(1784, 2278, 1752, 2255, 1660, 2255)
sweep(1559, 2255, 1500, 2278, 1398, 2278)
const fallsIn = line(1310, 2278),
  fallsAt = line(1210, 2278),
  fallsOut = line(1097, 2278)
sweep(1005, 2278, 966, 2248, 921, 2162)
sweep(877, 2078, 783, 2102, 783, 2014)
sweep(783, 1931, 876, 1927, 876, 1848)
sweep(876, 1763, 736, 1751, 736, 1644)
const villageIn = s,
  villageAt = line(736, 1535),
  villageOut = line(736, 1425)
sweep(736, 1307, 880, 1290, 835, 1187)
sweep(790, 1084, 794, 984, 657, 984)
const home = line(612, 984)
export const passLength = line(400, 984)

export const terraces: Record<PassPlace, Terrace> = {
  gate: { x: -973, z: -740, yaw: -Math.PI / 2, y: 4, w: 88, d: 60, s: gateAt },
  dam: { x: -1390, z: -918, yaw: -Math.PI / 4, y: 60, w: 74, d: 48, s: damAt },
  summit: { x: -1690, z: -1839, yaw: 0, y: 238, w: 150, d: 68, s: summitAt },
  falls: { x: -1210, z: -2267, yaw: Math.PI, y: 66, w: 128, d: 68, s: fallsAt },
  village: { x: -747, z: -1535, yaw: Math.PI / 2, y: 21, w: 152, d: 100, s: villageAt },
}

// A trapezoidal grade profile gives a constant climbing effort in the middle
// of each reach and a continuous vertical tangent at the plazas and bridges.
const levels = [
  [0, 0],
  [mainland, 0],
  [gateIn, 4],
  [gateOut, 4],
  [damFlat, 60],
  [gorgeOut, 60],
  [summitIn, 238],
  [summitOut, 238],
  [fallsIn, 66],
  [fallsOut, 66],
  [villageIn, 21],
  [villageOut, 21],
  [home, 0],
  [passLength, 0],
]
function level(s: number) {
  for (let i = 1; i < levels.length; i++) {
    const [a, y] = levels[i - 1],
      [b, h] = levels[i]
    if (s > b) continue
    const n = b - a,
      d = s - a,
      r = Math.min(113, n * 0.185)
    const q = d < r ? (d * d) / (2 * r) : d > n - r ? n - r - (n - d) ** 2 / (2 * r) : d - 0.5 * r
    return y + ((h - y) * q) / (n - r)
  }
  return 0
}
for (let i = 0; i < points.length; i++) {
  const p = points[i],
    a = points[Math.max(0, i - 1)],
    b = points[Math.min(points.length - 1, i + 1)]
  p.yaw = Math.atan2(a.x - b.x, a.z - b.z)
  p.y = level(p.s)
}
export const passRoad: readonly Knot[] = points
export const trailStop = { x: -1792, z: -1780, yaw: 0 }
