import * as T from 'three'
import { clamp, mix, smooth, tau } from './fabrication.ts'

/** One shared tile. Red is oxidation, green is grime and rain streaks, blue is
 * chipped paint, alpha is a branching star fracture for window panes. */
function patina() {
  let seed = 197312
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const size = 512,
    pixels = new Uint8Array(size * size * 4)
  const field = new Float32Array(size * size)
  for (const period of [128, 64, 32, 16, 8, 4, 2, 1]) {
    const count = size / period
    const noise = Float32Array.from({ length: count * count }, () => rand() - 0.5)
    const power = 0.235 * (period / 32) ** 0.15
    for (let y = 0; y < size; y++) {
      const row = Math.floor(y / period),
        next = (row + 1) % count,
        v = smooth((y % period) / period)
      for (let x = 0; x < size; x++) {
        const a = Math.floor(x / period),
          b = (a + 1) % count,
          u = smooth((x % period) / period)
        field[y * size + x] +=
          power *
          mix(
            mix(noise[row * count + a], noise[row * count + b], u),
            mix(noise[next * count + a], noise[next * count + b], u),
            v
          )
      }
    }
  }
  for (let i = 0; i < field.length; i++) {
    pixels[i * 4] = Math.floor(255 * clamp(0.5 + field[i] + (rand() - 0.5) * 0.24))
    pixels[i * 4 + 1] = Math.floor(255 * clamp(0.46 - field[i] + (rand() - 0.5) * 0.72))
  }
  const dot = (x: number, y: number, r: number, ch: number, value: number) => {
    for (let j = Math.floor(y - r); j <= y + r + 1; j++)
      for (let i = Math.floor(x - r); i <= x + r + 1; i++) {
        const d = (i - x) ** 2 + (j - y) ** 2
        if (d > r * r + 1) continue
        const k = 4 * ((i & 511) + (j & 511) * size) + ch
        pixels[k] = Math.max(pixels[k], value * clamp(r * r + 1 - d))
      }
  }
  const stroke = (x: number, y: number, x2: number, y2: number, r: number, ch: number, value: number) => {
    const steps = Math.ceil(Math.hypot(x2 - x, y2 - y) * 1.5)
    for (let i = 0; i <= steps; i++) dot(mix(x, x2, i / steps), mix(y, y2, i / steps), r, ch, value)
  }
  for (let i = 0; i < 3300; i++) {
    const x = rand() * size,
      y = rand() * size,
      r = 0.35 + rand() ** 5 * 3.1
    dot(x, y, r, 2, 130 + rand() * 125)
    if (i % 5 === 0) stroke(x, y, x + rand() * 1.7, y - rand() ** 2 * 56, 0.4, 1, 206)
    if (i % 11 === 0) stroke(x, y, x + rand() ** 3 * 37, y + rand() * 3, 0.45, 2, 180)
  }
  const x = 316,
    y = 241
  const arms = 19,
    reach: number[][] = []
  for (let i = 0; i < arms; i++) {
    let a = (tau * (i + rand() * 0.63)) / arms,
      px = x,
      py = y
    const span = 90 + 240 * rand()
    for (let j = 0; j < 13; j++) {
      const r = (span * (j + 1)) / 13
      a += (rand() - 0.5) * 0.16
      const nx = x + Math.sin(a) * r,
        ny = y + Math.cos(a) * r
      if (Math.min(nx, ny) < 2 || Math.max(nx, ny) > size - 2) break
      stroke(px, py, nx, ny, j < 3 ? 1.12 : 0.64, 3, 200 + 55 * rand())
      if (j > 2 && rand() > 0.62)
        stroke(nx, ny, nx + 27 * Math.sin(a + 0.57), ny + 27 * Math.cos(a + 0.57), 0.48, 3, 146)
      if (j === 1 && i !== 0) stroke(nx, ny, reach[i - 1][0], reach[i - 1][1], 0.68, 3, 214)
      if (j === 1) reach.push([nx, ny])
      px = nx
      py = ny
    }
  }
  for (let i = 0; i < 140; i++) dot(x + (rand() - 0.5) * 47, y + (rand() - 0.5) * 47, rand() * 3, 3, 238)
  const texture = new T.DataTexture(pixels, size, size)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

const varyings = /* glsl */ `
varying vec3 panel;
varying vec2 surface;
varying vec3 paneNormal;
`
const treatment = /* glsl */ `
float coat = surface.x;
float dent = surface.y;
vec3 local = panel;
vec2 coord = vec2(local.x+.79*local.z,local.y+.22*local.x);
float lid = smoothstep(.44,.8,abs(paneNormal.y));
vec3 wear = mix(texture2D(oxide,coord*.64).rgb,texture2D(oxide,local.xz*.78).rgb,lid);
vec3 fine = mix(texture2D(oxide, coord*vec2(2.7,2.4)).rgb,texture2D(oxide,local.xz*2.14).rgb,lid);
vec3 dirt = texture2D(oxide, vec2(coord.x*1.35,local.y*.29+local.z*.042)).rgb;
float chalk = max(wear.b,fine.b*.58);
float dust = wear.g*.34+fine.g*.29+dirt.g*.37;
float road = 1.-smoothstep(.20,.94,local.y);
float mud = clamp(.72*road+dust*.53+.33*wear.r-.47,0.,.95);
vec3 eye = normalize(vViewPosition);
bool glazed = coat>.69 && coat<.93;
vec3 n = normalize(normal + vec3(fine.r-.5, fine.g-.5, wear.g-.5)*((glazed?.0026:.014)+dent*.27));
vec3 ray = inverseTransformDirection(reflect(-eye,n),viewMatrix);
float grazing = pow(1.-clamp(dot(n,eye),0.,1.),4.);
float horizon = 1.-smoothstep(.01,.27,abs(ray.y-.07));
float az = atan(ray.x,ray.z)*6.3662;
float tower = fract(sin(floor(az)*31.64+2.7)*4357.26);
float sky = smoothstep(.01,.05,ray.y-tower*.48);
vec2 unit = floor(vec2(az*9.,ray.y*41.));
float office = fract(sin(dot(unit,vec2(7.5,22.17)))*412.375);
float lit = step(.44,fract(az*9.))*step(.57,fract(ray.y*41.))*step(.75,office);
vec3 reflected = mix(vec3(.016,.022,.026),vec3(.118,.135,.145),tower)+vec3(.185,.103,.057)*lit;
vec3 haze = mix(vec3(.74,.37,.185),vec3(.166,.241,.287),smoothstep(.02,.4,ray.y));
reflected = mix(reflected,haze,sky)*smoothstep(-.4,.02,ray.y);
reflected += vec3(.38,.178,.055)*horizon*.33;
reflected += vec3(1.,.51,.19)*pow(max(dot(ray,normalize(vec3(-.5,.6,-1.))),0.),110.)*2.;
if(glazed) {
  vec2 pane = vec2(abs(paneNormal.x)>.7 ? local.z+.91 : local.x*.68+.51,(local.y-.84)*1.91);
  if(density<.01||axle.z>.5)pane=vec2(abs(paneNormal.x)>.7 ? local.z*.54+.309 : local.x*.54+.46, (local.y-1.22)*.86);
  if(abs(paneNormal.x)>.7 && local.z>0.)pane=vec2(1.-pane.y,pane.x);
  float fracture = texture2D(oxide,pane).a;
  float cracked = smoothstep(.185,.67,dent)*min(.83,fracture*1.82);
  vec2 hit = fract(pane)-vec2(.617,.471);
  float bearing=atan(hit.y,hit.x);
  float chip = length(hit)+.044*(fine.r-.5)+.033*(wear.g-.5);
  float missing = (.117+.028*sin(7.*bearing)+.024*cos(11.*bearing))*smoothstep(.72,.975,dent);
  if(density>0. && missing>0. && chip<missing)discard;
  cracked = max(cracked,(1.-smoothstep(missing,missing+.013,chip))*step(.02,missing));
  float rain = smoothstep(.68,.9,dirt.g)*.42+smoothstep(.84,1.,fine.g)*.16;
  float edge = 1.-smoothstep(.86,1.04,local.y);
  float reflectance = .31+grazing*.49+rain*.24;
  float sheen = smoothstep(.1,.79,ray.y)*.45;
  reflected = mix(reflected,vec3(.067,.097,.113),sheen);
  outgoingLight = mix(vec3(.008,.025,.031),reflected,reflectance);
  outgoingLight += vec3(.087,.084,.076)*(rain+edge*.28);
  outgoingLight = mix(outgoingLight,vec3(.55,.651,.663),cracked);
  diffuseColor.a = clamp(density+grazing*.67+edge*.28+rain*.39+cracked*.91+dent*.12,.2,1.);
  if(cabin>.5){
    // Through the windscreen, retain the fractures and a hint of rain.
    // The skyline reflection belongs only on the outside of the car.
    outgoingLight=mix(vec3(.069,.103,.119),vec3(.39,.49,.5),cracked);
    diffuseColor.a=min(.91,density+rain*.17+cracked*.76+dent*.027);
  }
} else {
  float enamel = step(.13,coat)*(1.-step(.46,coat));
  float metal = step(.46,coat)*(1.-step(.69,coat));
  float oxidation = smoothstep(.65,.79,wear.r*.65+fine.r*.35+road*.16+chalk*.24);
  float worn = clamp(oxidation*.77+chalk*.57,0.,1.)*(enamel+metal*.38);
  worn *= age;
  float scars = smoothstep(.308,.706,wear.r*.53+fine.r*.36+chalk*.27)*smoothstep(.05,.889,dent)*.84;
  float grime = clamp(mud*(.49+.35*age)+dent*.1,0.,.8)*(.44+.56*step(.12,coat));
  vec3 reflectedPaint = reflected*(enamel*(.084+(1.-age)*.064+.44*grazing)+metal*(.72+.45*grazing));
  outgoingLight = outgoingLight*(.68+dust*.47+wear.r*.12)+reflectedPaint*(1.-grime);
  outgoingLight = mix(outgoingLight,vec3(.055,.042,.026)+dust*.048,grime*.72);
  outgoingLight = mix(outgoingLight,mix(vec3(.043,.023,.013),vec3(.26,.083,.024),fine.r),worn);
  outgoingLight = mix(outgoingLight,vec3(.012,.009,.009)+fine.g*.025,scars);
  if(coat>1.3) {
    float blackout = smoothstep(.32,.54,dent+sign(local.x)*.105+wear.r*.08);
    float ribs = .68+.32*smoothstep(-.55,.47,sin(local.x*354.)*sin(local.y*330.));
    float glow = coat>2.7?1.55*ignition:coat>2.15?.27*ignition:.41*ignition+stopLight*3.;
    outgoingLight = mix(outgoingLight*.37 + diffuseColor.rgb*glow*ribs, vec3(.021,.016,.014)+chalk*.079, blackout);
  }
}
`

// Traffic steering and spin happen in the vertex stage to keep all four wheels
// in the same draw as the car. Parked accessories use smaller negative values.
const axlePose = /* glsl */ `
uniform vec3 axle;
uniform float cabin;
uniform vec4 hub;
uniform float bogie;
vec3 wheelPose(vec3 v, float steer){
  float sn=sin(axle.x),cs=cos(axle.x);
  v.yz=mat2(cs,sn,-sn,cs)*v.yz;
  sn=sin(steer);cs=cos(steer);
  v.xz=mat2(cs,-sn,sn,cs)*v.xz;
  return v;
}
`
const mount = /* glsl */ `
panel=position;
surface=vec2(finish,strike);
paneNormal=normal;
if(finish< -1.5){
  vec3 center = vec3(sign(position.x)*hub.x,hub.y,position.z<0.?hub.z:hub.w);
  if(abs(position.z-bogie)<abs(position.z-center.z))center.z=bogie;
  transformed=center+wheelPose(position-center,position.z<0.?axle.y:0.);
  surface.x=-finish-2.;
} else if(finish<0.){
  // The cheap dashboard and parked blades are baked into the body batch.
  // Collapse their triangles only while the instrumented parts are visible.
  surface.x=-(finish+.5)*4.;
  if(cabin>.5)transformed=vec3(0.);
}
`
let tile: T.DataTexture | undefined
export const weathering = () => (tile ??= patina())
export type Axles = { x: number; y: number; front: number; rear: number; rear2?: number }
export function makeEnamel(density = 0, van = false, wheels?: Axles, interior = false, age = 1) {
  const clear = density > 0
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: clear,
    depthWrite: !clear,
    forceSinglePass: true,
  })
  const cabin = { value: interior ? 1 : 0 },
    brake = { value: 0 },
    headlights = { value: 1 },
    axle = { value: new T.Vector3(0, 0, van ? 1 : 0) }
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.oxide = { value: weathering() }
    shader.uniforms.age = { value: age }
    shader.uniforms.cabin = cabin
    shader.uniforms.stopLight = brake
    shader.uniforms.density = { value: density }
    shader.uniforms.ignition = headlights
    shader.uniforms.axle = axle
    shader.uniforms.bogie = { value: wheels?.rear2 ?? 100.0 }
    shader.uniforms.hub = {
      value: wheels
        ? new T.Vector4(wheels.x, wheels.y, wheels.front, wheels.rear)
        : van
          ? new T.Vector4(0.982, 0.356, -1.591, 1.591)
          : new T.Vector4(0.733, 0.31, -1.273, 1.245),
    }
    shader.vertexShader =
      'attribute float finish; attribute float strike;\n' +
      varyings +
      axlePose +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\n if(finish< -1.5)objectNormal=wheelPose(objectNormal,position.z<0.?axle.y:0.);'
        )
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + mount)
    shader.fragmentShader =
      'uniform sampler2D oxide; uniform vec3 axle; uniform float stopLight,density,ignition,cabin,age;\n' +
      varyings +
      shader.fragmentShader.replace('#include <opaque_fragment>', treatment + '\n#include <opaque_fragment>')
  }
  return { mat, brake, headlights, cabin, axle: axle.value }
}

let groundPatch: T.PlaneGeometry | undefined, freightPatch: T.PlaneGeometry | undefined
/** One patch on the road combines four contact shadows, underbody occlusion
 * and the independent red pools from intact stop lamps. */
export function roadLight(root: T.Group, axles: Axles, w: number, d: number, bulb: number) {
  const lamps = new T.Vector2()
  const mesh = new T.Mesh(
    w > 2
      ? (freightPatch ??= new T.PlaneGeometry(5.11, 11.2).rotateX(-Math.PI / 2).translate(0, 0, 0.76))
      : (groundPatch ??= new T.PlaneGeometry(3.64, 7.44).rotateX(-Math.PI / 2).translate(0, 0, 0.74)),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        lamps: { value: lamps },
        frame: { value: new T.Vector4(axles.x, axles.front, axles.rear, bulb) },
        hull: { value: new T.Vector2(w, d) },
        bogie: { value: axles.rear2 ?? 100.0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 ground;
        void main(){
          ground=position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 ground;
        uniform vec2 lamps;
        uniform vec4 frame;
        uniform vec2 hull;
        uniform float bogie;
        void main(){
          vec2 axle=vec2(abs(ground.x)-frame.x,ground.y-(ground.y<0.?frame.y:frame.z))*vec2(4.5,3.8);
          axle.y=min(abs(axle.y),abs(ground.y-bogie)*3.8);
          float rubber=exp(-dot(axle,axle));
          vec2 edge=max(abs(ground)-hull*vec2(.31,.353),vec2(0.));
          float cover=.79*exp(-dot(edge,edge)*4.15);
          vec2 bulb=vec2((abs(ground.x)-frame.w)*2.02,(ground.y-.5*hull.y-.3)*1.31);
          float pool=exp(-dot(bulb,bulb))*(ground.x<0.?lamps.x:lamps.y);
          float alpha=max(cover,rubber);
          vec3 color=mix(vec3(.008,.009,.012),vec3(.493,.023,.003),smoothstep(.0,.19,pool));
          gl_FragColor=vec4(color,clamp(alpha+pool,0.,1.));
          #include <colorspace_fragment>
        }`,
    })
  )
  mesh.position.y = 0.024
  root.add(mesh)
  return lamps
}
