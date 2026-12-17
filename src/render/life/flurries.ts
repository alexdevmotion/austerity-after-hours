import * as T from 'three'
import { random } from '../../city/atlas.ts'
import type { Simulation } from '../../simulation.ts'

export function flurries(scene: T.Scene) {
  const values: number[] = []
  const rng = random(2612)
  for (let i = 0; i < 5900; i++) values.push(rng(), rng(), rng())
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(values, 3))
  const uniforms = { time: { value: 0 }, strength: { value: 1 } }
  const shader = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `
    uniform float time;
    varying float alpha;
    void main() {
      float id=float(gl_VertexID);
      float t=time*(.67+.61*position.z);
      vec3 p=position*vec3(40.,22.,40.);
      p.y=mod(p.y-t*1.73,22.)+max(0.,cameraPosition.y-6.);
      p.x+=.45*time+.3*sin(t*.73+id)+.11*sin(t*4.12+id*.41);
      p.z+=.2*time+.46*cos(t*1.19+id*.1);
      p.xz=mod(p.xz-cameraPosition.xz+20.,40.)-20.+cameraPosition.xz;
      vec4 v=viewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*v;
      float z=max(.53,-v.z);
      gl_PointSize=clamp((11.+14.*position.y)/z,1.35,9.);
      alpha=(.51+.39*position.x)*smoothstep(.61,2.4,z)*(1.-smoothstep(8.,20.,z));
    }`,
    fragmentShader: `
    varying float alpha;
    uniform float strength;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      gl_FragColor=vec4(1.,.959,.924,strength*alpha*(1.-smoothstep(.06,1.,dot(p,p))));
    }`,
  })
  const points = new T.Points(geo, shader)
  points.frustumCulled = false
  points.renderOrder = 15
  points.name = 'Fulgi de zăpadă'
  scene.add(points)
  return (g: Simulation, winter: number) => {
    points.visible = winter > 0.01
    uniforms.time.value = g.time + g.life.panelTime + g.life.family.time + (g.life.moving?.at ?? 0)
    uniforms.strength.value = winter
  }
}
