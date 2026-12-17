import type * as T from 'three'
import { ticketBooth, waitingCommuters } from '../../metro-stops.ts'
import type { makePerson } from '../../models/people.ts'

const costumes = [
  [41, 'office'],
  [22, 'neighbour'],
  [45, 'office'],
  [37, 'factory'],
  [43, 'shopper'],
  [18, 'postman'],
  [13, 'neighbour'],
  [39, 'factory'],
  [42, 'neighbour'],
  [37, 'neighbour'],
  [33, 'office'],
] as const
const places = [
  [-36, 1],
  [-20, 1],
  [-20, -1],
  [-4, -1],
  [12, 1],
  [20, -1],
]

type Pose = {
  actor: number
  x: number
  z: number
  yaw: number
  y: number
  activity: 'desk' | 'wait' | 'bench' | 'gallery'
}

function arrangement(index: number): Pose[] {
  // Every station borrows a different set of faces from the same pool.
  // Reserve the east side of the final bench for the lost property story.
  const clerk = [0, 2, 6, 0][index]
  const swap = (id: number) => (id === clerk ? 0 : id)
  const desk: Pose = { actor: clerk, x: 0, z: ticketBooth.z + 0.46, yaw: Math.PI, y: 0.01, activity: 'desk' }
  const standing = waitingCommuters.map(
    (p, i): Pose => ({
      ...p,
      y: 0.004,
      actor: swap(1 + ((i + index) % 4)),
      activity: 'wait',
    })
  )
  const seated = places.map(([z, side], i): Pose => {
    const actor = swap(5 + ((i + index) % places.length))
    if (index === 3 && (i === 1 || i === 4)) {
      const west = i === 1
      return {
        actor,
        x: 0,
        y: 0,
        z: west ? -17.018 : 25.04,
        yaw: (west ? 1 : -1) * Math.PI * 0.5,
        activity: 'gallery',
      }
    }
    const s = z === 20 || index % 2 === 0 ? side : -side
    const slot = ((i * 3 + index * 2) % 5) - 2
    return { actor, x: s * 0.405, y: 0.014, z: z + slot * 0.612, yaw: -s * Math.PI * 0.5, activity: 'bench' }
  })
  return [desk, ...standing, ...seated]
}

export function passengers(root: T.Group, create: typeof makePerson) {
  const pool = costumes.map(() => ({
    actor: undefined as ReturnType<typeof makePerson> | undefined,
    frame: -1,
    station: -1,
  }))
  function person(id: number) {
    const [seed, outfit] = costumes[id]
    const occupant = create('citizen', seed, outfit)
    root.add(occupant.root)
    return occupant
  }
  let poses: Pose[] = [],
    current = -1
  return (index: number, time: number, travel: number, eye?: T.Vector3) => {
    if (current !== index) {
      current = index
      poses = arrangement(index)
    }
    const currentZ = travel + (eye?.z ?? 0)
    for (const slot of poses) {
      const { x, z, y, yaw, actor: id, activity } = slot
      const record = pool[id],
        distance = Math.abs(currentZ - z)
      if (distance >= 47) {
        if (record.actor) record.actor.root.visible = false
        continue
      }
      const p = (record.actor ??= person(id))
      const reenter = record.station !== index || !p.root.visible
      if (reenter) {
        p.root.name = activity === 'desk' ? 'Casă de abonamente' : 'Călător ' + id
        p.root.visible = true
        p.root.position.set(x, y, z)
        p.root.rotation.y = yaw
        record.station = index
      }
      if (activity === 'gallery') {
        // Keep the walk behind the curved parapet, clear of the round
        // centre column. Both ends of the loop are hidden by the walls.
        const u = ((time * 1.15 + id * 3.1) % 18.7) - 9.35
        p.root.position.set(yaw > 0 ? -u : u, 3.659 + 0.307 * (1 - (u * u) / 66.26), z)
      }
      const rate = distance < 13 ? 30 : distance < 27 ? 16 : 9
      if (!reenter && Math.abs(time - record.frame) < 1 / rate) continue
      record.frame = time
      if (activity === 'desk') {
        const here = eye && Math.abs(travel) < 0.001 && eye.z > 28.55 && Math.hypot(eye.x, eye.z - 28.68) < 4.2
        p.animate(time, 0, false, false, 0, {
          task: here ? 'chat' : undefined,
          speaking: !!here && time % 3.96 < 2.24,
          gaze: here ? eye : undefined,
        })
      } else {
        p.animate(
          time + id * 0.77 + index * 2.7,
          activity === 'gallery' ? 1.15 : 0,
          false,
          false,
          0,
          activity === 'bench' ? { audience: true } : activity === 'wait' ? { task: 'queue' } : {}
        )
      }
    }
  }
}
