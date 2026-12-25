import * as T from 'three'
import type { BodySize, Kind } from '../wreckage.ts'
import { DamageRig, clean, type VehicleDamage } from '../damage.ts'
import { roadLight, type Axles, type makeEnamel } from '../enamel.ts'
import type { Hinges } from '../parts.ts'
import { carRain } from '../rain.ts'
import { changePlate } from '../markings.ts'
import { bodyOf } from '../../../fleet.ts'
import { registration } from '../../../plates.ts'
import { sizeOf, type Card } from './card.ts'
import { cardOf } from './roster.ts'
import type { Hooded } from './skin.ts'
import { arriving, nearSuit, spray, streetSuit, type Edition } from './suits.ts'
import '../emblems/wear.ts'

/** The three draws of a shell or of one door. */
export type Leaf = {
  parent: T.Object3D
  steel: T.Mesh
  glazing?: T.Mesh | null
  transfers?: T.Mesh | null
}
export type Door = { s: number; hinge: T.Object3D; panel: T.Object3D; leaf: Leaf; at?: T.Vector3 }
type Flare = { home: T.Vector3 }

/** What a builder hands over so that its car can change clothes. */
export type Frame = {
  root: T.Group
  body: T.Group
  kind: Kind
  size?: BodySize
  finish: ReturnType<typeof makeEnamel>
  /** Shared with the ride, which reads it every frame. */
  hub: Axles
  hull: Leaf
  doors?: Door[]
  wheels?: T.Mesh[]
  /** Left then right. */
  lights?: Flare[]
  brakes?: Flare[]
  /** Things of the stand-in that the baked body brings itself. */
  spare?: (T.Object3D | undefined)[]
  /** For windows that the stand-in did without. */
  glass: T.Material
}
export type Level = 'near' | 'street' | 'queue'

const hingesOf = ({ sockets: s }: Card): Hinges => ({
  bonnet: s.hinge_bonnet,
  boot: s.hinge_boot,
  doorLeft: s.hinge_l,
  doorRight: s.hinge_r,
})

/** Wears the body built in code until the baked one has arrived, then changes
 * on the same meshes. Also keeps the damage of whichever is worn. */
export class Outfit {
  rig: DamageRig
  kind: Kind
  size?: BodySize
  /** The measured body, once it is on. */
  card?: Card
  readonly fitted: boolean
  private worn: T.Mesh[]
  private layers: { mesh: T.Mesh; suit: Hooded }[] = []
  private raised = false
  private last: VehicleDamage = clean

  constructor(
    private readonly car: Frame,
    private readonly style: number,
    private readonly level: Level,
    private readonly edition?: Edition,
    /** A number of its own, for the second car of a kind. */
    private readonly plate?: string
  ) {
    this.kind = car.kind
    this.size = car.size
    this.fitted = !!cardOf(style)
    this.renumber()
    this.worn = [car.hull, ...(car.doors ?? []).map((d) => d.leaf)].flatMap((leaf) =>
      [leaf.steel, leaf.glazing, leaf.transfers].filter((m): m is T.Mesh => !!m)
    )
    this.rig = this.refit()
    if (this.fitted) spray(car.finish, style, edition, plate)
  }

  /** True while the baked body is on its way. */
  get dressing() {
    return (
      this.fitted && !this.card && arriving(this.level === 'near' ? 'near' : 'street', this.style, this.edition)
    )
  }

  update(damage: VehicleDamage) {
    this.last = damage
    if (this.fitted && !this.card) this.dress()
    if (this.card) this.fold()
    this.rig.update(damage)
  }

  /** A borrowed body comes with the plates of its owner. */
  private renumber() {
    const labels = this.car.hull.transfers,
      own = registration(this.style)
    const from = this.card ? own : registration(bodyOf(this.style)),
      to = this.plate ?? own
    if (labels && from !== to) labels.geometry = changePlate(labels.geometry, from, to)
  }

  /** The rig remembers the shapes it was given, so new shapes need a new one. */
  private refit() {
    const rig = new DamageRig(this.kind, this.size)
    if (this.card) rig.hinges = hingesOf(this.card)
    for (const mesh of this.worn) rig.register(mesh)
    return (this.rig = rig)
  }

  private wear(
    leaf: Leaf,
    id: 'steel' | 'glazing' | 'transfers',
    geometry: T.BufferGeometry | null,
    sheet?: () => T.Material
  ) {
    let mesh = leaf[id]
    if (!geometry) {
      if (mesh) mesh.visible = false
      return
    }
    if (!mesh) {
      mesh = leaf[id] = new T.Mesh(geometry, this.car.glass)
      mesh.name = leaf.steel.name.replace('steel', id)
      mesh.receiveShadow = id === 'transfers'
      leaf.parent.add(mesh)
    }
    mesh.geometry = geometry
    if (sheet) mesh.material = sheet()
    this.worn.push(mesh)
    return mesh
  }

  private dress() {
    const { style, level, edition, car } = this
    const near = level === 'near' ? nearSuit(style, edition) : undefined
    const street = level === 'near' ? undefined : streetSuit(style, edition)
    const suit = near ?? street
    if (!suit) return
    const { card } = suit
    this.rig.update(clean)
    this.worn = []
    // A borrowed body was stretched to the right footprint. This one fits.
    car.root.scale.setScalar(1)
    this.place(card)
    const { hull } = car
    if (near) {
      for (const door of car.doors ?? []) {
        const side = door.s < 0 ? 'l' : 'r'
        const hinge = card.sockets[side === 'l' ? 'hinge_l' : 'hinge_r']
        if (hinge) {
          door.hinge.position.set(...hinge)
          door.at?.set(...hinge)
          door.panel.position.set(...hinge).negate()
        }
        this.wear(door.leaf, 'steel', near.doors[side].steel)
        this.wear(door.leaf, 'glazing', near.doors[side].glass)
        this.wear(door.leaf, 'transfers', near.doors[side].labels, suit.sheet)
      }
      for (const mesh of car.wheels ?? []) {
        const s = Math.sign(mesh.position.x),
          { front, rear, rear2 } = card.hub
        const behind = mesh.position.z > 0
        const second = rear2 !== undefined && mesh.name.endsWith('rear wheel') && !!car.hub.rear2
        const [x, y, z] = behind ? rear : front
        mesh.geometry = near.wheels[behind ? 1 : 0][s < 0 ? 'left' : 'right']
        mesh.scale.setScalar(1)
        mesh.position.set(s * x, y, second ? rear2 : z)
        delete mesh.userData.rest
      }
    }
    const steel = near ? near.steel : level === 'queue' ? street!.vacant : street!.steel
    this.layers = [
      { mesh: this.wear(hull, 'steel', steel.down)!, suit: steel },
      { mesh: this.wear(hull, 'glazing', suit.glass.down)!, suit: suit.glass },
    ]
    this.wear(hull, 'transfers', suit.labels, suit.sheet)
    this.renumber()
    for (const thing of car.spare ?? []) if (thing) thing.visible = false
    if (street) this.recede(street.far)
    this.card = card
    this.kind = 'dacia'
    this.size = sizeOf(card)
    this.raised = false
    this.refit()
  }

  /** Past the first crossing a single draw carries the whole car. */
  private recede(far: Hooded) {
    const { hull, body, finish } = this.car
    const close = new T.Group(),
      lod = new T.LOD(),
      distant = new T.Mesh(far.down, finish.mat)
    close.name = 'near'
    for (const mesh of [hull.steel, hull.glazing, hull.transfers]) if (mesh) close.add(mesh)
    distant.name = hull.steel.name.replace('steel', 'distant')
    distant.castShadow = distant.receiveShadow = true
    lod.addLevel(close, 0)
    lod.addLevel(distant, 46, 0.06)
    body.add(lod)
    this.worn.push(distant)
    this.layers.push({ mesh: distant, suit: far })
  }

  /** Axles, lamps and the shade on the road move to the measured places. */
  private place({ hub: { front, rear, rear2 }, lamps, size }: Card) {
    const { hub, finish, root, lights, brakes } = this.car
    Object.assign(hub, { x: front[0], y: front[1], front: front[2], rear: rear[2] })
    if (hub.rear2 !== undefined && rear2 !== undefined) hub.rear2 = rear2
    finish.hub.set(front[0], front[1], front[2], rear[2])
    const { frontRight: head, rearRight: tail } = lamps
    if (!head || !tail) return
    finish.lamps.set(head.at[0], head.at[1], tail.at[0], tail.at[1])
    for (const [i, s] of [-1, 1].entries()) {
      lights?.[i]?.home.set(s * head.at[0], head.at[1], head.at[2] - 0.03)
      brakes?.[i]?.home.set(s * tail.at[0], tail.at[1], tail.at[2] + 0.03)
    }
    const shade = root.getObjectByName('Contact shade') as T.Mesh<T.BufferGeometry, T.ShaderMaterial> | undefined
    const uniforms = shade?.material.uniforms
    if (!uniforms?.frame) return
    if (uniforms.frame.value.w) {
      uniforms.frame.value.set(front[0], front[2], rear[2], tail.at[0])
      uniforms.hull.value.set(size[0], size[2], Math.min(2, front[1] / 0.31))
      return
    }
    // Traffic shares one material for each size of car.
    shade!.removeFromParent()
    roadLight(root, hub, size[0], size[2])
  }

  /** A folding top goes up in rain or snow. */
  private fold() {
    const wet = carRain.value > 0.12
    if (wet === this.raised || this.layers.every(({ suit }) => suit.down === suit.up)) return
    this.raised = wet
    this.rig.update(clean)
    for (const { mesh, suit } of this.layers) mesh.geometry = suit[wet ? 'up' : 'down']
    this.refit()
  }
}
