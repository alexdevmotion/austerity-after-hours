import { blowsFor, bodyFrame, changed, conditionFor, markSize } from './models/vehicles/wreckage.ts'
import type { Wounds } from './dynamics/contract.ts'
import { clamp } from './world.ts'

/** Bites out of the plan view of the car on the dashboard, where the metal is
 * really pushed in, and a mark beside every wheel that no longer runs true.
 * The plan is 42 by 79 units with the nose at the top. */
export class Silhouette {
  private mark = new Float64Array(markSize)
  private style = -1
  /** New SVG content, or nothing while the car is as it was. */
  draw({ damage, kind, style, w, d }: { damage: Wounds; kind: string; style: number; w: number; d: number }) {
    const moved = changed(this.mark, damage)
    if (!moved && style === this.style) return
    this.style = style
    const frame = bodyFrame(kind, style),
      across = 32 / w,
      along = 73 / d
    const point = (x: number, y: number) => clamp(x, 0, 42).toFixed(1) + ' ' + clamp(y, 0, 79).toFixed(1)
    let bites = ''
    for (const b of blowsFor(damage, frame)) {
      const x = 21 + clamp(b.x * across, -16, 16),
        y = 39.5 + clamp(b.z * along, -36.5, 36.5)
      const half = clamp(b.radius * across * 0.62, 2.6, 13),
        deep = clamp(b.crush * across * 1.5, 1.4, 12)
      const at = (u: number, v: number) => point(x - b.dz * u + b.dx * v, y + b.dx * u + b.dz * v)
      bites += `M${at(-half, -3)}L${at(-half * 0.42, deep * 0.62)}L${at(-half * 0.1, deep * 0.5)}L${at(half * 0.12, deep)}L${at(half * 0.55, deep * 0.44)}L${at(half, -3)}Z`
    }
    let wheels = ''
    for (const [i, wheel] of (conditionFor(damage, frame)?.wheels ?? []).entries())
      if (wheel.flat || wheel.bent > 0.3)
        wheels += `<rect x="${i % 2 ? 37.6 : 0.4}" y="${i < 2 ? 14 : 57}" width="4" height="10" rx="1" fill="var(--${wheel.flat ? 'red' : 'gold'})"/>`
    return (bites && `<path fill="#0b1619" stroke="none" d="${bites}"/>`) + wheels
  }
}
