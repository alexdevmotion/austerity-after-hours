import * as T from 'three'
import { helicopter } from './models/aircraft.ts'
import { roadSpray } from './render/spray.ts'
import { tireMarks } from './render/marks.ts'
import { distance, inLobby, race } from './world.ts'
import { seaAir } from './life/weather.ts'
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
    // City smoke. Against the clear sky of the coast it would read as stars.
    dust.visible =
      !g.state.upstairs &&
      !g.life.indoors &&
      g.life.winter < 0.3 &&
      seaAir(g.player.x, g.player.z) < 0.5 &&
      !inLobby(g.player)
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
