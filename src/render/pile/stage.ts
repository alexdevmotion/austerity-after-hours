import * as T from 'three'
import { mount } from '../life/craft.ts'
import { apartment, type Levels } from './apartment.ts'
import { dishes } from './dishes.ts'
import { bulbAt, candlesAt, tv } from './plan.ts'
import { cast } from './surfaces.ts'

/** Candelas for a full measure of each source, matched to the baked rooms so
 * that a face and the wallpaper behind it agree. */
const power = { bec: 5.4, window: 26, candle: 1.8, tv: 0.5 }
const warm = new T.Color(0xffc68a),
  flame = new T.Color(0xff9a45),
  snow = new T.Color(0xc4d6ec),
  tube = new T.Color(0x86b4ff)

/** No. 16 on a stage of its own. The rooms are the ones Ilie walks through:
 * they are carried here for a scene and carried back afterwards. */
export class Stage {
  readonly scene = new T.Scene()
  readonly plot = mount(this.scene, 'alimentara')
  private readonly key = new T.PointLight(0xffffff, 0, 9, 2)
  private readonly second = new T.PointLight(0xffffff, 0, 7, 2)
  private readonly third = new T.PointLight(0xffffff, 0, 8, 2)
  private readonly homes = new Map<T.Object3D, T.Object3D | null>()
  private env?: T.Texture
  private beat = 0
  private readonly drawn = new T.Vector3()
  constructor(
    private readonly renderer: T.WebGLRenderer,
    quality: number
  ) {
    this.scene.name = 'Masa de Revelion'
    this.scene.background = new T.Color(0x010203)
    const { key } = this
    key.castShadow = quality > 0
    key.shadow.mapSize.setScalar(quality > 1 ? 1024 : 512)
    key.shadow.camera.near = 0.07
    key.shadow.camera.far = 8
    key.shadow.bias = -0.004
    key.shadow.normalBias = 0.012
    key.shadow.radius = 3
    this.plot.add(key, this.second, this.third)
  }
  /** Ten bodies on six faces of a cube is the dearest thing here, and nobody
   * at a table moves fast: every other frame is enough, unless the lamp moved. */
  private shade() {
    const { key, drawn, renderer } = this
    const moved = drawn.distanceToSquared(key.position) > 0.01
    if (moved) drawn.copy(key.position)
    renderer.shadowMap.needsUpdate = key.castShadow && (moved || ++this.beat % 2 === 0)
  }
  get dressed() {
    return this.homes.size > 0
  }
  borrow(o: T.Object3D) {
    if (o.parent === this.plot) return
    if (!this.homes.has(o)) this.homes.set(o, o.parent)
    this.plot.add(o)
  }
  /** Carry everything back to where it came from. */
  strike() {
    for (const [o, home] of this.homes) {
      if (home) home.add(o)
      else o.removeFromParent()
    }
    this.homes.clear()
    cast.value = 0
  }
  /** What the room looks like from the middle of the table: the bounce on
   * faces, and what glass and polish reflect. */
  mirror() {
    if (this.env) return
    const flat = apartment()
    const levels: Levels = { ...flat.levels }
    Object.assign(flat.levels, { bec: 1, geam: 0.1, tv: 0.6, lumanari: 0.25, gaz: 1, brad: 0 } satisfies Levels)
    flat.update(0)
    flat.lamps(false)
    const maker = new T.PMREMGenerator(this.renderer)
    // A lamp that has never drawn its shadow leaves the sampler without a depth
    // texture, and WebGL then drops every surface that could receive one.
    this.renderer.shadowMap.needsUpdate = true
    const position = this.plot.localToWorld(new T.Vector3(4.95, 1.32, -17.35))
    this.env = maker.fromScene(this.scene, 0, 0.1, 30, { size: 128, position }).texture
    maker.dispose()
    flat.lamps(true)
    Object.assign(flat.levels, levels)
    flat.mirror(this.env)
    this.scene.environment = this.env
  }
  /** Build the shaders of whatever is on the stage. They differ between the
   * canvas and a picture that still has to be developed: this is the second. */
  warm(camera: T.Camera) {
    const before = this.renderer.getRenderTarget()
    const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType })
    this.renderer.setRenderTarget(target)
    this.renderer.compile(this.scene, camera)
    this.renderer.setRenderTarget(before)
    target.dispose()
  }
  /** The bulb of the family camera, for one frame. */
  flash(camera: T.PerspectiveCamera) {
    this.key.position.copy(this.plot.worldToLocal(camera.position.clone())).add(new T.Vector3(0, 0.12, 0.1))
    this.key.color.setRGB(0.92, 0.96, 1.08)
    this.key.intensity = 34
    this.scene.environmentIntensity = 0.5
    cast.value = 0.4
    this.shade()
  }
  /** On the balcony: a warm door behind everyone and the sky in front. */
  open(t: number, colour: T.Color, from: T.Vector3) {
    const { key, second, third } = this
    key.position.set(0.25, 1.75, 2.1)
    key.color.copy(flame)
    key.intensity = 2.6 * (0.94 + 0.06 * Math.sin(t * 9.7))
    // The burning star, brought close enough for its light to matter.
    second.position
      .copy(from)
      .setZ(from.z || -70)
      .normalize()
      .multiplyScalar(5)
      .add(new T.Vector3(0, 1.2, 0))
    second.color.copy(colour)
    second.intensity = 46
    // Snow light and the candles down in the street.
    third.position.set(-0.4, 0.7, -3.4)
    third.color.setRGB(0.34 + 0.3 * colour.r, 0.3 + 0.3 * colour.g, 0.34 + 0.3 * colour.b)
    third.intensity = 7
    cast.value = 0
    this.scene.environmentIntensity = 0.02
    this.shade()
  }
  /** Follow the levels of the rooms with the lamps that light the people. */
  light(time: number, levels: Levels, flare: T.Color) {
    const { key, second, third } = this
    const { bec, geam, lumanari } = levels
    const flicker = 0.9 + 0.06 * Math.sin(time * 9.7) + 0.04 * Math.sin(time * 23.1 + 1)
    const day = geam > 0.3 && geam > bec
    if (lumanari > bec && lumanari > geam) {
      const [a, b] = candlesAt
      key.position.set(a[0] + 0.004 * Math.sin(time * 7), a[1] + 0.02, a[2])
      second.position.set(b[0], b[1] + 0.02, b[2])
      key.color.copy(flame)
      second.color.copy(flame)
      key.intensity = second.intensity = power.candle * lumanari * flicker
      cast.value = 0.5
    } else if (day) {
      key.position.set(1.2, 1.75, -17.1)
      key.color.copy(snow)
      key.intensity = power.window * geam
      second.position.set(bulbAt[0], bulbAt[1] - 0.05, bulbAt[2])
      second.color.copy(warm)
      second.intensity = power.bec * bec
      cast.value = 0.6
    } else {
      key.position.set(bulbAt[0], bulbAt[1] - 0.05, bulbAt[2])
      key.color.copy(warm)
      key.intensity = power.bec * bec
      second.intensity = 0
      cast.value = 0.85
    }
    if (levels.tv > 0.1) {
      third.position.set(tv.x - 0.35, tv.y + 0.3, tv.z - 0.3)
      third.color.copy(tube)
      third.intensity = power.tv * levels.tv * (0.85 + 0.15 * Math.sin(time * 6.1) * Math.sin(time * 2.3))
    } else {
      // The night comes in by the window, and so do the rockets.
      third.position.set(1.5, 1.9, -17.2)
      third.color.setRGB(0.1 + flare.r, 0.16 + flare.g, 0.3 + flare.b)
      third.intensity = 2.4
    }
    this.scene.environmentIntensity = Math.min(
      1,
      0.012 + 0.92 * bec + 0.8 * geam + 0.42 * lumanari + 0.1 * levels.tv
    )
    this.shade()
  }
}
export const props = () => [apartment().root, dishes().root]
