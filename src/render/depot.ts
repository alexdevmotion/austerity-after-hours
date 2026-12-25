import * as T from 'three'
import { glow } from '../models/forms.ts'
import { makeCar } from '../models/vehicles.ts'
import { clean } from '../models/vehicles/damage.ts'
import { vehicleLight } from '../models/vehicles/surroundings.ts'
import { vehicles } from '../fleet.ts'
import slab from '../city/textures/cracked_concrete_wall.webp?url'
import corrugated from '../city/textures/rusty_metal_sheet.webp?url'
import concrete from '../materials/concrete_pavement_02_diff.webp?url'
import normal from '../materials/concrete_pavement_02_nor_gl.webp?url'

/** Cars share their weather with the paused game. It neither rains nor snows
 * in here, and the street gets its own back after every picture. */
const street = new T.Vector4()
function indoors(draw: () => void) {
  const { weather, rainfall } = vehicleLight,
    rain = rainfall.value
  street.copy(weather.value)
  weather.value.set(street.x, 0, 0, 0)
  rainfall.value = 0
  draw()
  weather.value.copy(street)
  rainfall.value = rain
}

const scraped = { front: 0.91, right: 0.17, left: 0.76, rear: 0.28 }
function sign(text: string, color: string) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const p = c.getContext('2d')!
  p.fillStyle = color
  p.textBaseline = 'middle'
  p.textAlign = 'center'
  p.font = '900 218px "Barlow Condensed",sans-serif'
  p.fillText(text, c.width * 0.5, c.height * 0.425, c.width - 8)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map, transparent: true, opacity: 0.67, depthWrite: false })
}

function hangar(scene: T.Scene, load: (url: string, u: number, v: number) => T.Texture) {
  const cube = new T.BoxGeometry()
  const basic = (color: number) => new T.MeshBasicMaterial({ color })
  const matte = (color: number, map?: T.Texture) => new T.MeshLambertMaterial({ color, map: map ?? null })
  function box(mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const part = new T.Mesh(cube, mat)
    part.position.set(x, y, z)
    part.scale.set(w, h, d)
    scene.add(part)
    return part
  }
  function lettering(text: string, x: number, y: number, z: number, w: number, h: number, color = '#decaa4') {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), sign(text, color))
    m.position.set(x, y, z)
    m.rotation.y = Math.PI
    scene.add(m)
  }
  const brick = matte(0x6a7472, load(slab, 8, 2))
  const iron = matte(0x262b2c),
    edge = matte(0x593428),
    sill = matte(0x766650)
  const gate = matte(0x4c6168, load(corrugated, 2, 2))
  const ochre = matte(0xda7627)
  const strip = basic(0xffe6c6),
    amber = basic(0xfba458)
  box(brick, 0, 4.35, 7.44, 42, 8.7, 0.45)
  box(brick, 0, 8.34, 0, 42, 0.35, 22)
  box(iron, 0, 0.26, 7.12, 42, 0.52, 0.33)
  box(ochre, 0, 1.29, 7.11, 42, 0.128, 0.26)
  box(ochre, 0, 1.54, 7.11, 42, 0.07, 0.26)
  for (const x of [-10.2, 0, 10.2]) {
    box(iron, x, 2.4, 6.98, 5.75, 4.8, 0.26)
    box(gate, x, 2.36, 6.83, 5.55, 4.72, 0.12)
    for (let i = 0; i < 32; i++) box(iron, x, 0.08 + i * 0.146, 6.758, 5.55, 0.019, 0.024)
    box(sill, x, 4.74, 6.8, 5.76, 0.11, 0.52)
    for (const s of [-1, 1]) {
      const col = x + s * 3.13
      box(iron, col, 3.98, 6.54, 0.33, 8.13, 0.53)
      box(edge, col, 3.98, 6.24, 0.47, 8.13, 0.074)
      box(iron, col, 0.84, 6.16, 0.52, 1.68, 0.17)
      for (let j = 0; j < 5; j++)
        box(ochre, col, 0.22 + 0.304 * j, 6.07, 0.505, 0.128, 0.037).rotation.z = s * 0.32
      box(iron, col, 3.23, 6.06, 0.22, 2.66, 0.15)
      box(x === 0 ? strip : amber, col, 3.23, 5.955, 0.055, 2.48, 0.055)
      glow(scene, x === 0 ? 0xffab77 : 0xf1682b, col, 3.23, 5.88, 1.47, 6.29, 0.34)
      box(iron, x + s * 1.41, 6.47, 6.85, 2.79, 1.65, 0.43)
      for (let j = 0; j < 6; j++) {
        box(basic(j === 2 ? 0x3c4748 : 0x8e9c9b), x + s * (j * 0.46 + 0.245), 6.47, 6.58, 0.428, 1.56, 0.058)
      }
      box(iron, x + s * 1.41, 6.44, 6.52, 2.8, 0.082, 0.058)
    }
  }
  lettering('ATELIER  06', 0, 2.73, 6.707, 3.35, 0.76)
  lettering('ACCES INTERZIS', 0, 2.19, 6.706, 1.82, 0.33, '#f68847')
  for (const x of [-5.1, 5.1]) {
    lettering('0' + (x > 0 ? '5' : '7'), x, 3.23, 6.98, 2.94, 1.88)
    box(iron, x, 4.51, 6.76, 1.81, 0.22, 0.37)
    box(strip, x, 4.42, 6.57, 1.73, 0.062, 0.1)
    glow(scene, 0xffd099, x, 4.39, 6.51, 4.5, 1.1, 0.28)
    const lamp = new T.PointLight(0xffaf69, 5, 4.8)
    lamp.position.set(x, 4.14, 6.04)
    scene.add(lamp)
    for (let i = 0; i < 4; i++) {
      const tx = x + ((i % 2) - 0.5) * 0.8
      const tire = new T.Mesh(new T.TorusGeometry(0.298, 0.107, 9, 38), iron)
      tire.rotation.x = Math.PI / 2
      tire.position.set(tx, 0.125 + Math.floor(i / 2) * 0.215, 5.7)
      scene.add(tire)
    }
    for (let j = 0; j < 3; j++) {
      box(iron, x, 1.2 + j * 0.45, 6.4, 2.94, 0.04, 0.64)
      for (let k = 0; k < 8; k++) {
        box(
          (j + k) % 3 === 1 ? edge : sill,
          x - 1.08 + k * 0.3,
          1.41 + j * 0.45,
          6.41,
          0.148,
          0.225 + (k % 4) * 0.03,
          0.22
        )
      }
    }
  }
  for (const z of [-3, 1.24, 5.5]) {
    box(iron, 0, 6.3, z, 28, 0.32, 0.16)
    box(edge, 0, 6.14, z, 28, 0.062, 0.32)
    for (const x of [-6.83, 0, 6.83]) {
      box(iron, x, 5.82, z, 3.44, 0.14, 0.64)
      for (const s of [-1, 1]) {
        box(iron, x + s * 1.13, 6.16, z, 0.04, 0.56, 0.05)
        box(strip, x, 5.73, z + s * 0.147, 3.29, 0.076, 0.08)
      }
      glow(scene, 0xffddaa, x, 5.68, z, 7, 1.44, 0.21)
    }
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const curve = new T.CatmullRomCurve3([
        new T.Vector3(s * 7, 6.04, 4),
        new T.Vector3(s * (5.2 + k * 0.24), 3.7 + k * 0.27, 4.84),
        new T.Vector3(s * 2.39, 5.91, 5.47),
      ])
      scene.add(new T.Mesh(new T.TubeGeometry(curve, 19, 0.017, 6, false), iron))
    }
    const source = new T.PointLight(s < 0 ? 0x90dfff : 0xff8549, 17, 7.2)
    source.position.set(s * 3.81, 2.26, 4.86)
    scene.add(source)
  }
}

const polish = /*glsl*/ `
  vec2 p=tileXZ;
  vec2 delta=texture2D(grain,p/6.).rg-.5;
  float tar=texture2D(grain,p/12.).g;
  vec2 uv=gl_FragCoord.xy/screen;
  float gloss=smoothstep(.22,.91,tar);
  uv.y=1.-uv.y;
  uv+=delta*vec2(.025,.081)*(1.-.5*gloss);
  vec3 reflected=.4*texture2D(pool,uv).rgb;
  for(int j=1;j<=3;j++){
    vec2 shift=vec2(0.,float(j)*.005);
    reflected+=.1*(texture2D(pool,uv+shift).rgb+texture2D(pool,uv-shift).rgb);
  }
  float incidence=1.-clamp(normalize(cameraPosition-vec3(p.x,0.,p.y)).y,.0,1.);
  float lines=1.-smoothstep(.059,.066,abs(abs(p.x)-4.21));
  lines=max(lines,1.-smoothstep(.055,.067,abs(p.y-4.23)));
  outgoingLight=mix(outgoingLight,vec3(.39,.212,.049)*(.18+tar),lines*smoothstep(.41,.6,tar));
  outgoingLight=mix(outgoingLight,reflected,(.25+.46*gloss)*pow(incidence,1.51));
`

/** The depot reuses the actual driveable model and damage rig. It renders on
 * demand so a paused campaign and a parked car do not compete for GPU time. */
export class Depot {
  private scene = new T.Scene()
  private eye = new T.PerspectiveCamera(29, 1, 0.05, 60)
  private inverse = this.eye.clone()
  private models = new Map<number, ReturnType<typeof makeCar>>()
  private renderer: T.WebGLRenderer
  private mirror: T.WebGLRenderTarget
  private sun = new T.DirectionalLight(0xffdfb8, 3.7)
  private textures = new Set<T.Texture>()
  private transfers = new WeakMap<T.Material, T.Material>()
  private dimensions = new T.Vector2()
  private floor: T.Mesh
  private pending = 0
  private last = 0
  private now = 0
  private open = 0
  private offset = 0
  angle = -0.863
  elevation = 0.156
  zoom = 1
  model = 0
  door = false
  dent = false
  active = false
  constructor(readonly canvas: HTMLCanvasElement) {
    const renderer = (this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    }))
    const half =
      renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')
    this.mirror = new T.WebGLRenderTarget(1, 1, { type: half ? T.HalfFloatType : T.UnsignedByteType })
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.19
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    const scene = this.scene
    scene.background = new T.Color(0x131b1c)
    scene.fog = new T.FogExp2(0x112023, 0.043)
    const loader = new T.TextureLoader()
    const texture = (path: string, x: number, y: number, data = false) => {
      const map = loader.load(path, this.request)
      map.wrapS = map.wrapT = T.RepeatWrapping
      if (!data) map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      map.repeat.set(x, y)
      return map
    }
    const grit = texture(normal, 1, 1, true)
    const paint = new T.MeshStandardMaterial({
      color: 0x4f5354,
      map: texture(concrete, 7, 7),
      normalMap: grit,
      roughness: 0.57,
      metalness: 0.21,
    })
    paint.normalScale.set(0.66, 0.66)
    paint.onBeforeCompile = (shader) => {
      shader.uniforms.pool = { value: this.mirror.texture }
      shader.uniforms.screen = { value: this.dimensions }
      shader.uniforms.grain = { value: grit }
      shader.vertexShader =
        'varying vec2 tileXZ;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n tileXZ=position.xz;')
      shader.fragmentShader =
        'varying vec2 tileXZ;uniform sampler2D pool,grain;uniform vec2 screen;\n' +
        shader.fragmentShader.replace('#include <opaque_fragment>', polish + '\n#include <opaque_fragment>')
    }
    this.floor = new T.Mesh(new T.PlaneGeometry(38, 38).rotateX(-Math.PI / 2), paint)
    this.floor.receiveShadow = true
    this.floor.position.y = -0.004
    const sun = this.sun
    sun.position.set(3.9, 6.7, -3.3)
    sun.castShadow = true
    Object.assign(sun.shadow.camera, { top: 5.7, bottom: -5.7, left: -5.7, right: 5.7, near: 0.6, far: 19 })
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.normalBias = 0.018
    sun.shadow.bias = -0.0002
    sun.shadow.radius = 3.1
    const back = new T.DirectionalLight(0xc0eaff, 2.8)
    back.position.set(-2.4, 3.8, 4.1)
    const fill = new T.DirectionalLight(0xbde2fa, 1.14)
    fill.position.set(-4, 1, -6)
    scene.add(this.floor, new T.HemisphereLight(0xcbdfe4, 0xa5825f, 1.37), sun, back, fill)
    hangar(scene, texture)
    // Collect only the depot's own surfaces before adding any shared car meshes or their decals.
    for (const mesh of scene.children) {
      if (!(mesh instanceof T.Mesh)) continue
      if (mesh.material.map) this.textures.add(mesh.material.map)
      if (mesh.material.normalMap) this.textures.add(mesh.material.normalMap)
    }
    window.addEventListener('resize', () => {
      if (this.active) this.resize()
    })
  }
  suspend() {
    this.active = false
    cancelAnimationFrame(this.pending)
    this.pending = 0
    this.renderer.setSize(1, 1, false)
    this.mirror.setSize(1, 1)
    this.sun.shadow.map?.dispose()
    this.sun.shadow.map = null
    for (const texture of this.textures) texture.dispose()
    this.renderer.renderLists.dispose()
  }
  // Both renderers use the same painted canvases. Keep the depot's GPU handles
  // separate so suspending it cannot invalidate a paused campaign's decals.
  private prepareTransfers(root: T.Group) {
    root.traverse((part) => {
      if (!(part instanceof T.Mesh)) return
      const source = part.material
      if (!(source instanceof T.MeshLambertMaterial || source instanceof T.MeshBasicMaterial)) return
      if (!(source.map instanceof T.CanvasTexture)) return
      let transfer = this.transfers.get(source)
      if (!transfer) {
        const paint = source.clone()
        paint.map = source.map.clone()
        this.textures.add(paint.map)
        this.transfers.set(source, paint).set(paint, paint)
        transfer = paint
      }
      part.material = transfer
    })
  }
  select(style: number) {
    const prev = this.models.get(this.model)
    if (prev) this.scene.remove(prev.root)
    let selected = this.models.get(style)
    if (!selected) {
      selected = makeCar('dacia', style)
      this.prepareTransfers(selected.root)
      this.models.set(style, selected)
    }
    this.scene.add(selected.root)
    this.model = style
    this.zoom = 1
    this.door = false
    this.dent = false
    this.open = 0
    this.offset = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.19
    this.request()
  }
  resize() {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight
    const ratio = Math.min(devicePixelRatio, Math.sqrt(2950000 / (w * h)))
    this.renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false)
    this.renderer.getDrawingBufferSize(this.dimensions)
    this.mirror.setSize(Math.round(this.dimensions.x * 0.6), Math.round(this.dimensions.y * 0.6))
    this.eye.aspect = w / h
    this.eye.updateProjectionMatrix()
    this.request()
  }
  request = () => {
    if (this.active && !this.pending) this.pending = requestAnimationFrame(this.draw)
  }
  private draw = (time: number) => {
    this.pending = 0
    if (!this.active) return
    this.now = time
    indoors(this.picture)
  }
  private picture = () => {
    const time = this.now
    const dt = Math.min(0.09, (time - this.last) / 1000)
    this.last = time
    this.open += ((this.door ? -1 : 0) - this.open) * Math.min(0.92, 1 - Math.exp(-dt * 9.5))
    this.offset *= Math.exp(-dt * 7)
    const v = vehicles[this.model],
      car = this.models.get(this.model)!
    car.root.rotation.y = this.angle + this.offset
    const waiting = car.dressing()
    car.animate(time * 0.001, 0, -0.076, false, this.dent ? scraped : clean, false, this.open)
    if (waiting && !car.dressing()) this.prepareTransfers(car.root)
    const eye = this.eye,
      mirror = this.inverse
    const depth = Math.max((v.d * 0.97) / eye.aspect / 0.371, v.d * (v.heavy ? 1.765 : 1.6)) * this.zoom
    const center = v.height * 0.362
    eye.position.set(0, center + depth * Math.sin(this.elevation), -depth * Math.cos(this.elevation))
    eye.lookAt(0, center, 0)
    mirror.copy(eye)
    mirror.position.y = -eye.position.y
    mirror.lookAt(0, -center, 0)
    this.floor.visible = false
    const renderer = this.renderer
    renderer.setRenderTarget(this.mirror)
    renderer.render(this.scene, mirror)
    renderer.setRenderTarget(null)
    this.floor.visible = true
    renderer.render(this.scene, eye)
    if (car.dressing() || Math.abs(this.offset) > 0.001 || Math.abs(this.open + (this.door ? 1 : 0)) > 0.001)
      this.request()
  }
}
