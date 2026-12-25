import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Box3, Vector3 } from 'three'
import { isCivilian, vehicles } from '../../src/fleet.ts'
import { houseWalls } from '../../src/obstacles.ts'
import { CameraArm } from '../../src/render/camera-arm.ts'
import { Simulation } from '../../src/simulation.ts'

const path = process.argv[2]
assert(path, 'Pass the exported city.solids JSON as described in docs/city.md')
const street = JSON.parse(readFileSync(path, 'utf8'))
assert(Array.isArray(street) && street.length)
const covers = process.argv[3]
  ? JSON.parse(readFileSync(process.argv[3], 'utf8')).map((coords) => {
      assert(coords.length === 6 && coords.every(Number.isFinite))
      return new Box3(new Vector3().fromArray(coords), new Vector3().fromArray(coords, 3))
    })
  : []
const solids = [...street, ...houseWalls]
const dt = 1 / 60,
  idle = new Set(),
  drive = new Set(['ArrowUp']),
  brake = new Set(['Space'])
let frames = 0,
  fixedClose = 0,
  followClose = 0,
  worstChange = 0

// Both cameras watch the same physics tick. One retracts on obstruction at
// the driver's current pitch. The other can also rise above an obstruction.
const garage = [...vehicles.entries()].filter(([style]) => isCivilian(style))
for (const [style, body] of garage) {
  for (const launch of [30, 110]) {
    const g = new Simulation(
      solids,
      () => {},
      () => assert.fail('Unexpected save')
    )
    g.driveFromGarage(style, 'Pursuit')
    const fixed = new CameraArm(covers),
      follow = new CameraArm(covers)
    let prior = g.pitch
    for (let i = 0; i < 90; i++) g.step(idle, dt)
    for (let i = 0; i < 15 * 60; i++) {
      g.step(i < launch ? drive : brake, dt)
      if (g.chaseResult) break
      const car = g.car
      const boost = Math.min(1, Math.abs(g.speed) / 36)
      const view = {
        x: car.x,
        z: car.z,
        y: body.heavy ? body.height + 0.65 : 2.02,
        yaw: g.viewYaw,
        pitch: g.pitch,
        shoulder: 0,
        floor: 0,
        back: 6.37 + boost + (body.d - 4.42) * 0.88 + (body.heavy ? 1.79 : 0),
        vehicle: car,
        follow: false,
      }
      const baseline = fixed.resolve(g.space, view, dt)
      const eye = follow.resolve(g.space, { ...view, follow: true }, dt)
      const blocked = g.space.trace(view, eye, 0, (a) => a.person || a === car, 0.065)
      assert(!blocked.actor, body.name + ' blocked at tick ' + i)
      frames++
      if (baseline.clearance < 0.36) fixedClose++
      if (eye.clearance < 0.36) followClose++
      worstChange = Math.max(worstChange, Math.abs(eye.pitch - prior))
      prior = eye.pitch
    }
  }
}
console.log({
  runs: garage.length * 2,
  overhangs: covers.length,
  frames,
  fixedClose,
  followClose,
  maxTiltDegrees: (worstChange * 180) / Math.PI,
})
assert(followClose < fixedClose)
assert(worstChange < 0.1)
