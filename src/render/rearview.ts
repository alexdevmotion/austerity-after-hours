import { groundY } from './carpati/grade.ts'
import * as T from 'three'
import { local } from '../world.ts'
import type { Simulation } from '../simulation.ts'
import { rearGlass } from '../models/vehicles/cockpit.ts'
import { truckMirror } from '../models/vehicles/truck-cockpit.ts'
import type { makeCar } from '../models/vehicles.ts'

/** One small rear camera follows the active driver's mirror. Only the player's
 * chassis is left out of the pass, so a van following a turn stays in the glass. */
export class Rearview {
  private view = new T.PerspectiveCamera(18, 3.54, 0.21, 550)
  private target = new T.WebGLRenderTarget(384, 112)
  private next = 0
  private model?: ReturnType<typeof makeCar>
  private glass = new T.Mesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      uniforms: { image: { value: this.target.texture } },
      vertexShader: `varying vec2 tile;void main(){
      tile=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `varying vec2 tile;uniform sampler2D image;void main(){
      vec2 p=tile*2.-1.;
      vec2 uv=vec2(1.-tile.x,tile.y);
      uv=(uv-.5)*(.96+.024*dot(p,p))+.5;
      vec3 color=texture2D(image,uv).rgb;
      float dust=fract(sin(dot(floor(tile*389.),vec2(2.07,29.3)))*5839.98);
      color*=vec3(.69,.78,.85)*(.91+.14*dust);
      color+=vec3(.018,.021,.024)*(.44+.78*dust+1.-tile.y);
      color*=1.-.52*smoothstep(.88,1.,max(abs(p.x),abs(p.y)));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`,
    })
  )
  constructor() {
    this.glass.name = 'Cabin / rear traffic'
  }
  /** `style` built the cab, `seat` is the car whose place the driver has. */
  attach(model: ReturnType<typeof makeCar>, style: number, seat = style) {
    if (model === this.model && this.glass.visible) return
    const truck = style === 9 || style === 10
    const mirror = truck ? truckMirror(style, seat) : rearGlass(seat)
    if (!mirror) return
    this.model = model
    model.body.userData.rearTexture = this.target.texture
    const m = this.glass
    this.next = 0
    m.visible = true
    m.position.set(mirror.x, mirror.y, mirror.z)
    m.rotation.y = 'yaw' in mirror ? Number(mirror.yaw) : 0
    m.scale.set(mirror.w, mirror.h, 1)
    model.body.add(m)
    const w = truck ? 168 : 384
    this.target.setSize(w, Math.round((w * mirror.h) / mirror.w))
    const cam = this.view
    cam.aspect = mirror.w / mirror.h
    cam.fov = truck ? 52 : 18
    cam.zoom = 1
    cam.updateProjectionMatrix()
    cam.zoom = 0.3
  }
  hide() {
    this.glass.visible = false
  }
  render(g: Simulation, renderer: T.WebGLRenderer, scene: T.Scene, mode: number) {
    if (!this.model || !this.glass.visible) return
    const t = g.time
    if (t < this.next && this.next - t < 0.25) return
    this.next = t + [0.15, 0.087, 0.055][mode]
    const car = g.car,
      cam = this.view
    const truck = car.height > 2.65
    const position = local(car, truck ? -car.w * 0.5 - 0.16 : 0, truck ? -car.d * 0.26 : car.d * 0.342)
    cam.position.set(position.x, groundY(position) + (truck ? 2.45 : 1.174), position.z)
    cam.rotation.set(
      (truck ? -0.19 : -0.055) - this.model.root.rotation.x,
      car.yaw + Math.PI + (truck ? -0.124 : 0),
      0,
      'YXZ'
    )
    cam.updateMatrixWorld()
    const pending = renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate = false
    this.model.root.visible = false
    renderer.setRenderTarget(this.target)
    renderer.render(scene, cam)
    this.model.root.visible = true
    renderer.shadowMap.needsUpdate = pending
  }
}
