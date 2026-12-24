import * as T from 'three'
import type { Simulation } from '../simulation.ts'
import type { Footwork } from './footwork.ts'
import { bowInfo } from '../combat/hunting.ts'
import { induction } from './induction.ts'
import { glow } from './forms.ts'
import { boot, sleeve, type Outfit } from './first-person/clothing.ts'
import { dial, winding } from './first-person/dial.ts'
import { courierHand, boxingHand, type Grip } from './first-person/hands.ts'
import { forearm } from './summer/wrists.ts'
import { EyeSpanner } from './first-person/spanner.ts'
import { SignalGrip } from './signal-motion.ts'
import { HuntingGrip, brace, eyePull, pull } from './hunting.ts'
import { foreground, surface } from './first-person/surface.ts'
import { swimmerHands } from './first-person/swim.ts'

const { smoothstep: smooth, lerp, clamp } = T.MathUtils
const tau = 2 * Math.PI
type Rhythm = Pick<Footwork, 'move' | 'run' | 'cycle'>

/** Ilie's visible arms. Camera space is in metres, +X is the player's right.
 * Only their projected depth is compressed. The light and beam still use
 * the actual world position of the moving induction cuff. */
export function firstPersonHands(scene: T.Scene) {
  const view = new T.Group()
  view.name = 'Ilie / first person'
  view.visible = false
  scene.add(view)
  const { cloth, light, origin, swatch } = surface()
  const glove = courierHand(),
    mitt = boxingHand()
  const sleeves = new Map<Outfit, T.BufferGeometry>()
  const palms = new Map<Grip, T.BufferGeometry>()
  let watch: T.BufferGeometry | undefined
  function bare(grip: Grip) {
    if (!palms.has(grip)) palms.set(grip, courierHand(grip, true))
    return palms.get(grip)!
  }
  function clothing(id: Outfit, left = false) {
    if (left && id === 'vacanta') return (watch ??= forearm(true))
    if (!sleeves.has(id)) sleeves.set(id, sleeve(id))
    return sleeves.get(id)!
  }
  function arm(side: number) {
    const wrist = new T.Group(),
      elbow = new T.Group()
    const hand = new T.Mesh(glove, cloth),
      boxing = new T.Mesh(mitt, cloth)
    const coat = new T.Mesh(clothing('courier'), cloth)
    const name = side < 0 ? 'Left' : 'Right'
    wrist.name = name + ' / knuckles'
    elbow.name = name + ' / cuff'
    boxing.name = name + ' / ring glove'
    hand.name = name + ' / leather glove'
    coat.name = name + ' / sleeve'
    wrist.scale.x = elbow.scale.x = side
    wrist.add(hand, boxing)
    elbow.add(coat)
    view.add(wrist, elbow)
    return { side, elbow, wrist, coat, hand, boxing }
  }
  const arms = [arm(-1), arm(1)]
  const right = arms[1]
  const transmitter = new T.Group()
  transmitter.rotation.y = -Math.PI * 0.5
  transmitter.scale.setScalar(0.81)
  transmitter.position.y = 0.044
  right.wrist.add(transmitter)
  const coil = induction(transmitter)
  transmitter.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.castShadow = o.receiveShadow = false
      if (o.geometry.getAttribute('finish')) o.material = cloth
      else foreground(o.material)
    } else if (o instanceof T.Sprite) foreground(o.material)
  })
  const corona = glow(arms[0].wrist, 0x66e8ff, -0.005, 0.148, -0.037, 0.214, 0.214, 0)
  foreground(corona.material)
  const gauge = dial(right.elbow, cloth)
  const display = winding(transmitter, cloth)
  const shoe = new T.Mesh(boot('courier'), cloth)
  shoe.name = 'Left / boot'
  view.add(shoe)
  view.traverse((o) => {
    o.renderOrder = 980
    o.frustumCulled = false
  })
  const boots = new Map([['courier', shoe.geometry]])
  const axis = new T.Vector3(),
    across = new T.Vector3(),
    dorsal = new T.Vector3()
  const basis = new T.Matrix4()
  function orient(group: T.Object3D, x: number, y: number, z: number, roll: number) {
    axis.set(x, y, z).normalize()
    across.set(-axis.z, 0, axis.x).normalize()
    dorsal.crossVectors(across, axis)
    group.quaternion.setFromRotationMatrix(basis.makeBasis(across, axis, dorsal))
    group.rotateY(roll)
  }
  let spanner: EyeSpanner | undefined
  let swimming: ReturnType<typeof swimmerHands> | undefined
  let launcher: SignalGrip | undefined
  let hunting: HuntingGrip | undefined
  let signalGlove: T.BufferGeometry | undefined
  let pinchGlove: T.BufferGeometry | undefined
  const aimed = new T.Quaternion(),
    tilt = new T.Euler(0, 0, 0, 'YXZ'),
    spot = new T.Vector3(),
    held = new T.Vector3(0, 0.082, -0.0265)
  // The closed gloves are modelled round an upright handle. These turn that
  // handle to stand along +Y in either hand.
  const upright = [new T.Quaternion(0.5, 0.5, -0.5, 0.5).invert(), new T.Quaternion(0.5, -0.5, 0.5, 0.5).invert()]
  /** The bow crosses the sight from the left. The can comes up on the right. */
  function handle(
    kit: HuntingGrip,
    narrow: number,
    fit: number,
    lower: number,
    sway: number,
    bounce: number,
    pan: number,
    inhale: number,
    id: Outfit
  ) {
    const { focus, drawn, kick, tool, bow, can } = kit
    const loose = 1 - 0.8 * focus,
      close = 1 - 0.45 * narrow
    const drift = (0.012 * sway + 0.004 * pan) * loose,
      breath = (0.004 * inhale + 0.012 * bounce) * loose - 0.45 * lower
    const archer = tool === 'bow'
    if (archer) {
      spot.set(
        lerp(-0.2, -0.018, focus) * close + drift,
        lerp(-0.25, -0.128, focus) + breath,
        lerp(-0.5, -0.62, focus) + 0.03 * kick
      )
      aimed.setFromEuler(tilt.set(lerp(-0.12, 0.05, focus), lerp(0.3, 0.03, focus), lerp(-0.62, -0.3, focus)))
      bow.root.position.copy(spot)
      bow.root.quaternion.copy(aimed)
      bow.root.scale.setScalar(fit)
    } else {
      spot.set(
        lerp(0.19, 0.105, focus) * close + drift,
        lerp(-0.235, -0.165, focus) + breath + 0.004 * kick,
        lerp(-0.4, -0.47, focus) + 0.02 * kick
      )
      aimed.setFromEuler(tilt.set(lerp(-0.2, 0.06, focus), lerp(0.24, 0.07, focus), lerp(-0.16, -0.04, focus)))
      can.position.copy(spot)
      can.quaternion.copy(aimed)
      can.scale.setScalar(fit)
    }
    for (const { side, wrist, elbow, boxing, coat, hand } of arms) {
      const left = side < 0,
        grips = left === archer
      wrist.visible = elbow.visible = grips || (archer && focus > 0.02)
      if (!wrist.visible) continue
      wrist.scale.set(side * fit, fit, fit)
      elbow.scale.set(side * fit, 1, fit)
      if (grips) {
        wrist.quaternion.copy(aimed).multiply(upright[left ? 0 : 1])
        wrist.position.copy(spot).sub(axis.copy(held).multiplyScalar(fit).applyQuaternion(wrist.quaternion))
      } else {
        // Three fingers on the string, following it back to the cheek.
        axis
          .set(0.012, 0.012, brace + pull * eyePull * drawn)
          .multiplyScalar(fit)
          .applyQuaternion(aimed)
          .add(spot)
        wrist.position.set(axis.x + 0.035, axis.y - 0.05 - 0.5 * (1 - smooth(focus, 0, 0.8)), axis.z + 0.125)
        orient(wrist, -0.2, 0.3, -1, 0.5)
      }
      const pos = elbow.position.copy(wrist.position)
      orient(elbow, pos.x - side * (grips ? 0.3 : 0.42), pos.y + 0.37, pos.z + 0.02, side * 0.17)
      boxing.visible = false
      hand.visible = true
      hand.geometry =
        id === 'vacanta'
          ? bare(grips ? 'signal' : 'capsule')
          : grips
            ? (signalGlove ??= courierHand('signal'))
            : (pinchGlove ??= courierHand('capsule'))
      hand.scale.setScalar(1)
      hand.morphTargetInfluences![0] = 0
      coat.geometry = clothing(id, left)
    }
  }
  let lifted = 0,
    ready = 0,
    cuffPose = 0,
    last = -1,
    previous: Simulation | undefined
  let yaw = 0,
    pan = 0,
    needle = 0
  function update(g: Simulation, camera: T.PerspectiveCamera, active: boolean, dt: number, gait?: Rhythm) {
    if (!active) {
      previous = undefined
      view.visible = false
      if (swimming) swimming.root.visible = false
      return
    }
    const water = g.life.aquatics
    if (water?.active && !water.boat) {
      view.visible = water.dive > 0.03
      if (view.visible) {
        swimming ??= swimmerHands(swatch)
        if (!swimming.root.parent) view.add(swimming.root)
        const reset = g !== previous || !swimming.root.visible || g.time < last || g.time - last > 0.25
        view.position.set(0, 0, 0)
        view.quaternion.identity()
        for (const { wrist, elbow } of arms) wrist.visible = elbow.visible = false
        shoe.visible = false
        swimming.root.visible = true
        swimming.update(g, camera, Math.max(0, Math.min(dt, g.time - last)), reset)
      } else if (swimming) swimming.root.visible = false
      previous = g
      last = g.time
      lifted = ready = cuffPose = 0
      return
    }
    if (swimming) swimming.root.visible = false
    const a = g.action,
      t = g.time,
      ring = !!g.night.bout
    const reset = g !== previous || t < last || t - last > 0.25
    const step = reset ? 0 : Math.min(dt, t - last)
    const strike = a.punch,
      cover = a.guard,
      slip = Math.sin(Math.PI * a.dodge)
    const boxing = ring || a.fighting || !!strike || (cover > 0.001 && !a.aiming)
    const held = spanner?.tool.visible
    const wasSignal = launcher?.gun.root.visible
    const pistol = a.signal && !ring ? (launcher ??= new SignalGrip(right.wrist)) : undefined
    const wasHunting = hunting && (hunting.bow.root.visible || hunting.can.visible)
    const kit = ring ? undefined : a.carrying
    if (kit) {
      hunting ??= new HuntingGrip(view, true)
      hunting.update(t, kit, a.holdAim, a.recoil, a.bow.wait / bowInfo.recharge, reset)
    } else hunting?.hide()
    const wrench = a.wrench && !ring && !pistol ? (spanner ??= new EyeSpanner(right.wrist)) : undefined
    if (spanner) spanner.tool.visible = !!wrench
    wrench?.update(t, a)
    if (pistol) pistol.update(t, a.holdAim, a.recoil, a.signalReload, reset)
    else if (launcher) launcher.gun.root.visible = false
    if (launcher) coil.redirect(pistol?.gun.muzzle)
    // Let the new hand rise from below the frame, without a flash of
    // empty fists when stowing the tool after an ordinary walk.
    if (!reset && (!!held !== !!wrench || !!wasSignal !== !!pistol || !!wasHunting !== !!kit))
      lifted = cuffPose = 0
    const powered = !pistol && !kit && !wrench && !boxing && (a.aim > 0.012 || a.recoil > 0.02)
    const emphasis = powered ? Math.max(smooth(a.aim, 0.015, 0.83), smooth(a.recoil, 0.1, 0.79)) : 0
    const raised = boxing || wrench || pistol || kit ? 1 : emphasis
    const travel = step > 0 ? clamp(Math.sin(g.viewYaw - yaw) / step, -4, 4) : 0
    const charge = a.reload / a.info.recharge
    const level = a.reload ? 1 - charge : a.ammo / a.info.cells
    const drift = (v: number, target: number, speed: number) =>
      reset ? target : lerp(v, target, 1 - Math.exp(-step * speed))
    pan = drift(pan, travel, 12)
    needle = drift(needle, level, 21)
    // Roll the wrist under the frame when changing equipment. A direct
    // shot always gets the correct emitter on its first simulated frame.
    cuffPose =
      reset || wrench || pistol || kit || (a.recoil > 0.87 && powered)
        ? emphasis
        : cuffPose + clamp(emphasis - cuffPose, -step * 10.2, step * 9.7)
    lifted = drift(lifted, raised, raised > lifted ? 24 : 13)
    ready = drift(ready, boxing ? 1 : 0, boxing ? 17 : 10)
    yaw = g.viewYaw
    previous = g
    last = t
    const hitPoint = a.heavy ? 0.52 : 0.43
    const reach = smooth(strike, hitPoint - 0.26, hitPoint) * (1 - smooth(strike, hitPoint + 0.04, 0.94))
    const pose = Math.max(lifted, reach, cover, cuffPose)
    view.visible = pose > 0.008
    if (!view.visible) return
    camera.getWorldPosition(view.position)
    camera.getWorldQuaternion(view.quaternion)
    const id = ring ? 'ring' : g.life.wardrobe
    const kick = a.combo === 3 && !a.heavy && !ring && !wrench && !!strike
    const hook = a.combo === 2 && !a.heavy
    const overhead = ring && a.combo === 3 && !a.heavy
    const swing = a.heavy || hook ? 1 : -1
    const load = smooth(strike, 0, hitPoint - 0.23) * (1 - smooth(strike, hitPoint - 0.23, hitPoint))
    const evade = Math.sin(g.viewYaw - a.dodgeYaw) * slip
    const stride = (gait?.cycle ?? 0) * tau
    const pace = (gait?.move ?? 0) * (1 - a.hop)
    const sway = Math.sin(stride) * pace,
      bounce = Math.cos(2 * stride) * pace
    const inhale = Math.sin(2.93 * t),
      twitch = Math.sin(t * 5.31)
    const pull = Math.sin(Math.PI * charge)
    const chargeLift = smooth(pull, 0, 0.92)
    const impulse = a.recoil * (a.weapon === 'scatter' ? 1.26 : a.weapon === 'arc' ? 0.93 : 0.79)
    const narrow = clamp((1.21 - camera.aspect) / 0.76, 0, 1)
    const point = ring ? 0 : cuffPose
    const fit = 1 - 0.23 * narrow
    if (kit && hunting) {
      transmitter.visible = gauge.body.visible = corona.visible = shoe.visible = false
      const lower = a.recoil > 0 ? 0 : 1 - smooth(pose, 0.02, 0.99)
      handle(hunting, narrow, fit, lower, sway, bounce, pan, inhale, id)
      light.setHex(0)
      return
    }
    if (pistol) {
      transmitter.visible = gauge.body.visible = corona.visible = shoe.visible = false
      const lower = a.recoil > 0 ? 0 : 1 - smooth(pose, 0.02, 0.99)
      pistol.camera(narrow, fit, lower, sway, bounce, pan, inhale)
      for (const { side, wrist, elbow, boxing, coat, hand } of arms) {
        const left = side < 0
        wrist.visible = elbow.visible = !left || pistol.support > 0
        if (!wrist.visible) continue
        wrist.scale.set(side * fit, fit, fit)
        elbow.scale.set(side * fit, 1, fit)
        wrist.position.copy(left ? pistol.left : pistol.place)
        wrist.quaternion.copy(left ? pistol.palm : pistol.wrist)
        const pos = elbow.position.copy(wrist.position)
        orient(elbow, pos.x + (left ? 0.422 : -0.305), pos.y + (left ? 0.274 : 0.364), pos.z + 0.011, side * 0.17)
        boxing.visible = false
        hand.visible = true
        hand.geometry =
          id === 'vacanta'
            ? bare(left ? 'capsule' : 'signal')
            : left
              ? (pinchGlove ??= courierHand('capsule'))
              : (signalGlove ??= courierHand('signal'))
        hand.scale.setScalar(1)
        hand.morphTargetInfluences![0] = left ? pistol.relax : 0
        coat.geometry = clothing(id, left)
      }
      light.setHex(0xff6436).multiplyScalar(3.1 * a.recoil * a.recoil)
      if (a.recoil) coil.emitter.getWorldPosition(origin).applyMatrix4(camera.matrixWorldInverse)
      return
    }
    const spacing = a.weapon === 'pulse' ? -0.012 : a.weapon === 'scatter' ? 0.049 : 0.044
    const rightX = (0.169 - 0.048 * chargeLift + 0.011 * impulse) * (1 - 0.59 * narrow)
    const leftX = lerp(-0.212 * (1 - 0.39 * narrow), rightX - (0.225 + spacing) * fit, chargeLift)
    const change = Math.sin(Math.PI * smooth(point, 0, 0.99))
    const stow = change * (1 - reach)
    // Settle into a low guard, then turn the wrist and open the fingers
    // under the coils. During recharge the free palm rises to cup the field.
    for (const { side, wrist, elbow, boxing, coat, hand } of arms) {
      const left = side < 0
      const grip = left ? undefined : wrench
      const attack = !wrench && side === swing && !kick
      const extend = attack ? reach : 0
      const draw = attack ? load : 0
      const wide = attack && hook ? Math.sin(Math.PI * smooth(strike, hitPoint - 0.275, hitPoint + 0.05)) : 0
      const high = attack && overhead ? Math.sin(Math.PI * smooth(strike, 0.053, hitPoint + 0.03)) : 0
      const guard = smooth(cover, 0, 1)
      const flex = point * (left ? chargeLift : 1)
      const weight = 1 - smooth(pose, 0.02, 0.99)
      const x =
        (left ? 0.175 : 0.19) -
        0.043 * guard +
        0.062 * draw +
        0.084 * wide -
        0.158 * extend +
        (kick ? 0.076 * reach : 0)
      const y =
        (left ? -0.137 : -0.159) +
        0.088 * guard +
        (0.127 + (a.heavy ? 0.047 : 0)) * extend -
        0.064 * draw +
        0.101 * high -
        0.073 * slip
      const z =
        (left ? -0.357 : -0.323) + 0.021 * guard + 0.038 * draw - 0.31 * extend + 0.09 * wide + 0.035 * slip
      const tilt = (0.004 * inhale + 0.0025 * twitch * side + 0.009 * bounce) * (0.98 - 0.74 * point)
      const powerY = left
        ? -0.351 + 0.164 * chargeLift
        : -0.14 - 0.024 * chargeLift + 0.02 * impulse * (1 - 0.52 * narrow)
      const powerZ = left ? -0.268 - 0.033 * chargeLift : -0.433 + 0.042 * chargeLift + 0.054 * impulse
      wrist.scale.set(side * fit, fit, fit)
      elbow.scale.set(side * fit, 1, fit)
      const pos = wrist.position
      pos.set(
        lerp(side * x * (1 - (ring ? 0.13 : 0.33) * narrow), left ? leftX : rightX, point) +
          0.047 * evade +
          (0.009 * sway + 0.0031 * pan) * (1 - 0.7 * point),
        lerp(y, powerY, point) +
          tilt -
          0.36 * weight -
          0.033 * narrow -
          0.03 * a.kick -
          (left ? 0 : 0.274 * stow * pose),
        lerp(z, powerZ, point) - 0.075 * narrow + 0.04 * weight
      )
      if (grip) {
        grip.aim(ready, weight, narrow, fit, slip, sway, tilt - 0.03 * a.kick, pan)
        pos.copy(grip.place)
        wrist.quaternion.copy(grip.wrist)
      } else {
        if (wrench) {
          // Keep the off hand at the ribs while the tool crosses the chest.
          const cross = (wrench.back ? wrench.load : wrench.pass) + 0.55 * wrench.tuck
          pos.x -= 0.041 * cross
          pos.y -= 0.378 * (1 - ready) + 0.183 * cross + 0.047 * wrench.guard + 0.044 * wrench.hit
          pos.z += 0.102 * cross + 0.061 * wrench.hit
        }
        orient(
          wrist,
          -side * lerp(0.253 + 0.34 * extend + 0.11 * guard, left ? 0.48 : 0.14 + 0.29 * pull, point),
          lerp(
            0.948 + 0.36 * guard - 0.77 * extend,
            left ? 0.39 : 0.101 + 0.14 * impulse - 0.141 * chargeLift,
            point
          ) - (left ? 0 : 1.04 * stow),
          -1,
          side *
            lerp(
              (left ? 0.17 : 0.038) + (ring ? 0.21 : -0.109) * guard - 0.39 * extend,
              left ? 1.85 : -0.176 + 0.24 * chargeLift,
              point
            )
        )
      }
      elbow.position.copy(pos)
      orient(
        elbow,
        pos.x - side * (grip ? 0.361 - 0.058 * narrow : 0.298 + 0.06 * wide),
        pos.y + (grip ? 0.336 : 0.389 - 0.056 * wide),
        pos.z + 0.032,
        side * lerp(0.25, 0.058 + 0.079 * pull, point)
      )
      // The spare hand drops completely below the frame in a walking
      // carry. Skip both draws until it comes back up to guard.
      wrist.visible = elbow.visible = !left || (wrench ? ready > 0.008 : point < 0.998 || chargeLift > 0.008)
      hand.visible = !ring
      boxing.visible = ring
      hand.geometry = id === 'vacanta' ? bare(!!grip) : grip ? grip.hand : glove
      hand.scale.setScalar(grip ? 1 : 1.09 - 0.09 * point)
      hand.morphTargetInfluences![0] = grip
        ? 0
        : 0.019 * (1 - guard) * (1 - reach) * (1 + inhale) + flex * (left ? 0.945 : 0.41)
      coat.geometry = clothing(id, left)
    }
    shoe.visible = kick && reach > 0.008
    if (shoe.visible) {
      if (!boots.has(id)) boots.set(id, boot(g.life.wardrobe))
      shoe.geometry = boots.get(id)!
      shoe.position.set(lerp(-0.157, -0.012, reach), lerp(-0.55, -0.26, reach), lerp(-0.295, -0.859, reach))
      orient(shoe, 0.096, 0.68, -1, 0.123)
    }
    transmitter.visible = gauge.body.visible = point > 0.475
    corona.visible = transmitter.visible && chargeLift > 0.008
    if (corona.visible) {
      corona.material.color.setHex(a.info.color)
      corona.material.opacity = (0.28 + 0.055 * Math.sin(t * 18)) * chargeLift * point
    }
    if (transmitter.visible) {
      coil.update(a.weapon, t, 1, a.recoil, charge)
      display(level)
      gauge.needle.rotation.z = lerp(1.62, -1.62, needle) - 0.07 * a.recoil
      light.setHex(a.info.color).multiplyScalar((1 + 0.96 * a.recoil + 0.51 * pull) * point)
      coil.emitter.getWorldPosition(origin).applyMatrix4(camera.matrixWorldInverse)
      origin.lerp(arms[0].wrist.position, 0.31 * chargeLift)
    } else light.setHex(0)
  }
  return { root: view, update, emitter: coil.emitter }
}
