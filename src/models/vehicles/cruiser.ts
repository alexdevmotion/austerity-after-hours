import * as T from 'three'
import { glow, type P } from '../forms.ts'
import { Coach, black, chrome, iron, tau, trim, tube, type Surface } from './fabrication.ts'
import type { Markings } from './markings.ts'

export const stationWhite = 0xdedfd2,
  militiaBlue = 0x164889
const lensX = -0.154,
  lensY = 1.575,
  lensZ = -0.094

/** Split the press at the waistline, including where it runs into the wheel
 * arches, so the colour boundary stays sharp on the low-detail patrol cars. */
export function policePanel(
  f: Coach,
  n: number,
  rows: number,
  map: Surface,
  shade: (u: number, v: number) => number
) {
  for (const lower of [false, true]) {
    const split = (u: number, v: number) => {
      const [, min, z] = map(u, 0),
        max = map(u, 1)[1]
      const line = 0.661 - 0.072 * Math.max(0, Math.abs(z) - 1.47)
      const cut = Math.max(0, Math.min(1, (line - min) / (max - min)))
      return lower ? v * cut : cut + (1 - cut) * v
    }
    f.grid(
      lower ? militiaBlue : stationWhite,
      n,
      lower ? Math.max(3, rows - 1) : 2,
      (u, v) => map(u, split(u, v)),
      0.267,
      (u, v) => shade(u, split(u, v))
    )
  }
}

export function policeKit(f: Coach, marks: Markings) {
  // The roof rack holds a single blue beacon and a forward-facing PA horn.
  f.box(0xa6a59a, 0, 1.486, lensZ, 1.197, 0.025, 0.113, 0.34)
  for (const s of [-1, 1]) {
    f.rod(chrome, [s * 0.562, 1.479, lensZ], [s * 0.609, 1.391, lensZ], 0.014, 6, 0.49)
    f.box(iron, s * 0.598, 1.393, lensZ, 0.057, 0.024, 0.159, 0.174)
    f.rod(iron, [s * 0.505, 1.499, lensZ], [s * 0.505, 1.507, lensZ], 0.014, 6, 0.383)
  }
  for (const [a, b, r, c, gloss] of [
    [1.483, 1.52, 0.118, black, 0.093],
    [1.516, 1.551, 0.108, chrome, trim],
    [1.55, 1.56, 0.103, iron, 0.3],
  ]) {
    f.rod(c, [lensX, a, lensZ], [lensX, b, lensZ], r, 16, gloss)
  }
  const horn = (z: number): P => [0.18, 1.603, z]
  f.rod(iron, [0.18, 1.481, lensZ], [0.18, 1.599, lensZ], 0.026, 7, 0.28)
  f.rod(chrome, horn(0.065), horn(-0.103), 0.054, 11, 0.412, 0.068)
  f.rod(0xc0bda6, horn(-0.101), horn(-0.277), 0.045, 14, 0.285, 0.113)
  f.rod(iron, horn(-0.269), horn(-0.287), 0.116, 14, 0.24, 0.113)
  f.rod(black, horn(-0.288), horn(-0.291), 0.102, 14, 0.066)
  f.rod(0xa4a69e, horn(-0.291), horn(-0.319), 0.031, 9, 0.31, 0.024)
  tube(
    f,
    black,
    [
      [0.184, 1.603, 0.064],
      [0.177, 1.525, 0.101],
      [0.07, 1.464, 0.093],
      [-0.067, 1.465, 0.162],
      [-0.149, 1.517, -0.008],
    ],
    0.006,
    0.113,
    5
  )
  f.rod(black, [-0.511, 0.837, 1.394], [-0.511, 0.921, 1.394], 0.018, 7, 0.117)
  f.rod(iron, [-0.511, 0.919, 1.394], [-0.57, 1.811, 1.687], 0.0042, 5, 0.264, 0.002)
  marks.flat('MILIȚIA', [0.402, 0.768, 2.07], 0.344, 0.062)
  // The detailed cab has a real, animated inspector who can leave it.
  if (f.detailed) return
  // Visible through the windscreen, the navy cap and brass insignia.
  f.loft(
    0x1d2b37,
    -0.369,
    [
      [1.205, 0.108, 0.107, -0.063],
      [1.251, 0.111, 0.114, -0.065],
      [1.289, 0.133, 0.146, -0.091],
      [1.304, 0.083, 0.086, -0.081],
    ],
    10,
    0.197,
    0.073
  )
  f.rod(0x181a1d, [-0.45, 1.218, -0.148], [-0.293, 1.218, -0.148], 0.017, 6, 0.065)
  f.box(black, -0.369, 1.215, -0.194, 0.164, 0.009, 0.071, 0.149)
  f.box(0xc78b35, -0.369, 1.246, -0.188, 0.02, 0.025, 0.012, 0.39)
}

let blueLens: T.BufferGeometry | undefined
function beaconLens() {
  if (blueLens) return blueLens
  const f = new Coach()
  f.grid(
    0x2257d3,
    40,
    9,
    (u, v) => {
      const a = tau * u
      const radius = 0.093 * Math.sqrt(Math.max(0, 1 - v ** 4)) * (1 + 0.036 * Math.cos(20 * a))
      return [radius * Math.sin(a), 0.16 * v - 0.019, radius * Math.cos(a)]
    },
    0.3,
    (u, v) =>
      0.55 +
      (0.29 + 0.27 * Math.cos(20 * u * tau)) * (1 - v) +
      4.8 * Math.max(0, Math.cos(u * tau)) ** 8 * (1 - 0.65 * v)
  )
  return (blueLens = f.finalize())
}

/** Light spill is baked into additive sprites, avoiding another scene light
 * or a change to the city's shadow passes as a pursuit starts or ends. */
export function patrolBeacon(body: T.Group, signal: T.Vector3) {
  const dome = new T.Mesh(
    beaconLens(),
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      transparent: true,
      forceSinglePass: true,
      opacity: 0.973,
      depthWrite: false,
    })
  )
  dome.name = 'Rotating blue beacon'
  dome.position.set(lensX, lensY, lensZ)
  body.add(dome)
  const halo = glow(body, 0x297fff, lensX, lensY + 0.052, lensZ, 1.455, 0.925, 0.83)
  halo.name = 'Blue beacon halo'
  const flash = glow(body, 0x789eff, lensX, lensY + 0.041, lensZ, 2.754, 0.122, 0.56)
  flash.name = 'Blue beacon streak'
  halo.renderOrder = flash.renderOrder = 1
  let on = true
  function beacon(active: boolean) {
    on = active
    halo.visible = flash.visible = active
    if (!on) {
      dome.material.color.setScalar(0.247)
      signal.setScalar(0)
    }
  }
  function update(time: number) {
    if (!on) return
    const phase = time * tau * 1.713
    const pulse = 0.049 + 0.951 * (0.5 + 0.5 * Math.cos(phase)) ** 3
    signal.y = pulse
    dome.rotation.y = phase
    dome.material.color.setRGB(0.91 + 9.75 * pulse, 0.91 + 3.46 * pulse, 1.38 + 2.91 * pulse)
    halo.material.opacity = 0.092 + 0.86 * pulse
    flash.material.opacity = 0.738 * pulse
  }
  return { beacon, update }
}
