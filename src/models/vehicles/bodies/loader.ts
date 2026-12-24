import { Packet } from './unpack.ts'

/** The near file is the whole car. The street file holds the two lighter
 * versions, which is all that traffic ever needs. */
export type Level = 'near' | 'street'
// Node has no bundler and runs the game on the bodies built in code.
const files: Record<string, string> = import.meta.env
  ? import.meta.glob<string>('./*.glb', { eager: true, import: 'default', query: '?url' })
  : {}

type Entry = { packet?: Packet; asked: boolean; tries: number }
const shelf = new Map<string, Entry>()
const waiting: { key: string; near: boolean }[] = []
let busy = 0
const path = (master: string, level: Level) => './' + master + (level === 'street' ? '.street' : '') + '.glb'

function next() {
  while (busy < 4 && waiting.length) {
    // The car somebody is about to sit in goes first.
    const at = Math.max(
      0,
      waiting.findIndex((w) => w.near)
    )
    const { key } = waiting.splice(at, 1)[0]
    const entry = shelf.get(key)!
    busy++
    entry.tries++
    Promise.all([fetch(files[key]), Packet.ready])
      .then(([r]) => {
        if (!r.ok) throw Error(r.statusText)
        return r.arrayBuffer()
      })
      .then((data) => {
        entry.packet = new Packet(new Uint8Array(data))
      })
      .catch(() => {
        // Without its file the car keeps the body built in code. Try twice more.
        entry.asked = entry.tries > 2
      })
      .finally(() => {
        busy--
        next()
      })
  }
}

/** The opened file, or nothing while it is on its way. Asking starts the download. */
export function body(master: string, level: Level): Packet | undefined {
  const key = path(master, level)
  let entry = shelf.get(key)
  if (!entry) shelf.set(key, (entry = { asked: false, tries: 0 }))
  if (!entry.packet && !entry.asked && files[key]) {
    entry.asked = true
    waiting.push({ key, near: level === 'near' })
    next()
  }
  return entry.packet
}

/** No file will come: there is none, or three downloads failed. */
export function missing(master: string, level: Level) {
  const key = path(master, level),
    entry = shelf.get(key)
  return !entry?.packet && (!files[key] || (entry?.tries ?? 0) > 2)
}

/** Hand over a file directly, for tests and tools. */
export async function supply(master: string, level: Level, bytes: Uint8Array) {
  await Packet.ready
  shelf.set(path(master, level), { packet: new Packet(bytes), asked: true, tries: 1 })
}
