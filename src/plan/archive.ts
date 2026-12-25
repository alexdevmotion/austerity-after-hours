import { jobs, tapes, type Job } from './districts.ts'
import { angle, clamp, type Pose } from '../world.ts'
import { vanStyle, vehicles } from '../fleet.ts'
import { perimeterLimit } from '../fringe.ts'
import { roadVersion } from '../storage.ts'

export const archiveKey = 'after-hours:plan:v1'
export const bonus = ['portocale', 'viteza', 'protocol'] as const
const eligible: string[] = [...jobs, ...tapes.map((t) => t.id), ...bonus, 'anexa-zero']
const finite = (n: unknown, limit: number) => typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= limit
export type Run = { style: number; samples: number[]; splits: number[] }

/** Profile progress is independent from the story checkpoint. Test drives
 * and campaign sessions can contribute to one archive without exchanging
 * player state, campaign checkpoints or an in-progress job. */
export class Archive {
  done = new Set<string>()
  best: Partial<Record<Job, number>> = {}
  ghost?: Run
  constructor(
    raw?: string | null,
    private readonly save?: (s: string) => void,
    private readonly reload?: () => string | null
  ) {
    if (!raw) return
    try {
      const obj = JSON.parse(raw)
      if (!obj || !Array.isArray(obj.done)) return
      this.done = new Set(eligible.filter((id) => obj.done.includes(id)))
      for (const id of jobs) {
        if (id === 'rally' && obj.road !== roadVersion) continue
        const n = obj.best?.[id]
        if (this.done.has(id) && finite(n, 1e6)) this.best[id] = n
      }
      const run: Run | undefined = obj.ghost
      if (!run || !this.best.rally || !Number.isInteger(run.style) || !vehicles[run.style]) return
      const { samples, splits } = run
      if (
        !Array.isArray(samples) ||
        samples.length < 6 ||
        samples.length > 5406 ||
        samples.length % 3 ||
        !samples.every((v, i) => Number.isInteger(v) && Math.abs(v) <= (i % 3 === 2 ? 3142 : perimeterLimit * 100))
      )
        return
      if (Math.abs(samples.length / 30 - this.best.rally) > 0.24) return
      if (
        !Array.isArray(splits) ||
        splits.length !== 5 ||
        !splits.every((n, i) => finite(n, 181) && (!i || n > splits[i - 1])) ||
        Math.abs(splits[4] - this.best.rally) > 0.02
      )
        return
      // The van's slot can move when the garage grows. Follow its saved
      // identity rather than repainting an existing rally ghost.
      this.ghost = { style: run.style === obj.serviceStyle ? vanStyle : run.style, samples, splits }
    } catch {
      /* A damaged profile does not invalidate the campaign. */
    }
  }
  get count() {
    return jobs.filter((j) => this.done.has(j)).length
  }
  get found() {
    return tapes.filter((t) => this.done.has(t.id)).length
  }
  get radio() {
    return this.found === tapes.length
  }
  get complete() {
    return this.count === jobs.length
  }
  get medal() {
    return (this.best.rally ?? Infinity) < 76
  }
  private better(id: Job, n: number) {
    const old = this.best[id]
    return !old || (id === 'taxi' ? n > old : n < old)
  }
  /** Another tab may have filed more work since this one opened. */
  private merge(other: Archive) {
    for (const id of other.done) this.done.add(id)
    for (const id of jobs) {
      const n = other.best[id]
      if (!n || !this.better(id, n)) continue
      this.best[id] = n
      if (id === 'rally') this.ghost = other.ghost
    }
  }
  private persist() {
    if (this.reload) this.merge(new Archive(this.reload()))
    this.save?.(
      JSON.stringify({
        done: [...this.done],
        best: this.best,
        ghost: this.ghost,
        serviceStyle: vanStyle,
        road: roadVersion,
      })
    )
  }
  discover(id: string) {
    if (!eligible.includes(id) || this.done.has(id)) return false
    this.done.add(id)
    this.persist()
    return true
  }
  score(id: Job, score: number, run?: Run) {
    if (!finite(score, 1e6)) return false
    const n = Math.max(0.01, Math.round(score * 100) / 100)
    if (!this.better(id, n)) return false
    this.done.add(id)
    this.best[id] = n
    if (id === 'rally') this.ghost = run
    this.persist()
    return true
  }
}
export function stamp(id: Job, value: number) {
  return id === 'power' ? value + ' turns' : id === 'taxi' ? value + ' lei' : value.toFixed(2) + ' s'
}
export function sample(samples: number[], p: Pose) {
  samples.push(Math.round(p.x * 100), Math.round(p.z * 100), Math.round(angle(p.yaw) * 1000))
}
export function ghostAt(run: Run, time: number): Pose {
  const a = run.samples,
    n = clamp(time * 10, 0, a.length / 3 - 1),
    i = Math.floor(n) * 3,
    f = n - i / 3
  const j = Math.min(i + 3, a.length - 3)
  return {
    x: (a[i] + f * (a[j] - a[i])) / 100,
    z: (a[i + 1] + f * (a[j + 1] - a[i + 1])) / 100,
    yaw: a[i + 2] / 1000 + f * angle((a[j + 2] - a[i + 2]) / 1000),
  }
}
