import * as T from 'three'
import { helicopter } from './models/aircraft.ts'
import { fitment } from './render/fitment.ts'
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
  let run: Simulation | undefined
  let index = 0
  const obj = new T.Object3D()
  return (g: Simulation) => {
    if (run !== g) {
      run = g
      last = []
      index = mesh.count = 0
    }
    if (!g.skid || !g.state.driving) {
      last = []
      return
    }
    const car = g.state.car
    const tires = fitment[g.state.style]
    const rear = offset(car, forward(car.yaw, -tires.rear))
    const pair = [-1, 1].map((s) => offset(rear, forward(car.yaw + Math.PI / 2, s * tires.tread)))
    if (last.length) {
      if (distance(pair[0], last[0]) < 0.13) return
      pair.forEach((p, i) => {
        const q = last[i]
        obj.position.set((p.x + q.x) / 2, 0.016, (p.z + q.z) / 2)
        obj.rotation.y = Math.atan2(p.x - q.x, p.z - q.z)
        obj.scale.set(tires.tread > 0.9 ? 0.34 : 0.18, 1, distance(p, q) + 0.06)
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
      const tires = fitment[g.state.style]
      const rear = offset(car, forward(car.yaw, -tires.rear))
      for (let i = 0; i < 48; i++) {
        const age = (g.time * 2.35 + i * 0.311) % 1
        const p = offset(
          offset(rear, forward(car.yaw + Math.PI / 2, (i % 2 ? 1 : -1) * (tires.tread + 0.83 * age))),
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
