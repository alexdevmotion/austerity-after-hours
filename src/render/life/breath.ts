import * as T from 'three'
import { lots } from '../../outer-capital.ts'
import { snowCover } from '../../life/weather.ts'
import type { Simulation } from '../../simulation.ts'

type Source = { root: T.Object3D; head: T.Object3D; seed: number; phase: number; since: number }
const limit = 112

/** The queue and farm share a single batch. Each cloud detaches from the
 * head bone as it leaves the mouth, so it hangs in the air as the line moves. */
export function coldAir(scene: T.Scene, noise: T.Texture) {
  const sources: Source[] = []
  const seconds = { value: 0 }
  const geometry = new T.PlaneGeometry()
  const gust = new T.InstancedBufferAttribute(new Float32Array(limit * 4), 4).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('gust', gust)
  const mesh = new T.InstancedMesh(
    geometry,
    new T.ShaderMaterial({
      uniforms: { seconds, wind: { value: noise } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
      attribute vec4 gust;
      uniform float seconds;
      varying vec3 mist;
      varying vec2 offset;
      void main(){
        float t=seconds-gust.x;
        float id=float(gl_InstanceID);
        float roll=sin(id*2.15);
        float size=.045+(.305+.05*roll)*t;
        vec3 p=instanceMatrix[3].xyz;
        p.xz+=gust.yz*t*(1.09-.38*t)-vec2(.107,-.048)*t*t;
        p.y+=(.09+.178*t+.044*roll)*t;
        vec4 v=viewMatrix*vec4(p,1.);
        v.xy+=position.xy*vec2(1.47,.94)*size;
        gl_Position=projectionMatrix*v;
        float mask=smoothstep(.02,.18,t)*(1.-smoothstep(.21,.98,t))*smoothstep(.38,.93,-v.z);
        offset=position.xy*2.;
        mist=vec3(gust.w*mask,t,id*11.37);
        if(t<0. || t>=1.)gl_Position=vec4(0.,0.,2.,1.);
      }`,
      fragmentShader: `
      uniform sampler2D wind;
      varying vec3 mist;
      varying vec2 offset;
      void main(){
        vec2 st=(offset*vec2(4.3,3.8)+vec2(mist.z+mist.y*.93,mist.z-mist.y*2.2))/512.;
        float f=texture2D(wind,st).g*.52+texture2D(wind,st*2.23).r*.29+texture2D(wind,st*5.45).b*.19;
        float d=dot(offset,offset);
        float alpha=mist.x*(1.-smoothstep(.03,1.,d))*smoothstep(.13,.74,f-.21*d);
        gl_FragColor=vec4(.735,.804,.861,alpha);
      }`,
    }),
    limit
  )
  mesh.count = 0
  mesh.name = 'Răsuflare'
  mesh.frustumCulled = mesh.visible = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  const point = new T.Vector3(),
    forward = new T.Vector3(),
    tmp = new T.Matrix4()
  let cursor = 0,
    until = 0,
    last: Simulation | undefined
  function add(root: T.Object3D, seed: number) {
    const head = root.getObjectByName('Head')
    if (head) sources.push({ root, head, seed, phase: (seed * 0.618034) % 1, since: 0 })
  }
  function update(g: Simulation, camera: T.PerspectiveCamera, dt: number) {
    if (g !== last) {
      last = g
      mesh.count = cursor = 0
      seconds.value = until = 0
      for (const src of sources) {
        src.phase = (src.seed * 0.618034) % 1
        src.since = 0
      }
    }
    const now = (seconds.value += dt)
    const l = lots.alimentara
    const shop = Math.abs(camera.position.x - l.x) < 33 && Math.abs(camera.position.z - l.z) < 45
    const snow = g.life.winter > 0.06
    if (!shop && !snow) {
      mesh.visible = false
      return
    }
    for (const src of sources) {
      const { root, head, seed } = src
      if (!root.visible || root.position.distanceToSquared(camera.position) > 165) continue
      const { x, z } = root.position
      const strength = shop
        ? x > l.x - 11.62 && x < l.x + 9 && Math.abs(z - l.z) < 26
          ? 0.68
          : 0
        : snowCover(x, z)
      if (
        !strength ||
        (seed === 0 && ((g.state.driving && !g.life.family.active) || g.transfer || g.hero.immersion))
      )
        continue
      const running = seed === 0 && g.hero.speed > 4.5
      src.phase = (src.phase + dt * (running ? 0.82 : 0.317 + 0.047 * Math.sin(seed * 5.17))) % 1
      if (src.phase > 0.207 || now - src.since < 0.066 || !dt) continue
      head.updateWorldMatrix(true, false)
      point.set(0, -0.031, 0.126).applyMatrix4(head.matrixWorld)
      if (point.y < 1.04) continue
      forward.set(0, 0, 1).transformDirection(head.matrixWorld)
      tmp.makeTranslation(point.x, point.y, point.z)
      mesh.setMatrixAt(cursor, tmp)
      const rate = 0.36 + 0.064 * Math.sin(now * 12.47 + seed)
      gust.setXYZW(cursor, now, forward.x * rate, forward.z * rate, strength * (running ? 0.167 : 0.092))
      mesh.instanceMatrix.needsUpdate = gust.needsUpdate = true
      cursor = (cursor + 1) % limit
      mesh.count = Math.min(limit, mesh.count + 1)
      src.since = now
      until = now + 1
    }
    mesh.visible = until > now
  }
  return { add, update }
}
export type ColdAir = ReturnType<typeof coldAir>
