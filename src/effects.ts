import * as T from 'three'
import { Batch } from './city/batch'
import { distance, forward, offset, race, sites, type Point } from './world.ts'
import type { Simulation } from './simulation.ts'

function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const p = c.getContext('2d')!
  const grad = p.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, '#fff')
  grad.addColorStop(0.28, '#ffffffaa')
  grad.addColorStop(1, '#ffffff00')
  p.fillStyle = grad
  p.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}

// A small pool of tire marks persists after a slide, even if the driver gets out.
function tireMarks(scene: T.Scene) {
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x151126,
      transparent: true,
      opacity: 0.59,
      depthWrite: false,
    }),
    360
  )
  mesh.frustumCulled = false
  mesh.count = 0
  scene.add(mesh)
  let last: Point[] = []
  let index = 0
  const obj = new T.Object3D()
  return (g: Simulation) => {
    if (!g.skid || !g.state.driving) {
      last = []
      return
    }
    const car = g.state.car
    const rear = offset(car, forward(car.yaw, -1.23))
    const pair = [-1, 1].map((s) => offset(rear, forward(car.yaw + Math.PI / 2, s * 0.73)))
    if (last.length) {
      if (distance(pair[0], last[0]) < 0.13) return
      pair.forEach((p, i) => {
        const q = last[i]
        obj.position.set((p.x + q.x) / 2, 0.016, (p.z + q.z) / 2)
        obj.rotation.y = Math.atan2(p.x - q.x, p.z - q.z)
        obj.scale.set(0.18, 1, distance(p, q) + 0.06)
        obj.updateMatrix()
        mesh.setMatrixAt(index, obj.matrix)
        mesh.count = Math.max(mesh.count, index + 1)
        index = (index + 1) % 360
      })
      mesh.instanceMatrix.needsUpdate = true
    }
    last = pair
  }
}
function helicopter(scene: T.Scene, map: T.Texture) {
  const rig = new T.Group()
  scene.add(rig)
  const b = new Batch()
  const shell = 0x26223b,
    glass = 0x8ac9df
  b.box(0, 0, 0, 1.85, 1.57, 3.6, shell, true)
  b.box(0, -0.2, -1.92, 1.68, 1.15, 1.07, shell, true)
  b.box(0, 0.15, -2.16, 1.59, 0.66, 0.69, glass, true)
  b.box(0, 0.89, 0.34, 1.23, 0.48, 2.04, shell, true)
  b.box(0, 1.42, 0.25, 0.135, 0.78, 0.135, shell)
  b.box(0, 0.15, 4, 0.37, 0.45, 5, shell, true)
  b.box(0, 0.73, 6.42, 0.16, 1.84, 0.56, shell, true)
  b.box(0, 1.7, 6.42, 0.17, 0.12, 0.43, 0xff2642)
  for (const s of [-1, 1]) {
    b.box(0.93 * s, 0.24, -0.56, 0.052, 0.57, 1.98, glass)
    b.box(0.94 * s, -0.22, 0, 0.03, 0.18, 3.5, 0xf3424c)
    b.box(1.11 * s, -1.31, 0, 0.112, 0.12, 3.73, shell, true)
    for (const z of [-1, 1]) b.strut([s * 0.62, -0.54, z], [s * 1.11, -1.31, z], 0.05, shell)
  }
  const m = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  rig.add(b.emit(scene, m, 'Ministerul'))
  const rotor = new Batch()
  rotor.box(0, 0, 0, 11, 0.05, 0.22, shell, true)
  rotor.box(0, 0, 0, 0.22, 0.05, 11, shell, true)
  const blade = rotor.emit(scene, m, 'Rotor')
  blade.position.set(0, 1.83, 0.24)
  rig.add(blade)
  const beam = new T.Mesh(
    new T.ConeGeometry(5, 1, 24, 1, true).translate(0, -0.5, 0),
    new T.ShaderMaterial({
      depthWrite: false,
      transparent: true,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 v;void main(){gl_FragColor=vec4(.54,.78,1.,.04+pow(v.y,5.)*.17);}',
    })
  )
  const pool = new T.Mesh(
    new T.PlaneGeometry(12, 12).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      color: 0xb1e5ff,
      opacity: 0.7,
    })
  )
  const light = new T.Sprite(
    new T.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: T.AdditiveBlending })
  )
  light.scale.setScalar(4)
  scene.add(beam, pool, light)
  const down = new T.Vector3(0, -1, 0),
    dir = new T.Vector3()
  return (g: Simulation) => {
    const t = g.time,
      p = g.player
    const active = g.state.stars >= 4
    rig.visible = beam.visible = pool.visible = light.visible = active
    if (!active) return
    const f = forward(g.viewYaw, 39)
    rig.position.set(
      p.x + f.x + Math.sin(t * 0.36) * 18,
      15 + Math.cos(t * 0.55) * 1.5,
      p.z + f.z + Math.cos(t * 0.36) * 13
    )
    rig.rotation.set(0.04, g.viewYaw + Math.PI + 0.48 * Math.sin(t * 0.48), 0.17 * Math.sin(t * 0.7), 'YXZ')
    blade.rotation.y = t * 27
    pool.position.set(p.x + Math.sin(t * 1.4) * 3, 0.036, p.z + Math.cos(t * 1.4) * 4)
    beam.position.copy(rig.position)
    beam.position.y -= 1
    light.position.copy(beam.position)
    dir.subVectors(pool.position, beam.position)
    beam.scale.y = dir.length()
    beam.quaternion.setFromUnitVectors(down, dir.normalize())
  }
}
export function effects(scene: T.Scene) {
  const map = glowTexture(),
    tracks = tireMarks(scene),
    patrol = helicopter(scene, map)
  const ring = new T.Mesh(
    new T.RingGeometry(1.25, 1.31, 64).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xffdd57, side: T.DoubleSide, transparent: true, opacity: 0.8 })
  )
  scene.add(ring)
  const points = new Float32Array(400 * 3)
  for (let i = 0; i < points.length; i++) points[i] = Math.random() - 0.5
  const dustGeometry = new T.BufferGeometry()
  dustGeometry.setAttribute('position', new T.BufferAttribute(points, 3))
  const dust = new T.Points(
    dustGeometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 } },
      blending: T.AdditiveBlending,
      vertexShader: `uniform float time; varying float intensity; void main(){
      vec3 p=position*vec3(36.,12.,36.);
      p.x+=sin(time*1.3+p.z)*.4; p.y=mod(p.y-time*.55,12.);
      p.xz=mod(p.xz-cameraPosition.xz+18.,36.)-18.+cameraPosition.xz;
      vec4 view=viewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp(26./(-view.z),1.,5.);
      intensity=.53*smoothstep(0.,3.,-view.z)*(1.-smoothstep(8.,18.,-view.z));}`,
      fragmentShader:
        'varying float intensity;void main(){gl_FragColor=vec4(1.,.57,.29,intensity*(1.-smoothstep(.2,.48,length(gl_PointCoord-.5))));}',
    })
  )
  dust.frustumCulled = false
  scene.add(dust)
  const finish = new T.Mesh(
    new T.TorusGeometry(6, 0.13, 6, 56, Math.PI),
    new T.MeshBasicMaterial({ color: 0xf3bfff })
  )
  scene.add(finish)
  const splash = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map,
      color: 0xd9b7dd,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    48
  )
  splash.frustumCulled = false
  scene.add(splash)
  const obj = new T.Object3D()
  return (g: Simulation, camera: T.Camera) => {
    dust.material.uniforms.time.value = g.time
    dust.visible = !g.state.upstairs && distance(g.player, sites.lift) > 9
    tracks(g)
    patrol(g)
    const goal = g.goal
    ring.visible = !!goal && !g.state.driving && distance(g.player, goal) < 44 && g.tuning < 0
    if (goal) {
      ring.position.set(goal.x, g.state.upstairs ? 5.15 : 0.054, goal.z)
      ring.material.color.set(g.waypoint ? 0x5bfbd5 : 0xffda4b)
      ring.scale.setScalar(1 + Math.sin(g.time * 3) * 0.06)
    }
    const n = Math.max(0, g.raceIndex),
      cp = race[n]
    finish.visible = g.raceIndex >= 0 || (distance(g.player, cp) < 70 && g.state.driving)
    finish.position.set(cp.x, 0, cp.z)
    finish.rotation.y = n > 0 && race[n - 1].x === cp.x ? 0 : Math.PI / 2
    const car = g.state.car,
      v = Math.abs(g.speed)
    splash.visible = g.state.driving && v > 7
    if (splash.visible) {
      const rear = offset(car, forward(car.yaw, -1.23))
      for (let i = 0; i < 48; i++) {
        const age = (g.time * 2.35 + i * 0.311) % 1
        const p = offset(
          offset(rear, forward(car.yaw + Math.PI / 2, (i % 2 ? 1 : -1) * (0.73 + 0.83 * age))),
          forward(car.yaw + g.slip, -age * v * 0.36)
        )
        obj.position.set(p.x, 0.16 + Math.sin(age * 3.14) * (0.2 + (i % 7) * 0.09), p.z)
        obj.quaternion.copy(camera.quaternion)
        obj.scale.setScalar((g.skid ? 2.3 : 1.3) * Math.sin(age * 3.14) * Math.min(1, (v - 7) / 11))
        obj.updateMatrix()
        splash.setMatrixAt(i, obj.matrix)
      }
      splash.instanceMatrix.needsUpdate = true
    }
  }
}
