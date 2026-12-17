import * as T from 'three'
import { helicopter } from './models/aircraft.ts'
import { roadSpray } from './render/spray.ts'
import { wheelGround } from './render/pavement.ts'
import { fitment } from './render/fitment.ts'
import { snowCover } from './life/weather.ts'
import { distance, local, race, sites, type Point } from './world.ts'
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

// Skids and pressed ruts share a fixed pool. A cross section along the tread
// keeps the ribs continuous even as the distance between frames changes.
export function tireMarks(scene: T.Scene) {
  const tread = [0, 98, 227, 247, 215, 83, 238, 242, 138, 242, 238, 83, 215, 247, 227, 98, 0]
  const profile = new T.DataTexture(new Uint8Array(tread.flatMap((v) => [0, v, 0, 255])), tread.length, 1)
  profile.magFilter = profile.minFilter = T.LinearFilter
  profile.needsUpdate = true
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      alphaMap: profile,
      transparent: true,
      opacity: 0.59,
      depthWrite: false,
    }),
    360
  )
  const asphalt = new T.Color(0x151126),
    slush = new T.Color(0x475861),
    earth = new T.Color(0x30200f),
    gravel = new T.Color(0x59402a)
  mesh.name = 'Tyre tracks'
  mesh.setColorAt(0, asphalt)
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.count = 0
  scene.add(mesh)
  const last: (Point | undefined)[] = []
  let run: Simulation | undefined
  let index = 0
  const obj = new T.Object3D()
  return (g: Simulation) => {
    if (run !== g) {
      run = g
      last.length = 0
      index = mesh.count = 0
    }
    if (!g.state.driving || g.car.immersion > 0) {
      last.length = 0
      return
    }
    const car = g.state.car
    const tires = fitment[g.state.style]
    const before = index
    for (let i = 0; i < 2; i++) {
      const p = local(car, i ? tires.tread : -tires.tread, tires.rear)
      const soil = wheelGround(p.x, p.z)
      const dirt = soil > 0.08
      if (soil < 0 || (!dirt && !g.skid)) {
        last[i] = undefined
        continue
      }
      const q = last[i]
      const length = q ? distance(p, q) : 0
      if (q && length < (dirt && !g.skid ? 0.34 : 0.13)) continue
      last[i] = p
      if (!q || length > 12) continue
      obj.position.set((p.x + q.x) / 2, 0.016, (p.z + q.z) / 2)
      obj.rotation.y = Math.atan2(p.x - q.x, p.z - q.z)
      obj.scale.set((tires.tread > 0.9 ? 0.34 : 0.2) * (dirt ? 1.28 : 1), 1, length + 0.025)
      obj.updateMatrix()
      mesh.setMatrixAt(index, obj.matrix)
      mesh.setColorAt(index, dirt ? (snowCover(p.x, p.z) > 0.55 ? slush : soil > 0.65 ? earth : gravel) : asphalt)
      mesh.count = Math.max(mesh.count, index + 1)
      index = (index + 1) % mesh.instanceMatrix.count
    }
    if (index !== before) mesh.instanceColor!.needsUpdate = mesh.instanceMatrix.needsUpdate = true
  }
}
export function effects(scene: T.Scene, grain: T.Texture) {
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
      intensity=.233*smoothstep(0.,3.,-view.z)*(1.-smoothstep(8.,18.,-view.z));}`,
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
  const spray = roadSpray(scene, grain)
  return (g: Simulation) => {
    spray(g)
    dust.material.uniforms.time.value = g.time
    dust.visible =
      !g.state.upstairs && !g.life.indoors && g.life.winter < 0.3 && distance(g.player, sites.lift) > 9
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
    finish.visible = g.raceIndex >= 0 || (!g.plan.ride && distance(g.player, cp) < 70 && g.state.driving)
    finish.position.set(cp.x, 0, cp.z)
    finish.rotation.y = n > 0 && race[n - 1].x === cp.x ? 0 : Math.PI / 2
  }
}
