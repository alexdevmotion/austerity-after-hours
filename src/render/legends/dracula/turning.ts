import * as T from 'three'
import { turning, type TurnFrame } from '../../../models/legends/vlad-turn.ts'
import type { Voivode } from '../../../models/legends/vlad.ts'
import { flock } from './bats.ts'

export { turning, turnLength, type TurnFrame } from '../../../models/legends/vlad-turn.ts'

const { sin, cos, PI, min } = Math
const { smoothstep: smooth, lerp, clamp } = T.MathUtils
const share = (i: number, by: number) => (i * by) % 1

/** Cold mist that the burning hem gives off: soft cards round his feet. */
function mist(count: number) {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  const own = new Float32Array(count * 4)
  for (let i = 0; i < count; i++)
    own.set([share(i, 0.618034), share(i, 0.7549), share(i, 0.5698), share(i, 0.379)], i * 4)
  g.setAttribute('own', new T.InstancedBufferAttribute(own, 4))
  g.instanceCount = count
  const uniforms = {
    time: { value: 0 },
    turn: { value: 0 },
    thick: { value: 0 },
    glow: { value: 0 },
    at: { value: new T.Vector3() },
  }
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    // The target's alpha holds the gloss of the floor and is left alone.
    blending: T.CustomBlending,
    blendSrc: T.SrcAlphaFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneFactor,
    uniforms,
    vertexShader: /*glsl*/ `
attribute vec4 own;uniform float time,turn;uniform vec3 at;varying vec2 vUv;varying vec3 vOwn;
void main(){
 vec3 right=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])+vec3(1e-5,0.,0.));
 // Each card climbs once through the change and curls as it goes.
 float age=fract(turn*2.6+own.x);
 float a=own.y*6.2832+age*1.9+time*.12,r=.26+.34*own.z+.45*age;
 vec3 p=at+vec3(cos(a)*r,.04+1.25*age*age+.3*age,sin(a)*r);
 float size=(.2+.34*age)*(.8+.5*own.w);
 p+=right*position.x*size+vec3(0.,position.y*size*.8+size*.35,0.);
 vUv=position.xy;vOwn=vec3(own.w*31.,age,own.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,
    fragmentShader: /*glsl*/ `
varying vec2 vUv;varying vec3 vOwn;uniform float time,thick,glow;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
 vec2 p=vUv*1.6+vOwn.x+vec2(0.,-time*.35);
 float n=soft(p*1.3)*.55+soft(p*2.9+4.)*.3+soft(p*6.1)*.15;
 float a=smoothstep(1.,.15,length(vUv))*smoothstep(.34,.72,n);
 a*=thick*.5*smoothstep(0.,.12,vOwn.y)*(1.-smoothstep(.55,1.,vOwn.y));
 if(a<.004)discard;
 vec3 c=mix(vec3(.03,.034,.045),vec3(.1,.13,.21),glow*n*(1.-vOwn.y));
 gl_FragColor=vec4(c,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
  })
  const mesh = new T.Mesh(g, m)
  mesh.name = 'Fum rece'
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  return { mesh, uniforms }
}

/** What the change does to the room around him: bats and mist from the hem and
 * the light that throws his shadow on the wall. Bats and mist follow `turn`,
 * so they go home again when the change is run backwards. */
export function turningEffects(scene: T.Scene, quality: number) {
  const root = new T.Group()
  root.name = 'Prefacerea'
  root.visible = false
  scene.add(root)
  const count = [14, 24, 32][quality] ?? 24
  const bats = flock(count, 1)
  const smoke = mist([8, 16, 22][quality] ?? 16)
  root.add(bats.mesh, smoke.mesh)
  const m = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler(0, 0, 0, 'YXZ'),
    p = new T.Vector3(),
    size = new T.Vector3()
  let frame: TurnFrame = turning(0)
  function leave(man: Voivode, time: number) {
    const { x, y, z } = man.root.position
    // Only to set the wings beating: the flock's own places are written over.
    bats.swarm(time, 0, 0, 0, 0, 1, 0)
    for (let i = 0; i < count; i++) {
      const a0 = share(i, 0.618034),
        b = share(i, 0.7549),
        c = share(i, 0.379)
      // Each is a scrap of cloth when the seam reaches it, and gone by the end.
      const born = 0.43 + 0.33 * b
      const age = clamp((man.turn - born) / (0.17 + 0.05 * c), 0, 1)
      const height = 0.12 + 1.35 * b
      const way = i & 1 ? 1 : -1
      const a = a0 * PI * 2 + way * 2.6 * age * (0.7 + 0.6 * c)
      const r = 0.3 + (1.5 + 1.1 * c) * age * age + 0.35 * age
      p.set(
        x + cos(a) * r,
        y + height + (1.1 + 1.5 * a0) * age ** 1.3 + 0.07 * sin(time * 6 + i * 2) * age,
        z + sin(a) * r
      )
      e.set(0.25 * sin(time * 3 + i), -a - (way > 0 ? PI : 0), 0.45 * way)
      size.setScalar((0.2 + 0.32 * c) * smooth(age, 0, 0.16) * (1 - smooth(age, 0.78, 1)) || 1e-4)
      bats.mesh.setMatrixAt(i, m.compose(p, q.setFromEuler(e), size))
    }
    bats.mesh.instanceMatrix.needsUpdate = true
  }
  return {
    /** Call after `man.animate`, on every frame of the scene. Reads
     * `man.turn` and `man.reduced`. */
    update(man: Voivode, time: number): TurnFrame {
      frame = turning(man.turn, man.reduced)
      root.visible = man.turn > 0 && man.turn < 1 && man.root.visible
      if (!root.visible) return frame
      bats.mesh.visible = frame.bats > 0
      if (bats.mesh.visible) leave(man, time)
      const u = smoke.uniforms
      smoke.mesh.visible = frame.smoke > 0
      u.time.value = time % 1000
      u.turn.value = man.turn
      u.thick.value = frame.smoke
      u.glow.value = smooth(frame.cloth, 0, 0.15) * (1 - smooth(frame.cloth, 0.75, 1))
      u.at.value.copy(man.root.position)
      return frame
    },
    /** Lend it the room's shadow-casting spot (Ilie's torch is off during a
     * scene) after the room has set its lights, and it throws the shadow that
     * changes first. Low and in front of him, a little to his left. */
    lamp(spot: T.SpotLight, man: Voivode) {
      const { turn, root } = man
      const on = min(smooth(turn, 0, 0.07), 1 - smooth(turn, 0.93, 1))
      if (on <= 0) return
      const yaw = root.rotation.y
      const ahead = 3.1,
        aside = lerp(-1.05, -0.7, smooth(turn, 0, 0.35))
      spot.position.set(
        root.position.x - sin(yaw) * ahead + cos(yaw) * aside,
        root.position.y + 0.92,
        root.position.z - cos(yaw) * ahead - sin(yaw) * aside
      )
      spot.target.position.set(root.position.x, root.position.y + 1.24, root.position.z)
      spot.target.updateMatrixWorld()
      // It burns lower with the rest of the candles, but never out.
      spot.intensity = 34 * on * (0.45 + 0.55 * frame.flame)
    },
    hide() {
      root.visible = false
    },
    dispose() {
      root.removeFromParent()
      bats.mesh.dispose()
      smoke.mesh.geometry.dispose()
      smoke.mesh.material.dispose()
    },
  }
}
