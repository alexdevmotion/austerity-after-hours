import { Carter } from '../borgo/carter.ts'
import { folk, Gossip } from '../borgo/folk.ts'
import { crew } from '../carpati/desks.ts'
import { inside, mountainClerks, entrances, villageWindows } from '../carpati/places.ts'
import { trailStop } from '../carpati/terrain.ts'
import { coast } from '../litoral.ts'
import type { Task, Outfit } from '../models/people.ts'
import type { Actor } from '../physics.ts'
import type { Simulation } from '../simulation.ts'
import { distance, angle, clamp, type Pose } from '../world.ts'
import { unireaFloor } from '../outer-capital.ts'
import { recipients } from './sunday.ts'
import { peco } from '../peco-site.ts'
import { place } from './places.ts'
import type { Delivery } from './pocket.ts'

export type Resident = {
  ref: string
  pos: Pose
  seed: number
  outfit: Outfit
  task: Task
  seller?: Delivery
  after?: boolean
  recipient?: number
}
const pi = Math.PI
export const collective: Resident[] = [
  {
    ref: 'Doina',
    pos: place('alimentara', -6.46, 18.132, pi),
    seed: 10,
    outfit: 'clerk',
    task: 'serve',
    seller: 'ration',
  },
  {
    ref: 'Rodica',
    pos: place('alimentara', 9.67, 12.261, pi),
    seed: 3,
    outfit: 'clerk',
    task: 'serve',
    seller: 'fruit',
  },
  { ref: 'Tanti Mioara', pos: place('alimentara', 0.26, 5.63, 2.52), seed: 13, outfit: 'neighbour', task: 'chat' },
  { ref: 'Irina', pos: place('alimentara', -15.31, 18.125, pi), seed: 8, outfit: 'clerk', task: 'work' },
  { ref: 'Cezar', pos: place('alimentara', -18.41, 7.23, -0.27), seed: 6, outfit: 'postman', task: 'chat' },
  { ref: 'Livia', pos: place('alimentara', -17.93, 8.05, 2.39), seed: 10, outfit: 'neighbour', task: 'greet' },
  { ref: 'Maistrul Sandu', pos: place('factory', 0.27, 5.72, pi), seed: 6, outfit: 'factory', task: 'greet' },
  { ref: 'Nelu', pos: place('factory', -10.56, 16.17, pi), seed: 5, outfit: 'factory', task: 'work' },
  { ref: 'Cristina', pos: place('factory', -4.1, 13.93), seed: 2, outfit: 'factory', task: 'work' },
  { ref: 'Dan', pos: place('factory', -2.51, 16.34, pi), seed: 8, outfit: 'factory', task: 'work' },
  { ref: 'Radu', pos: place('factory', 12.22, 13.93), seed: 1, outfit: 'factory', task: 'work' },
  { ref: 'Paula', pos: place('factory', 5.21, 16.3, pi), seed: 4, outfit: 'factory', task: 'work' },
  { ref: 'Mircea', pos: place('factory', -15.48, 24.91, 0.37), seed: 7, outfit: 'factory', task: 'chat' },
  { ref: 'Liviu', pos: place('factory', -15.06, 25.99, 2.6), seed: 0, outfit: 'factory', task: 'chat' },
  { ref: 'Vasile', pos: place('promenade', -1.6, 10.43, pi), seed: 12, outfit: 'postman', task: 'serve' },
  { ref: 'Geta', pos: place('promenade', -20.41, 18.42, pi), seed: 5, outfit: 'clerk', task: 'serve' },
  { ref: 'Carmen', pos: place('promenade', -16.88, 18.45, pi), seed: 4, outfit: 'clerk', task: 'work' },
  { ref: 'Sanda', pos: place('promenade', 7.77, 14.12, pi), seed: 14, outfit: 'office', task: 'serve' },
  { ref: 'Emil', pos: place('promenade', 19.66, 17.41, pi), seed: 1, outfit: 'factory', task: 'chat' },
  { ref: 'Ileana', pos: place('promenade', 28.08, 17.37, pi), seed: 0, outfit: 'office', task: 'serve' },
  {
    ref: 'Tanti Veta',
    pos: place('village', -5.31, 14.58, 2.9),
    seed: 7,
    outfit: 'neighbour',
    task: 'greet',
    after: false,
  },
  {
    ref: 'Tanti Veta',
    pos: place('village', -2.2, 27.92, pi),
    seed: 7,
    outfit: 'neighbour',
    task: 'serve',
    after: true,
  },
  { ref: 'Lenuța', pos: place('village', 15.17, 30.23, pi), seed: 8, outfit: 'neighbour', task: 'chat' },
  { ref: 'Nea Petre', pos: place('village', 9.52, 17.19, 1.68), seed: 2, outfit: 'farmer', task: 'greet' },
  { ref: 'Gavrilă', pos: place('village', 5.49, 22.94, pi), seed: 1, outfit: 'farmer', task: 'chat' },
  { ref: 'Vali', pos: place('village', 4.31, 22.94, -1.7), seed: 2, outfit: 'neighbour', task: 'greet' },
  { ref: recipients[0].name, pos: recipients[0].pos, recipient: 0, seed: 25, outfit: 'neighbour', task: 'greet' },
  { ref: recipients[1].name, pos: recipients[1].pos, recipient: 1, seed: 5, outfit: 'postman', task: 'greet' },
  { ref: 'Cora', pos: peco.cashier, seed: 41, outfit: 'office', task: 'serve' },
  { ref: 'Dumitru', pos: peco.attendant, seed: 6, outfit: 'peco', task: 'work' },
  { ref: 'Nina', pos: place('alimentara', -19.86, 12.51, pi), seed: 12, outfit: 'clerk', task: 'serve' },
  { ref: 'Larisa', pos: unireaFloor.clerk, seed: 9, outfit: 'clerk', task: 'serve' },
  { ref: 'Nadia', pos: coast.clerk, seed: 10, outfit: 'btt', task: 'serve' },
  { ref: 'Gelu', pos: coast.dj, seed: 5, outfit: 'turist', task: 'chat' },
  { ref: 'Cătălin', pos: coast.friend, seed: 1, outfit: 'turist', task: 'greet' },
  { ref: 'Silvia', pos: coast.porter, seed: 16, outfit: 'office', task: 'serve' },
  { ref: 'Romică', pos: coast.sailor, seed: 3, outfit: 'turist', task: 'chat' },
  { ref: 'Corina', pos: coast.cox, seed: 2, outfit: 'btt', task: 'serve' },
  { ref: 'Sergiu', pos: coast.decks, seed: 7, outfit: 'turist', task: 'work' },
  { ref: crew.control, pos: mountainClerks.control, seed: 18, outfit: 'postman', task: 'serve' },
  { ref: crew.hydro, pos: mountainClerks.hydro, seed: 12, outfit: 'factory', task: 'work' },
  { ref: crew.chalet, pos: mountainClerks.chalet, seed: 13, outfit: 'farmer', task: 'serve' },
  { ref: crew.rescue, pos: mountainClerks.rescue, seed: 11, outfit: 'factory', task: 'greet' },
  { ref: crew.cableHigh, pos: mountainClerks.cableHigh, seed: 6, outfit: 'office', task: 'serve' },
  { ref: crew.cableLow, pos: mountainClerks.cableLow, seed: 16, outfit: 'factory', task: 'work' },
  { ref: crew.villageBread, pos: villageWindows.bread.clerk, seed: 7, outfit: 'clerk', task: 'serve' },
  { ref: crew.villagePost, pos: villageWindows.post.clerk, seed: 10, outfit: 'postman', task: 'work' },
  { ref: crew.workshop, pos: mountainClerks.workshop, seed: 19, outfit: 'factory', task: 'chat' },
  {
    ref: 'Emilia de la Râmnic',
    pos: inside(entrances.chalet, 2.1, 3.55, Math.PI / 2),
    seed: 11,
    outfit: 'neighbour',
    task: 'chat',
  },
  {
    ref: 'Petre din Arefu',
    pos: inside(entrances.chalet, -2.1, 3.55, -Math.PI / 2),
    seed: 25,
    outfit: 'factory',
    task: 'greet',
  },
  { ref: crew.hiker, pos: inside(trailStop, -0.26, -1.23, 0.1), seed: 5, outfit: 'neighbour', task: 'greet' },
  {
    ref: 'Tudor de la Brașov',
    pos: inside(trailStop, -1.59, -1.58, -0.91),
    seed: 4,
    outfit: 'neighbour',
    task: 'chat',
  },
  ...folk,
]

/** Shopkeepers and neighbours occupy the street just like other pedestrians.
 * Their home positions are used to rejoin the group after a nudge or a fall. */
export class Residents {
  actors: (Actor | undefined)[] = []
  readonly carter = new Carter()
  private gossip = new Gossip()
  byName(name: string) {
    return this.actors[collective.findIndex((row) => row.ref === name)]
  }
  clear() {
    for (const a of this.actors) if (a?.active) a.active = false
    this.carter.clear()
    this.gossip.reset()
  }
  update(g: Simulation, dt: number) {
    const p = g.player
    if (Math.max(Math.abs(p.x), Math.abs(p.z)) < 526) {
      this.clear()
      return
    }
    this.carter.update(g, dt, this.gossip)
    for (let i = 0; i < collective.length; i++) {
      const row = collective[i],
        home = row.pos
      let body = this.actors[i]
      const range = distance(p, home)
      const trip = g.life.sunday
      const receiving = trip.phase === 'drive' || g.life.panel === 'waybill'
      if (
        range > 62 ||
        (g.pocket.book.salvage === 3 && (row.ref === crew.hiker || row.ref === 'Tudor de la Brașov')) ||
        (row.recipient !== undefined && (!receiving || trip.route !== row.recipient)) ||
        (row.after !== undefined && g.pocket.book.ignat !== row.after)
      ) {
        if (body?.active) body.active = false
        continue
      }
      if (!body) {
        body = this.actors[i] = g.space.actor('friend')
        body.active = false
      }
      if (!body.active) {
        if (!g.space.canSpawn(body, home)) continue
        body.reset(home)
      }
      const d = distance(home, body)
      const yaw = Math.atan2(body.x - home.x, body.z - home.z)
      const focus = angle(Math.atan2(body.x - p.x, body.z - p.z) - home.yaw)
      const talking = range < 4.8 && Math.abs(focus) < 1.9
      if (talking) this.gossip.hear(g, row.ref)
      const facing = home.yaw + (talking ? clamp(focus, -0.88, 0.88) : Math.sin(g.time * 0.51 + i) * 0.12)
      body.walk(yaw, d < 0.046 ? 0 : Math.min(d * 5.7, 1.53), dt, d > 0.61 ? yaw : facing)
    }
  }
}
