import { arch } from './line.ts'

// A smooth intersection of four independent, folded banks. The northern
// cirques run out into longer spurs than the narrow gorge in the west.
export const passMask = `
float bankFold(float t){return .29*sin(t*.017)+.16*sin(t*.038)+.078*sin(t*.113)+.038*sin(t*.213);}
float bankTurn(float x,float y,float k){
 float f=max(0.,1.-abs(x-y)/k);return max(x,y)+k*.25*f*f;
}
bool inRange(vec2 p){
 float u=-p.x,v=-p.y;
 if(u>2480.||v>2480.)return false;
 if((abs(u-984.)<=11.&&v>493.&&v<670.)||(abs(v-984.)<=11.&&u>493.&&u<670.))return true;
 if(u<=610.||v<=610.||u+v<=1370.)return false;
 if(u>845.&&u<2200.&&v>845.&&v<2160.)return true;
 float w=u-2480.+(92.+126.*bankFold(v+431.))*(.13+.87*smoothstep(1420.,1900.,v));
 float e=610.-u+(44.+64.*bankFold(v-765.))*smoothstep(22.,127.,abs(v-984.));
 float n=v-2480.+89.+122.*bankFold(u+120.);
 float s=610.-v+(48.+68.*bankFold(u))*smoothstep(22.,160.,abs(u-984.))*(1.-.49*smoothstep(1850.,2200.,u));
 float k=353.+310.*smoothstep(1730.,2080.,u)*smoothstep(1680.,1930.,v);
 return bankTurn(max(w,e),max(n,s),k)<0.;
}
`
export const waters = {
  vidraru: { x: -1596, z: -1230, rx: 273, rz: 294, y: 55.35 },
  balea: { x: -1826, z: -1717, rx: 116, rz: 83, y: 235.25 },
  cataract: { x: -1064, z: -2194, rx: 38, rz: 28, y: 64.4 },
  arges: { x: -1600, z: -808, rx: 61, rz: 208, y: 1.04 },
} as const
export const saturate = (t: number) => Math.min(1, Math.max(0, t))
export const smooth = (a: number, b: number, x: number) => {
  const t = saturate((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
function fold(t: number) {
  return (
    0.29 * Math.sin(t * 0.017) +
    0.16 * Math.sin(t * 0.038) +
    0.078 * Math.sin(t * 0.113) +
    0.038 * Math.sin(t * 0.213)
  )
}
export function bankDistance(x: number, z: number) {
  const u = -x,
    v = -z
  const w = u - 2480 + (92 + 126 * fold(v + 431)) * (0.13 + 0.87 * smooth(1420, 1900, v))
  const e = 610 - u + (44 + 64 * fold(v - 765)) * smooth(22, 127, Math.abs(v - 984))
  const n = v - 2480 + 89 + 122 * fold(u + 120)
  const s = 610 - v + (48 + 68 * fold(u)) * smooth(22, 160, Math.abs(u - 984)) * (1 - 0.49 * smooth(1850, 2200, u))
  const k = 353 + 310 * smooth(1730, 2080, u) * smooth(1680, 1930, v)
  const a = Math.max(w, e),
    b = Math.max(n, s)
  return Math.max(
    (1370 - u - v) * Math.SQRT1_2,
    Math.max(a, b) + k * 0.25 * Math.max(0, 1 - Math.abs(a - b) / k) ** 2
  )
}
export function coastDistance(x: number, z: number) {
  const d = bankDistance(x, z)
  if (x < -670 && z < -670) return d
  return Math.min(
    d,
    Math.max(493 + x, -670 - x, Math.abs(z + 984) - 11),
    Math.max(493 + z, -670 - z, Math.abs(x + 984) - 11)
  )
}
export function ogee(x: number, z: number) {
  return Math.hypot(x - arch.x, z - arch.z) - arch.radius
}
export function reservoir(x: number, z: number) {
  const a = -x - 1596,
    b = -z - 1230
  if (Math.abs(a) > 400 || Math.abs(b) > 465) return -700
  const neck = smooth(-260, -140, b)
  const rough =
    Math.sin(a * 0.12 + b * 0.035) * 2.8 +
    1.6 * Math.cos(b * 0.14 - a * 0.09) +
    9 * Math.sin(a * 0.055 - b * 0.043)
  const u =
    (a + 0.15 * b + 25 * Math.sin(b * 0.031) + 8 * Math.cos(b * 0.072) * neck) / (204 + 18 * Math.sin(b * 0.061))
  const v = b / 264
  const lake = 205 * (1 - Math.sqrt(u * u + v * v)) + (rough + 11) * neck
  const bay = Math.min(117 - Math.abs(a - 4) + 0.34 * (b + 250), -z - 965, 1252 + z)
  return Math.min(Math.max(lake, bay), ogee(x, z) - 8.81)
}
export function highLake(x: number, z: number) {
  const u = x + 1826,
    v = z + 1717
  if (Math.abs(u) > 212 || Math.abs(v) > 164) return -800
  const dx = (u + v * 0.23 + 3.1 * Math.cos(v * 0.143)) / 95,
    dz = (v - 5.3 * Math.sin(0.056 * u)) / 60
  return (
    71 * (1 - Math.sqrt(dx * dx + dz * dz)) +
    1.9 * Math.sin(0.09 * u + 0.19 * v) +
    1.2 * Math.cos(0.21 * u - 0.14 * v)
  )
}
export function pool(x: number, z: number) {
  const u = x + 1064,
    v = z + 2194
  return 21 * (1 - Math.sqrt(((u + 0.16 * v) / 31) ** 2 + (v / 18) ** 2)) + 0.94 * Math.sin(u * 0.32 + v * 0.15)
}
export const riverAxis = (v: number) => 1600 + 30 * Math.sin((v - 984) * 0.023) + 8 * Math.sin(v * 0.063)
export function tailrace(x: number, z: number) {
  return Math.min(1011 + z, -z - 611, 11 + 3.8 * Math.sin(z * 0.049) - Math.abs(x + riverAxis(-z)))
}
/** Signed shoreline in metres. The deck stays dry across the arc and the
 * reservoirs are disjoint, so crossing from one valley never floods another. */
export function passDepth(x: number, z: number) {
  if (z >= -493 && z <= -400 && Math.abs(x + 984) <= 11) return Math.abs(x + 984) - 11
  if (x >= -493 && x <= -400 && Math.abs(z + 984) <= 11) return Math.abs(z + 984) - 11
  const edge = coastDistance(x, z)
  if (edge > 0 || x > -610 || z > -610) return edge
  let d = edge
  if (x < -1250 && x > -1970 && z < -940 && z > -1530) d = Math.max(d, reservoir(x, z))
  if (x < -1660 && x > -1980 && z < -1596 && z > -1830) d = Math.max(d, highLake(x, z))
  if (x < -1014 && x > -1126 && z < -2150 && z > -2242) d = Math.max(d, pool(x, z))
  if (x < -1530 && x > -1670 && z > -1015) d = Math.max(d, tailrace(x, z))
  return d
}
