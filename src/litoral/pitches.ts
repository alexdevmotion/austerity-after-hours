import { random } from '../city/atlas.ts'
import { coast } from '../litoral.ts'
import { local, type Pose } from '../world.ts'

export const cabinSites = [718, 819, 908, 1086].map((z) => ({ x: 1046.482, z }))
export const lifeguards = [
  { x: 1060, z: 841 },
  { x: 1057, z: 1074 },
]
export const beachedBoats = [
  { x: 1080, z: 745, yaw: 0.442 },
  { x: 1079, z: 855, yaw: -0.662 },
  { x: 1080, z: 928, yaw: -0.414 },
  { x: 1080, z: 1051, yaw: 0.562 },
]

// Gaps in the beach furniture hold the east-west walks, the ball court,
// the Obelisk sight line and an uninterrupted run beside the water.
const parasols = [
  [1051, 699],
  [1063, 706],
  [1071, 713],
  [1059, 719],
  [1078, 725],
  [1050, 729],
  [1062, 735],
  [1056, 746],
  [1050, 757],
  [1063, 766],
  [1073, 774],
  [1069, 781],
  [1077, 786],
  [1053, 789],
  [1059, 798],
  [1072, 805],
  [1066, 811],
  [1052, 820],
  [1064, 825],
  [1074, 830],
  [1052, 838],
  [1078, 845],
  [1061, 852],
  [1067, 857],
  [1050, 865],
  [1049, 893],
  [1052, 912],
  [1065, 914],
  [1078, 919],
  [1055, 923],
  [1051, 950],
  [1074, 954],
  [1066, 962],
  [1053, 965],
  [1078, 970],
  [1065, 979],
  [1056, 993],
  [1070, 995],
  [1079, 1002],
  [1059, 1009],
  [1064, 1015],
  [1076, 1023],
  [1050, 1032],
  [1066, 1035],
  [1076, 1044],
  [1059, 1050],
  [1051, 1062],
  [1073, 1063],
  [1064, 1071],
  [1075, 1079],
  [1055, 1088],
  [1065, 1095],
  [1051, 1104],
  [1063, 1111],
]

function settings() {
  const rand = random(88992)
  return parasols.map(([x, z], i) => {
    const yaw = -Math.PI / 2 + (rand() - 0.5) * 1.13
    const radius = 1.069 + rand() * 0.325
    const h = 1.823 + rand() * 0.281
    const pose = (u: number, v: number) => ({
      x: x + Math.cos(yaw) * u + Math.sin(yaw) * v,
      z: z + Math.cos(yaw) * v - Math.sin(yaw) * u,
      yaw,
    })
    return {
      x,
      z,
      i,
      yaw,
      h,
      radius,
      towel: pose(0, -1.469),
      shade: Math.floor(rand() * 7),
    }
  })
}
export const camps = settings()
export const beachTowels = camps.map((c) => c.towel)

// The first group occupies the two little bays on either side of the
// monument. The next groups live on the quieter stretches of shore.
// Bearings are degrees off the sea-facing axis of a blanket.
// The optional last number puts the pole on its left or right shoulder.
type Pitch = [x: number, z: number, angle: number, shade?: -1 | 1]
const blankets: Pitch[] = [
  [1050.7, 921.4, 32, -1],
  [1060.7, 924.7, -8, -1],
  [1068.7, 926.3, -27, -1],
  [1074.6, 923.1, 18, 1],
  [1074.5, 909.4, -12],
  [1057.2, 906.1, 31],
  [1062.6, 917.7, 9, -1],
  [1081, 910.5, -50],
  [1050.2, 946.7, -23],
  [1065.8, 948.9, 14, 1],
  [1073.4, 946.2, -4, -1],
  [1060.4, 956.6, 27, 1],
  [1079.5, 964.8, 38, 1],
  [1050.6, 976.2, 10, 1],
  [1062.4, 984.6, -7, -1],
  [1053.3, 709.9, 36, -1],
  [1071.3, 729.8, -14, -1],
  [1065.1, 750.8, 12, 1],
  [1076.9, 767.3, 23, -1],
  [1055.3, 779.6, -36, -1],
  [1064.4, 801.7, 34, -1],
  [1075.5, 820.5, -5, 1],
  [1052.8, 857.4, -34, -1],
  [1074.3, 864, -11, 1],
  [1054.5, 882.1, 41, 1],
  [1064.4, 1002.6, -21, 1],
  [1060.3, 1022.7, 16, 1],
  [1054.9, 1037.1, 26, -1],
  [1080.1, 1062.2, -21, -1],
  [1060.2, 1092.2, 11, 1],
]
const angle = (degrees: number) => (degrees * Math.PI) / 180
export const holidayTowels: Pose[] = blankets.map(([x, z, a]) => ({ x, z, yaw: angle(a - 90) }))

const chats: Pitch[] = [
  [1063.62, 924.53, 43],
  [1076.22, 911.96, -37],
  [1056.23, 918.46, 19],
  [1061.7, 946.12, -29],
  [1077.26, 951.72, 57],
  [1052.48, 971.44, 6],
  [1062.37, 730.82, -46],
  [1069.45, 790.42, 19],
  [1062.36, 864.42, 76],
  [1072.33, 1010.72, -43],
  [1065.62, 1057.78, 37],
  [1056.28, 1099.18, 61],
]
// Consecutive pairs face their companion across a 1.5 m opening.
export const holidayFriends: Pose[] = chats.flatMap(([x, z, a]) =>
  [-1, 1].map((s) => ({
    x: x + s * 0.75 * Math.sin(angle(a)),
    z: z + s * 0.75 * Math.cos(angle(a)),
    yaw: angle(a) + (s < 0 ? Math.PI : 0),
  }))
)

// Scattered over the sand, these groups keep a broad corridor beside
// the water and leave both approaches to Radio Vacanța open.
const outings: Pitch[] = [
  [1047.6, 919.2, -28, -1],
  [1050.2, 916.3, 36, 1],
  [1054.5, 907.2, 12, -1],
  [1062.9, 907.4, 39],
  [1066.4, 906.5, 14],
  [1071.8, 908.7, -17, 1],
  [1078.9, 907.8, -39, -1],
  [1081.2, 915.6, 31],
  [1091.4, 922.27, -40],
  [1091.5, 906.9, 8, 1],
  [1092.3, 913.5, 24, -1],
  [1090.2, 916.1, 7],
  [1060.7, 920.4, 17, -1],
  [1067.8, 919.3, -17, -1],
  [1071.5, 921.4, 39, -1],
  [1055.3, 926.6, -19],
  [1058.7, 928.3, 18, 1],
  [1067.1, 929.4, 6],
  [1075.5, 926.5, -17],
  [1050.7, 924.7, 26, -1],
  [1047.6, 926.8, 4, 1],
  [1054.3, 946.8, -12],
  [1059.3, 944.9, -41],
  [1070.1, 946.8, 29, -1],
  [1080.3, 950.4, -12, -1],
  [1076.9, 944.7, -16, -1],
  [1054.2, 953.4, -34],
  [1064.9, 954.5, 14, -1],
  [1053.3, 959.3, -6, -1],
  [1063.8, 963.3, 38],
  [1075.7, 963.2, -39, 1],
  [1092.3, 960.1, 33, 1],
  [1093.2, 956.3, -8, -1],
  [1058.4, 969.4, -19],
  [1064.6, 971.3, 11, -1],
  [1079.7, 978.1, -19, 1],
  [1070.2, 981.9, 14, 1],
  [1059.3, 988.6, -7],
  [1057.4, 702.9, 4, 1],
  [1056.9, 710.2, -13, -1],
  [1074.5, 717.2, 39],
  [1054.4, 732.2, -15, 1],
  [1077.6, 733.8, 36, 1],
  [1068.8, 746.9, -37, -1],
  [1056.5, 759.3, -26],
  [1077.5, 771.2, 4, -1],
  [1052.4, 779.3, 19, 1],
  [1060.7, 782.2, -11, 1],
  [1091.7, 794.3, 27],
  [1066.3, 803.9, 38, 1],
  [1052.7, 808.7, 14, -1],
  [1054, 814, -24],
  [1076.4, 815.7, -24, -1],
  [1055.2, 844.4, -19, 1],
  [1069.6, 851.4, 47, -1],
  [1050.6, 861.2, -4],
  [1048.1, 882.4, 13, -1],
  [1049.5, 886.8, -23, 1],
  [1054.3, 892.6, 15, 1],
  [1059.2, 995.7, 29],
  [1075.3, 998.5, 32, -1],
  [1068.7, 1006.4, -43, -1],
  [1080.3, 1014.3, -19],
  [1057.1, 1018.7, -18, -1],
  [1064.3, 1024.5, -5, 1],
  [1052.3, 1041.1, 12, 1],
  [1077.2, 1034.1, 42],
  [1064.2, 1061.4, 47],
  [1053.3, 1077.3, -13, 1],
  [1076.4, 1083.9, 36, 1],
  [1063.3, 1087.1, 31],
  [1059.8, 1105.4, -18, 1],
  [1074.8, 1108.3, 22, 1],
]

export const picnics = [...blankets, ...outings]

// The first three pairs and the nearest towels share an uninterrupted view
// from the obelisk. In particular keep different hats and colours opposite
// one another. The rest of the coast repeats these visitors in other groups.
const friends = [0, 19, 3, 14, 13, 12, 30, 16, 20, 0, 14, 7, 15, 14, 1, 30, 26, 5, 1, 14, 0, 1, 18, 25]
const sunbathers = [4, 5, 6, 28, 7, 25, 15, 24, 23, 3, 7, 25, 15, 24, 18, 2]
const regulars = [29, 27, 6, 13, 26, 12, 2, 12, 19, 25, 20, 3, 0, 5, 18, 1]

function guest(home: Pose, seed: number, i: number, partner?: Pose) {
  // Seated guests look both ways along the coast. Rotate the collision
  // footprint with the pose, keeping the cloth in its original place.
  const towel = !partner
  if (towel && (i * 3 + seed) % 7 >= 5) home = { ...home, yaw: home.yaw + Math.PI }
  return { home, seed, i, partner, towel }
}

export const shoreGuests = [
  ...holidayFriends.map((p, i) => guest(p, friends[i % friends.length], i, holidayFriends[i ^ 1])),
  ...holidayTowels.map((p, i) => guest(p, sunbathers[i % sunbathers.length], i)),
  ...beachTowels.flatMap((p, i) =>
    i % 4 === 2 ? [] : [guest(p, regulars[(i + Math.floor(i / 7)) % regulars.length], i)]
  ),
]
export const balls = camps
  .filter((p) => p.i % 4 === 2)
  .map((p) => ({
    ...local(p, -0.734, -0.222),
    yaw: p.yaw,
  }))

export const team = [
  { x: coast.court.x + 2.52, z: coast.court.z + 4.15, yaw: 0.16 },
  { x: coast.court.x - 2.18, z: coast.court.z - 4.54, yaw: Math.PI + 0.14 },
  { x: coast.court.x + 1.75, z: coast.court.z - 3.96, yaw: Math.PI - 0.24 },
]

export const courtBall = { x: coast.court.x + 1.962, z: coast.court.z + 4.353, yaw: 0 }
export const ringOpen = (hour: number) => (hour > 17.88 && hour < 22.02) || (hour >= 13 && hour <= 15.04)
export const dancers = [
  [-2.31, -0.534, 0.114],
  [2.25, -0.46, -0.13],
  [-4.32, 0.2, 0.624],
  [4.12, -0.2, -0.63],
  [-1.218, -2.61, 0.3],
  [1.317, -2.51, -0.14],
  [-3.61, -2.99, 0.471],
  [3.55, -3.22, -0.44],
  [-3.82, 3.83, -1.62],
  [3.44, 4.35, 1.28],
].map(([dx, dz, turn]) => ({ x: coast.dance.x + dx, z: coast.dance.z + dz, yaw: Math.PI + turn }))
