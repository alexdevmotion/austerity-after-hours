import * as T from 'three'
import type { Actor, Physics } from '../../physics.ts'
import type { Point } from '../../world.ts'
import { carRain } from './rain.ts'
import { wiperThreshold } from '../../life/weather.ts'
import { windscreen } from './blades.ts'

const columns = 512,
  range = 92,
  turn = 2 * Math.PI
const rayX = new Float32Array(columns),
  rayZ = new Float32Array(columns)
for (let i = 0; i < columns; i++) {
  const angle = ((i + 0.5) / columns - 0.5) * turn
  rayX[i] = Math.sin(angle)
  rayZ[i] = -Math.cos(angle)
}
const bearing = (x: number, z: number) => columns * (0.5 + Math.atan2(x, -z) / turn)

/** A horizontal section of the streets around the car. Row zero stores the
 * nearest facade, row one the highest roofline behind it, and row two the
 * trees, lamps and signals in front. Storing each facade's plane in world
 * coordinates lets window reflections slide across the panels as we move.
 * No cube camera or additional scene renders, even for the mirrors. */
export class StreetProfile {
  readonly data = new Float32Array(columns * 3 * 4)
  readonly texture = new T.DataTexture(this.data, columns, 3, T.RGBAFormat, T.FloatType)
  readonly origin = new T.Vector2()
  private depth = new Float32Array(columns)
  private slope = new Float32Array(columns)
  private foreground = new Float32Array(columns)
  private source?: Physics
  private last = -Infinity

  constructor() {
    this.texture.wrapS = T.RepeatWrapping
    this.texture.needsUpdate = true
  }

  update(space: Physics, focus: Point, time: number) {
    const dt = time - this.last
    if (this.source === space && dt >= 0) {
      const travel = (focus.x - this.origin.x) ** 2 + (focus.z - this.origin.y) ** 2
      // Also refresh at rest for felled trees and broken street lamps.
      if ((dt < 1 / 28 && travel < 4) || (travel < 0.0324 && dt < 0.75)) return
    }
    this.source = space
    this.last = time
    this.origin.set(focus.x, focus.z)
    this.depth.fill(range)
    this.slope.fill(0)
    this.foreground.fill(48)
    this.data.fill(0)
    space.each(focus.x - range, focus.z - range, focus.x + range, focus.z + range, this.visit)
    this.texture.needsUpdate = true
  }

  private visit = (a: Actor) => {
    if (a.kind !== 'wall' || a.floor > 0 || a.height < 2.45) return true
    const x = a.x - this.origin.x,
      z = a.z - this.origin.y
    const kind = a.scenery?.kind
    if (kind === 'tree' || kind === 'signal' || a.lamp !== undefined) {
      const d = Math.sqrt(x * x + z * z)
      if (d < 0.45 || d >= 48) return true
      const type = kind === 'tree' ? 1 : kind === 'signal' ? 2 : 3
      const center = bearing(x, z)
      const half = (columns / turn) * Math.atan((type === 1 ? a.height * 0.43 : 1.65) / d)
      for (let i = Math.floor(center - half); i <= center + half; i++) {
        const col = i & (columns - 1)
        if (d >= this.foreground[col]) continue
        this.foreground[col] = d
        const base = (2 * columns + col) * 4
        this.data[base] = a.x
        this.data[base + 1] = a.z
        this.data[base + 2] = a.top
        this.data[base + 3] = type
      }
      return true
    }
    if (Math.max(a.w, a.d) < 2.2 || a.lift > 2.5) return true
    const c = Math.cos(a.yaw),
      s = Math.sin(a.yaw)
    const u = x * c - z * s,
      v = x * s + z * c
    const height = a.material === 'glass' ? -a.top : a.top
    // At most two faces of a convex building face the probe.
    if (Math.abs(u) > a.w / 2) this.facade(x, z, Math.sign(u) * c, -Math.sign(u) * s, a.w / 2, a.d / 2, height)
    if (Math.abs(v) > a.d / 2) this.facade(x, z, Math.sign(v) * s, Math.sign(v) * c, a.d / 2, a.w / 2, height)
    return true
  }

  private facade(x: number, z: number, nx: number, nz: number, inset: number, half: number, h: number) {
    x -= nx * inset
    z -= nz * inset
    const offset = x * nx + z * nz
    if (offset > range || offset < 0.06) return
    const plane = this.origin.x * nx + this.origin.y * nz + offset
    let a = bearing(x - nz * half, z + nx * half),
      b = bearing(x + nz * half, z - nx * half)
    if (a - b > columns / 2) a -= columns
    if (b - a > columns / 2) b -= columns
    const end = Math.max(a, b)
    for (let i = Math.ceil(Math.min(a, b) - 0.5); i + 0.5 <= end; i++) {
      const col = i & (columns - 1)
      const d = offset / (rayX[col] * nx + rayZ[col] * nz)
      if (d > range || d < 0) continue
      if (d < this.depth[col]) {
        this.depth[col] = d
        this.wall(col, nx, nz, plane, h)
      }
      const elevation = (Math.abs(h) - 1.1) / d
      if (elevation > this.slope[col]) {
        this.slope[col] = elevation
        this.wall(columns + col, nx, nz, plane, h)
      }
    }
  }

  private wall(column: number, nx: number, nz: number, plane: number, h: number) {
    const pos = column * 4
    this.data[pos] = nx
    this.data[pos + 1] = nz
    this.data[pos + 2] = plane
    this.data[pos + 3] = h
  }
}

const profile = new StreetProfile()
export const vehicleLight = {
  weather: { value: new T.Vector4() },
  daylight: { value: new T.Vector4(-0.104, 0.177, -0.979, 0) },
  rainfall: carRain,
  screenArea: { value: new T.Vector4() },
  screenAxis: { value: new T.Vector4() },
  cloudFront: { value: null as T.Texture | null },
  streetProfile: { value: profile.texture },
  streetOrigin: { value: profile.origin },
}

/** Call once before drawing any views of this frame, including the mirrors. */
export function updateVehicleLight(
  space: Physics,
  focus: Point,
  cloud: T.Texture,
  time: number,
  dusk: number,
  flash: number,
  winter: number,
  style = -1,
  rain = 1,
  sun?: { solarDir: { value: T.Vector3 }; midday: { value: number } }
) {
  carRain.value = rain
  const glass = rain >= wiperThreshold && windscreen(style)
  if (glass) {
    vehicleLight.screenArea.value.copy(glass.pivots)
    vehicleLight.screenAxis.value.copy(glass.axis)
  } else vehicleLight.screenAxis.value.setScalar(0)

  vehicleLight.weather.value.set(time, dusk, flash, winter)
  if (sun) {
    const { x, y, z } = sun.solarDir.value
    vehicleLight.daylight.value.set(x, y, z, sun.midday.value)
  }
  vehicleLight.cloudFront.value = cloud
  profile.update(space, focus, time)
}
