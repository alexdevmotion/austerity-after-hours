import * as T from 'three'
import { circus } from '../outer.ts'
import { clamp } from '../world.ts'
import type { District } from './beltway.ts'
import { pigment } from './batch.ts'
import { random } from './atlas.ts'

type V = T.Vector3
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const up = v(0, 1, 0)
const tau = 2 * Math.PI
const gold = 0xffcb53,
  rope = 0xffdf9a,
  ivory = 0xfff9cd,
  hair = 0x291e27
const ramp = (t: number, a: number, b: number) => {
  const p = clamp((t - a) / (b - a), 0, 1)
  return p * p * (3 - 2 * p)
}

export const circusAxis = 0.35
export const pivotY = 14.75
export const anchor = (side: number) => v(side * 0.97, pivotY, side * 3.13)

function choreography(t: number, s: number) {
  const top = anchor(s)
  const raised = ramp(t, 0.72, 3.8) * (1 - ramp(t, 18.9, 21.42))
  const acquired = ramp(t, 0.08, 0.72) * (1 - ramp(t, 21.32, 21.97))
  const bow = Math.sin(Math.PI * ramp(t, 21.81, 23.91)) ** 2
  const split = ramp(t, 3.3, 4.52) * (1 - ramp(t, 5.25, 6.12)) + ramp(t, 8.35, 9.37) * (1 - ramp(t, 11.43, 12.41))
  const turn = ramp(t, 5.24, 7.53) + ramp(t, 12.51, 14.61) + ramp(t, 15.08, 17.41)
  const phase = (tau * (t - 1.36)) / 6
  // An 8.4 m pendulum completes a swing every six seconds. The
  // winches pay out the remaining rope for the opening and final bow.
  const swing = s * 0.681 * raised * Math.sin(phase)
  const yaw = 0.832
  const right = v(Math.sin(yaw), 0, Math.cos(yaw))
  const axis = (a: number) => v(Math.cos(yaw) * Math.sin(a), -Math.cos(a), -Math.sin(yaw) * Math.sin(a))
  const bar = top.clone().addScaledVector(axis(swing), 12.54 - 4.14 * raised)
  const theta = swing * 0.79 + s * (tau * turn + 0.23 * raised * Math.cos(phase))
  const down = axis(theta)
  const upright = axis(theta + 0.97 * bow)
  const front = axis(theta + 0.97 * bow - Math.PI / 2)
  const hips = bar.clone().addScaledVector(down, 1.103)
  const neck = hips.clone().addScaledVector(upright, -0.621)
  return { top, raised, acquired, bow, split, phase, right, axis, bar, theta, upright, front, hips, neck }
}

// The opening and bow stay in the front row. Follow each aerial pass
// from the edge of the ring, holding both performers in view between turns.
export function circusShot(seconds: number, aspect = 16 / 9) {
  const t = clamp(seconds, 0, circus.duration)
  const wide = ramp(t, 1.36, 3.83) * (1 - ramp(t, 18.3, 21.04))
  const first = ramp(t, 3.89, 5.86) * (1 - ramp(t, 9.74, 11.76))
  const second = ramp(t, 12.05, 13.89) * (1 - ramp(t, 16.98, 18.82))
  const near = first + second,
    side = t < 12 ? -1 : 1
  const camera = v().copy(circus.camera),
    target = v().copy(circus.target)
  const ratio = Math.max(0.56, aspect)
  let fov = Math.max(52, (2 * Math.atan(0.61 / ratio) * 180) / Math.PI)
  if (wide > 0) {
    const { bar, hips, neck } = choreography(t, side)
    const world = (p: V) => p.applyAxisAngle(up, circusAxis).add(v(circus.target.x, 0, circus.target.z))
    const focus = neck.clone().lerp(hips, 0.64)
    const stage = v(-14.31, 4.36, -0.16)
    const close = v(-9.72, focus.y * 0.69 + 0.85, bar.z * 0.78 + side * 0.83)
    const wideLens = Math.max(51, (2 * Math.atan(0.81 / ratio) * 180) / Math.PI)
    const closeLens = (2 * Math.atan(Math.max(2.23, 1.77 / ratio) / close.distanceTo(focus)) * 180) / Math.PI
    camera.lerp(world(stage.lerp(close, near)), wide)
    target.lerp(world(v(0, bar.y - 0.526, 0).lerp(focus, near)), wide)
    fov += wide * (wideLens + (closeLens - wideLens) * near - fov)
  }
  return { camera, target, fov }
}

function beams() {
  // A soft edge on each truncated cone, with the concentrated centre
  // of the spotlight landing on the ring. Both beams use one draw.
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 tint;
      varying vec3 view;
      varying vec3 origin,axis;
      varying vec2 coord;
      varying float disk;
      void main(){
        tint=instanceColor;
        coord=uv;
        disk=step(.51,-normal.y);
        vec4 local=instanceMatrix*vec4(position,1.);
        if(position.y<0.)local.y=.117;
        vec4 p=modelViewMatrix*local;
        view=p.xyz;
        origin=(modelViewMatrix*instanceMatrix*vec4(0.,.5,0.,1.)).xyz;
        axis=(modelViewMatrix*instanceMatrix*vec4(0.,-1.,0.,0.)).xyz;
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader: `
      varying vec3 tint;
      varying vec3 view;
      varying vec3 origin,axis;
      varying vec2 coord;
      varying float disk;
      void main(){
        if(!gl_FrontFacing && disk<.5)discard;
        // Distance from the viewing ray to the optical axis rather than
        // the nearer surface of the cone, so the air fades at its edges.
        vec3 ray=normalize(view);
        float c=dot(ray,axis);
        float t=clamp((c*dot(ray,origin)-dot(axis,origin))/max(.0001,dot(axis,axis)-c*c),0.,1.);
        vec3 centre=origin+t*axis;
        float r=length(cross(ray,centre))/mix(.13,2.47,t);
        float shaft=(1.-smoothstep(.029,.94,r))*(.15-.089*t)*(1.-smoothstep(.91,1.,t));
        float pool=(1.-smoothstep(.013,.5,length(coord-.5)))*.57;
        gl_FragColor=vec4(tint,mix(shaft,pool,disk));
      }
    `,
  })
  mat.forceSinglePass = true
  return new T.InstancedMesh(new T.CylinderGeometry(0.13, 2.47, 1, 24, 1, false), mat, 2)
}

// Body parts share an ellipsoid. One additional instanced cylinder mesh
// contains the taut ropes, pins and bars of both suspended trapezes.
export function trapeze(d: District, x: number, z: number) {
  const rig = new T.Group()
  rig.name = 'Circ / trapeze'
  rig.position.set(x, 0, z)
  rig.rotation.y = circusAxis
  d.scene.add(rig)
  const paint = new T.MeshPhongMaterial({ emissive: 0x1b0e06, specular: 0x4a3a30, shininess: 24 })
  // Fuller towards the ends than a sphere, so that the limbs meet at the joints.
  const body = new T.SphereGeometry(1, 12, 10)
  const skin = body.getAttribute('position')
  for (let i = 0; i < skin.count; i++) {
    const h = Math.abs(skin.getY(i))
    const wide = h > 0.999 ? 0 : Math.sqrt((1 - h ** 2.7) / (1 - h * h))
    skin.setXYZ(i, skin.getX(i) * wide, skin.getY(i), skin.getZ(i) * wide)
  }
  body.computeVertexNormals()
  const cast = new T.InstancedMesh(body, paint, 112)
  const rng = random(230886)
  const paper = Array.from({ length: 143 }, (_, i) => ({
    x: rng() * 4 - 2,
    z: i % 2 ? 1 : -1,
    spin: rng() * 9,
    delay: rng() * 0.82,
    speed: 5.74 + rng() * 3.43,
    reach: 3.71 + rng() * 6.41,
  }))
  const lines = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 8), paint, 10 + paper.length)
  for (let i = 0; i < paper.length; i++)
    lines.setColorAt(i + 10, pigment([gold, ivory, 0xf6633c, 0x63d9eb][i % 4]))
  const follow = beams()
  cast.name = 'Circ / acrobați'
  lines.name = 'Circ / scripeți'
  follow.name = 'Circ / proiectoare'
  for (const node of [cast, lines, follow]) {
    node.boundingSphere = new T.Sphere(v(0, 8, 0), 16)
    node.instanceMatrix.setUsage(T.DynamicDrawUsage)
    rig.add(node)
  }
  follow.renderOrder = 2
  cast.castShadow = true
  const pose = new T.Object3D(),
    dir = v()
  let previous = -1,
    painted = false

  function limb(mesh: T.InstancedMesh, a: V, b: V, r: number, ink: number, margin = 0) {
    const len = dir.subVectors(b, a).length()
    pose.position.lerpVectors(a, b, 0.5)
    pose.quaternion.setFromUnitVectors(up, dir.multiplyScalar(1 / len))
    pose.scale.set(r, mesh === cast ? len * 0.5 + margin : len, r)
    pose.updateMatrix()
    if (!painted) mesh.setColorAt(mesh.count, pigment(ink))
    mesh.setMatrixAt(mesh.count++, pose.matrix)
  }

  function pair(t: number, s: number) {
    const suit = s < 0 ? 0xef3437 : 0x31b7cc
    const stripe = s < 0 ? 0xffbe41 : 0xf7ebbf
    const skin = s < 0 ? 0xf9bd90 : 0xe9a46c
    const { top, raised, acquired, bow, split, phase, right, axis, bar, theta, upright, front, hips, neck } =
      choreography(t, s)
    const chest = hips.clone().addScaledVector(upright, -0.467)
    const waist = hips.clone().addScaledVector(upright, -0.211)
    const head = neck.clone().addScaledVector(upright, -0.132)
    const upper = (pt: V, h: number) => pt.clone().addScaledVector(upright, -h)
    const side = (pt: V, a: number) => pt.clone().addScaledVector(right, a)
    const frontward = (pt: V, a: number) => pt.clone().addScaledVector(front, a)
    const piece = (a: V, b: V, r: number, ink: number, f = 0.043) => limb(cast, a, b, r, ink, f)
    limb(lines, side(bar, -0.71), side(bar, 0.71), 0.038, gold)
    for (const dir of [-1, 1]) {
      const post = side(top, 0.642 * dir)
      const grip = side(bar, 0.642 * dir)
      limb(lines, grip, post, 0.021, rope)
      limb(lines, grip, upper(grip, 0.082), 0.055, ivory)
    }
    piece(side(hips, -0.066), side(hips, 0.066), 0.112, suit, 0.066)
    piece(hips, upper(waist, 0.05), 0.112, suit, 0.05)
    piece(waist, upper(chest, -0.03), 0.138, suit, 0.07)
    piece(side(chest, -0.115), side(chest, 0.115), 0.084, suit, 0.055)
    piece(upper(waist, -0.045), upper(waist, 0), 0.119, stripe, 0.012)
    piece(upper(chest, 0.04), head, 0.049, skin)
    piece(upper(neck, 0.063), upper(head, 0.049), 0.094, skin, 0.066)
    piece(frontward(upper(head, 0.052), -0.025), frontward(upper(head, 0.082), -0.03), 0.1, hair, 0.052)
    piece(frontward(upper(head, 0.052), -0.006), frontward(upper(head, 0.066), -0.008), 0.101, stripe, 0.006)
    piece(frontward(upper(head, -0.005), 0.095), frontward(upper(head, -0.022), 0.103), 0.014, skin, 0.012)
    piece(
      side(frontward(upper(head, -0.058), 0.085), -0.018),
      side(frontward(upper(head, -0.058), 0.085), 0.018),
      0.008,
      0x9c3a35,
      0.01
    )
    // One wears her hair in a bun, the other a moustache.
    if (s < 0) piece(frontward(upper(head, 0.09), -0.115), frontward(upper(head, 0.12), -0.12), 0.046, hair, 0.03)
    else
      piece(
        side(frontward(upper(head, -0.038), 0.093), -0.03),
        side(frontward(upper(head, -0.038), 0.093), 0.03),
        0.01,
        hair,
        0.012
      )
    for (let i = 0; i < 3; i++) {
      const chestPin = frontward(upper(waist, 0.1 + 0.08 * i), 0.137)
      piece(chestPin, upper(chestPin, 0.026), 0.017, ivory, 0.01)
    }
    for (const k of [-1, 1]) {
      const eye = side(frontward(upper(head, 0.012), 0.089), k * 0.036)
      piece(eye, upper(eye, 0.014), 0.011, hair, 0.003)
      const ear = side(frontward(head, -0.012), k * 0.093)
      piece(ear, upper(ear, 0.03), 0.017, skin, 0.013)
      // Gold braid continues over the back for the inverted passes.
      for (const depth of [-1, 1]) {
        const high = frontward(side(upper(chest, 0.037), k * 0.118), depth * 0.092)
        const low = frontward(upper(waist, 0.06), depth * 0.126)
        const middle = frontward(side(upper(chest, -0.073), k * 0.075), depth * 0.128)
        piece(high, middle, 0.016, stripe, 0.012)
        piece(middle, low, 0.014, stripe, 0.011)
      }
      const shoulder = side(chest, 0.18 * k)
      const shoulderCap = side(chest, 0.221 * k)
      const extended = side(shoulder, 0.569 * k)
      extended.y += 0.17 - 0.45 * bow
      const hand = extended.lerp(side(bar, 0.319 * k), acquired)
      const elbow = shoulder
        .clone()
        .lerp(hand, 0.52)
        .addScaledVector(front, 0.057 - 0.155 * bow)
      const wrist = hand.clone().lerp(elbow, 0.24)
      const hip = side(hips, k * 0.083)
      const kick = 0.31 * raised * (1 - split) * (k === s ? 1 : -1) * Math.cos(phase)
      const angle = theta + kick
      const angleOut = k * (0.062 + 1.341 * split)
      const step = (a: V, b: number, c: number) =>
        a
          .clone()
          .addScaledVector(axis(b), c * Math.cos(angleOut))
          .addScaledVector(right, c * Math.sin(angleOut))
      const knee = step(hip, angle, 0.413)
      const ankle = step(knee, angle + 0.19 * raised * (1 - split), 0.418)
      const toe = step(ankle, theta, 0.128).addScaledVector(front, 0.066)
      const calf = ankle.clone().lerp(knee, 0.7).addScaledVector(front, -0.016)
      piece(shoulder, shoulderCap, 0.066, stripe, 0.03)
      piece(shoulder, elbow, 0.051, suit, 0.03)
      piece(elbow, wrist, 0.039, skin, 0.03)
      piece(wrist.clone().lerp(elbow, 0.06), wrist, 0.043, stripe, 0.014)
      piece(wrist, hand, 0.033, skin, 0.024)
      piece(hip, knee, 0.078, suit, 0.036)
      const band = hip.clone().lerp(knee, 0.8)
      piece(band, band.clone().lerp(knee, 0.2), 0.069, stripe, 0.008)
      piece(knee, ankle, 0.045, ivory, 0.03)
      piece(knee, calf, 0.058, ivory, 0.055)
      piece(ankle, ankle.clone().lerp(knee, 0.1), 0.048, stripe, 0.012)
      piece(ankle, toe, 0.036, suit, 0.032)
    }
    const source = v(-4.11, 14.86, 5.01 * s)
    const ray = (source.y - 0.117) / (source.y - chest.y)
    const foot = source.clone().lerp(chest, ray)
    const reach = Math.hypot(foot.x, foot.z)
    if (reach > 8) {
      foot.x *= 8 / reach
      foot.z *= 8 / reach
    }
    limb(follow, foot, source, 1, s < 0 ? 0xffb03d : 0x6ad7fe)
  }

  // Use the spare instances in the rope draw for the two sprays of
  // coloured paper. Their drag slows the descent after the initial burst.
  function ovation(t: number) {
    for (const { x, z, spin, delay, speed, reach } of paper) {
      const u = t - (circus.duration - 3.13) - delay
      if (u <= 0 || u >= 2.29) continue
      const fade = 1 - ramp(u, 2.04, 2.29)
      const h = u < 1 ? u * speed * (1 - 0.5 * u) : speed * 0.5 - 2.67 * (u - 1)
      const travel = 1 - Math.exp(-1.43 * u)
      pose.position.set(
        x + travel * (x + Math.sin(spin + u * 2) * 0.47),
        0.31 + Math.max(0, h),
        z * (8.47 - travel * reach)
      )
      pose.rotation.set(2 * spin + 4 * u, spin + 7 * u, 4.68 * u)
      const size = Math.max(0.001, fade * ramp(u, 0, 0.11))
      pose.scale.set(0.061 * size, 0.19 * size, 0.016 * size)
      pose.updateMatrix()
      lines.setMatrixAt(lines.count++, pose.matrix)
    }
  }
  d.update.push((time, camera, _dusk, _hour, showSeconds) => {
    rig.visible = (camera.position.x - x) ** 2 + (camera.position.z - z) ** 2 < 72 * 72
    const t = showSeconds === undefined ? time % circus.duration : clamp(showSeconds, 0, circus.duration)
    if (!rig.visible || previous === t) return
    previous = t
    for (const mesh of [cast, lines, follow]) mesh.count = 0
    pair(t, -1)
    pair(t, 1)
    if (t > circus.duration - 3.13) ovation(t)
    for (const mesh of [cast, lines, follow]) {
      mesh.instanceMatrix.needsUpdate = true
      if (!painted) mesh.instanceColor!.needsUpdate = true
    }
    painted = true
  })
}
