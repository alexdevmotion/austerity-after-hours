import * as T from 'three'
import { makeCar } from '../models.ts'
import { roadSlot, vanStyle } from '../fleet.ts'
import type { Simulation } from '../simulation.ts'
import { distance } from '../world.ts'
import { rallySplits } from '../plan/pace.ts'

// Render the exact vehicle in the recording. The traffic shell shares the
// street car's vertex buffers. Only the local mesh instances get the TV shader.
export function paceCar(scene: T.Scene) {
  const film = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, fade: { value: 1 } },
    transparent: true,
    vertexShader: `
      varying vec3 eye, norm;
      varying float h;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        eye=-mv.xyz;
        norm=normalMatrix*normal;
        h=(modelMatrix*vec4(position,1.)).y;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform float time,fade;
      varying vec3 eye,norm;
      varying float h;
      void main(){
        vec3 n=normalize(norm);
        float edge=pow(1.-clamp(dot(n,normalize(eye)),0.,1.),2.);
        float sweep=pow(max(0.,cos(h*4.-time*4.)),14.);
        float line=.5+.5*sin(gl_FragCoord.y*2.15-time*6.);
        float bright=clamp(.19+.25*n.y+edge*.81+line*.27+sweep*.14,.12,1.);
        vec3 c=mix(vec3(.002,.12,.19),vec3(.29,1.58,1.68),bright);
        gl_FragColor=vec4(c,fade*(.23+bright*.59));
      }`,
  })
  let style = -1,
    root: T.Group | undefined,
    model: ReturnType<typeof makeCar> | undefined
  function haunt(root: T.Group) {
    root.traverse((obj) => {
      if (obj instanceof T.Sprite) obj.visible = false
      if (obj instanceof T.Mesh) {
        if (
          obj.geometry instanceof T.PlaneGeometry ||
          !obj.geometry.hasAttribute('normal') ||
          /lettering|transfers/.test(obj.name)
        ) {
          obj.visible = false
          return
        }
        obj.material = film
        obj.castShadow = obj.receiveShadow = false
      }
    })
  }
  return (g: Simulation) => {
    if (root) root.visible = false
    const a = g.plan.pace
    if (!a) return
    const d = distance(g.player, a)
    if (d < 2.5 || d > 151) return
    const run = g.plan.archive.ghost,
      car = run?.style ?? 16
    if (!root || car !== style) {
      if (root) scene.remove(root)
      model = car === vanStyle ? makeCar('van') : car ? makeCar('traffic', roadSlot(car)) : makeCar('dacia')
      root = model.root
      haunt(root)
      style = car
      scene.add(root)
    }
    if (model?.dressing()) {
      model.animate(g.time, 0, 0, false)
      if (!model.dressing()) haunt(root)
    }
    const t = g.plan.ride!.time,
      best = g.plan.archive.best.rally ?? rallySplits[4]
    const smooth = T.MathUtils.smoothstep
    film.uniforms.time.value = t
    film.uniforms.fade.value = smooth(d, 2.5, 6.6) * (1 - smooth(d, 115, 151)) * (1 - smooth(t, best, best + 1.35))
    root.position.set(a.x, 0.012, a.z)
    root.rotation.y = a.yaw
    root.visible = true
  }
}
