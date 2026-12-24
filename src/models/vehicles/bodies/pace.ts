/** Work that a car needs once, cut into steps. At most one step runs per
 * frame across the whole street, so a new body never costs a visible hitch. */
type Job<T> = { done?: { value: T }; steps?: Generator<void, T>; failed?: boolean }
const jobs = new Map<string, Job<unknown>>()
let last = -Infinity
const headless = typeof document === 'undefined'

export function gradually<T>(key: string, start: () => Generator<void, T> | undefined): T | undefined {
  let job = jobs.get(key) as Job<T> | undefined
  if (job?.done) return job.done.value
  if (job?.failed) return
  if (!job) {
    const steps = start()
    if (!steps) return
    jobs.set(key, (job = { steps }))
  }
  if (headless) {
    for (;;) {
      const r = job.steps!.next()
      if (r.done) return finish(job, r.value)
    }
  }
  const now = performance.now()
  if (now - last < 7) return
  try {
    const r = job.steps!.next()
    return r.done ? finish(job, r.value) : undefined
  } catch (error) {
    // The stand-in stays on. A bad file must not stop the street.
    job.failed = true
    console.error('Vehicle body', key, error)
  } finally {
    last = performance.now()
  }
}
export const gaveUp = (key: string) => !!jobs.get(key)?.failed
function finish<T>(job: Job<T>, value: T) {
  job.done = { value }
  job.steps = undefined
  return value
}
