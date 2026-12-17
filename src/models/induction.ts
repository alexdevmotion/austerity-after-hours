import * as T from 'three'
import { Forms, glow, type P } from './forms.ts'
import type { Weapon } from '../combat/arsenal.ts'

const tau = 2 * Math.PI
const polar = (a: number, y: number, r: number): P => [Math.cos(a) * r, y, Math.sin(a) * r]

/** All three signals use the same gauntlet and the same light anchor.
 * Local +Y follows the fingers through the aiming and recoil poses. */
export function induction(hand: T.Object3D) {
  const group = new T.Group()
  group.name = 'Canal 0 / induction cuff'
  hand.add(group)
  const shell = new Forms()
  shell.box(0x10213a, 0.049, 0.016, 0, 0.065, 0.185, 0.092, 0.17)
  shell.box(0x203757, 0.076, 0.027, 0, 0.028, 0.14, 0.085, 0.29)
  shell.box(0x101b2c, 0.091, 0.004, 0, 0.008, 0.087, 0.054)
  for (let i = 0; i < 5; i++) shell.box(0xb4eaff, 0.096, -0.027 + i * 0.015, 0, 0.003, 0.009, 0.038, 1.9)
  for (const s of [-1, 1]) {
    shell.rod(0x333e55, [0.026, -0.036, s * 0.056], [0.03, 0.135, s * 0.048], 0.012, 8, 0.27)
    shell.rod(0x909db5, [0.039, -0.041, s * 0.052], [0.041, 0.103, s * 0.048], 0.0035, 6, 0.55)
    shell.box(0xd78831, 0.072, 0.062, s * 0.044, 0.014, 0.021, 0.006)
  }
  const casework = shell.mesh()
  casework.castShadow = casework.receiveShadow = true
  group.add(casework)

  function halo(
    f: Forms,
    color: number,
    y: number,
    radius: number,
    width: number,
    light: number,
    start = 0,
    arc = tau
  ) {
    const n = Math.ceil(arc * 4)
    for (let i = 0; i < n; i++) {
      const a = start + (arc * i) / n
      const b = start + (arc * (i + 1)) / n
      f.rod(color, polar(a, y, radius), polar(b, y, radius), width, 6, light)
    }
  }

  const pulse = new Forms()
  for (const [y, r] of [
    [0.033, 0.073],
    [0.152, 0.063],
  ]) {
    halo(pulse, 0x1265e5, y, r, 0.011, 0.43)
    halo(pulse, 0x43ecff, y, r + 0.012, 0.004, 3.2)
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4
    pulse.rod(0x239fff, polar(a, 0.105, 0.072), polar(a, 0.171, 0.069), 0.007, 6, 2.4)
  }

  // Scatter is a spinning brass fan with three scalloped reflectors.
  const scatter = new Forms()
  halo(scatter, 0x9c421a, 0.046, 0.092, 0.02, 0.61)
  halo(scatter, 0xffc248, 0.031, 0.101, 0.007, 2.65)
  for (let i = 0; i < 3; i++) {
    const base = (i * tau) / 3
    for (let j = 0; j < 6; j++) {
      const a = base + (j - 3) * 0.275,
        b = a + 0.275
      const edge = (k: number) => 0.183 + 0.024 * Math.cos((k - 3) * 0.91)
      scatter.panel(
        0xf9a425,
        [polar(a, 0.043, 0.096), polar(b, 0.043, 0.096), polar(b, edge(j + 1), 0.156), polar(a, edge(j), 0.156)],
        0.4
      )
      scatter.panel(
        0x301c29,
        [polar(a, 0.074, 0.115), polar(b, 0.074, 0.115), polar(b, 0.114, 0.135), polar(a, 0.114, 0.135)],
        0.17
      )
      scatter.rod(0xffeb87, polar(a, edge(j), 0.156), polar(b, edge(j + 1), 0.156), 0.009, 6, 2.85)
      scatter.rod(0xff9a12, polar(a, 0.079, 0.12), polar(a, 0.109, 0.136), 0.005, 5, 2.6)
    }
    scatter.rod(0x603329, polar(base, 0.055, 0.112), polar(base, 0.2, 0.161), 0.009, 6, 0.55)
    scatter.ball(0xffcf63, ...polar(base, 0.18, 0.155), 0.016, 0.02, 0.016, 6, 1.62)
  }

  // Arc suspends a violet star between two split, counter-curved fins.
  const arc = new Forms()
  halo(arc, 0x883bde, 0.018, 0.082, 0.016, 0.45)
  halo(arc, 0xe39cff, 0.007, 0.091, 0.006, 3.4)
  for (let i = 0; i < 2; i++) {
    const base = Math.PI * i
    for (const side of [-1, 1]) {
      const a = base + side * 0.21
      const path = [polar(a, 0.021, 0.084), polar(a, 0.112, 0.144), polar(a, 0.22, 0.152), polar(a, 0.319, 0.092)]
      for (let j = 1; j < path.length; j++) {
        arc.rod(0x6424ab, path[j - 1], path[j], 0.018, 6, 0.48, j === 3 ? 0.004 : 0.018)
        arc.rod(
          0xe197ff,
          polar(a, path[j - 1][1], Math.hypot(path[j - 1][0], path[j - 1][2]) + 0.016),
          polar(a, path[j][1], Math.hypot(path[j][0], path[j][2]) + 0.016),
          0.0055,
          6,
          3.25
        )
      }
      arc.ball(0xf8daff, ...path[3], 0.012, 0.017, 0.012, 6, 4)
    }
    halo(arc, 0xb970ff, 0.215, 0.15, 0.004, 3, base - 0.85, 1.7)
  }

  const heads = {
    pulse: { mesh: pulse.mesh(), reach: 0.199, color: 0x28cfff, speed: 1.3, size: 1 },
    scatter: { mesh: scatter.mesh(), reach: 0.239, color: 0xff9424, speed: 1.8, size: 1.35 },
    arc: { mesh: arc.mesh(), reach: 0.257, color: 0xce65ff, speed: -1.27, size: 1.9 },
  }
  for (const [name, { mesh }] of Object.entries(heads)) {
    mesh.name = 'Induction / ' + name
    mesh.visible = false
    group.add(mesh)
  }
  const emitter = new T.Object3D()
  emitter.name = 'Induction / field centre'
  const light = new T.MeshBasicMaterial()
  const spark = new T.Mesh(new T.OctahedronGeometry(0.026), light)
  const bloom = glow(emitter, 0xffffff, 0, 0, 0, 0.4, 0.4)
  emitter.add(spark)
  group.add(emitter)
  let active: Weapon | undefined
  function update(signal: Weapon, time: number, point: number, fire: number, recharge: number) {
    group.visible = point > 0.23
    if (!group.visible) return
    const head = heads[signal]
    if (signal !== active) {
      if (active) heads[active].mesh.visible = false
      head.mesh.visible = true
      active = signal
      emitter.position.y = head.reach
      light.color.setHex(head.color).multiplyScalar(3.2)
      bloom.material.color.setHex(head.color)
    }
    const charge = Math.sin(Math.PI * recharge)
    head.mesh.rotation.y = head.speed * time + fire * 0.73 - Math.sign(head.speed) * recharge * tau * 3
    head.mesh.scale.y = 1 + 0.165 * charge
    spark.scale.setScalar(head.size * (1 + 0.18 * Math.sin(7 * time) + fire * 1.1 - charge * 0.65))
    spark.rotation.set(time * 2.3, time * 5, 0)
    bloom.material.opacity = (0.65 + fire - charge * 0.42) * point
  }
  // Effects keep a stable reference as the origin moves between the
  // wrist and the signal pistol. The induction glow stays with its cuff.
  const origin = new T.Object3D()
  emitter.add(origin)
  function redirect(target: T.Object3D = emitter) {
    if (origin.parent !== target) target.add(origin)
  }
  return { emitter: origin, update, redirect }
}
