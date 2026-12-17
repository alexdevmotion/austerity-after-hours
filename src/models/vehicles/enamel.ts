import * as T from 'three'
import { clamp, mix, smooth, tau } from './fabrication.ts'
import { waterBeads } from './beading.ts'
import { bladePose, bladeFilm } from './blades.ts'
import { reflections } from './reflections.ts'
import { vehicleLight } from './surroundings.ts'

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
varying vec3 worldPanel;
varying vec2 surface;
varying vec3 paneNormal;
`
const treatment = /* glsl */ `
float coat = surface.x;
bool spokes = coat>7.5;
if(spokes)coat-=8.;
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
float closeUp = 1.-smoothstep(7.,17.,length(vViewPosition));
vec3 n = normalize(normal + vec3(fine.r-.5, fine.g-.5, wear.g-.5)*((glazed?.0026:.014)+dent*.27));
float grazing = pow(1.-clamp(dot(n,eye),0.,1.),4.);
vec3 reflected = vec3(0.);
float bead = 0., flow = 0.;
if(coat>.126 && !(glazed && cabin>.5)) {
  #ifndef FOG_EXP2
    if(closeUp>0.) {
      // Do not blend XZ and XY coordinates. On a raked windscreen the
      // coordinates can cancel, stretching a single drop across the glass.
      vec3 axis = abs(paneNormal);
      vec2 uv = axis.x > axis.z ? local.zy : local.xy;
      if(axis.y>max(axis.x,axis.z))uv = local.xz;
      vec3 drops = texture2D(beads,uv*1.397).rgb;
      float wet = closeUp*(1.-weather.w*.84)*rainfall;
      if(glazed && local.z<0. && axis.z>.42 && length(worldPanel.xz-streetOrigin)<5.)
        wet *= remainingWater(local);
      vec2 stream = vec2(uv.x*1.32+.51,uv.y*.76+weather.x*.071);
      flow = texture2D(beads,stream).a*(1.-lid)*wet;
      vec2 tilt = (drops.xy-vec2(.502))*wet;
      n = normalize(n+vec3(tilt.x,tilt.y+flow*.39,.0)*(glazed?.29:.143));
      bead = drops.b*wet;
    }
  #endif
  vec3 bounced = reflect(-eye,n);
  vec3 ray = inverseTransformDirection(bounced,viewMatrix);
  reflected = surroundings(worldPanel,ray);
  #if NUM_POINT_LIGHTS > 0 && !defined(FOG_EXP2)
    if(closeUp>0.) {
      // The beacon, burning barricades and shop lights share the scene's
      // physical sources. Only nearby clear coat needs the sharp lobe.
      for(int i=0;i<NUM_POINT_LIGHTS;i++) {
        vec3 lamp = pointLights[i].position+vViewPosition;
        float dst = dot(lamp,lamp);
        if(dst<168.) {
          float glint = pow(max(0.,dot(bounced,normalize(lamp))),58.);
          reflected += pointLights[i].color*(glint*closeUp*.92/(1.3+dst));
        }
      }
    }
  #endif
  reflected += vec3(.79,.907,1.)*(bead*.694+flow*.21);
}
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
  float rain = flow*.28 + bead*.118;
  float edge = 1.-smoothstep(.86,1.04,local.y);
  float reflectance = .346+grazing*.523+rain*.24;
  outgoingLight = mix(vec3(.006,.018,.024),reflected,reflectance);
  outgoingLight += vec3(.087,.084,.076)*(rain+edge*.28);
  outgoingLight = mix(outgoingLight,vec3(.55,.651,.663),cracked);
  diffuseColor.a = clamp(density*.92+grazing*.59+edge*.21+rain*.39+cracked*.91+dent*.12+bead*.34,.2,1.);
  if(cabin>.5){
    // Inside, the film mesh carries the drops swept by the actual blades.
    // Keep fractures in the glass and the skyline outside the cabin.
    outgoingLight=mix(vec3(.069,.103,.119),vec3(.39,.49,.5),cracked);
    diffuseColor.a=min(.91,density+cracked*.76+dent*.027);
  }
} else {
  float enamel = step(.13,coat)*(1.-step(.46,coat));
  float metal = step(.46,coat)*(1.-step(.69,coat));
  float oxidation = smoothstep(.65,.79,wear.r*.65+fine.r*.35+road*.16+chalk*.24);
  float worn = clamp(oxidation*.77+chalk*.57,0.,1.)*(enamel+metal*.38);
  worn *= age;
  float scars = smoothstep(.308,.706,wear.r*.53+fine.r*.36+chalk*.27)*smoothstep(.05,.889,dent)*.84;
  float grime = clamp(mud*(.49+.35*age)+dent*.1,0.,.8)*(.44+.56*step(.12,coat));
  float clearcoat = enamel*(.146+(1.-age)*.089+.47*grazing);
  #ifndef FOG_EXP2
    clearcoat *= .61+.39*rainfall;
  #endif
  float polished = metal*(.736+.38*grazing);
  float base = 1.-clearcoat*.71-metal*.52;
  outgoingLight *= base*(.668+dust*.42+wear.r*.11);
  outgoingLight += reflected*(clearcoat+polished)*(1.-grime);
  outgoingLight = mix(outgoingLight,vec3(.055,.042,.026)+dust*.048,grime*.72);
  outgoingLight = mix(outgoingLight,mix(vec3(.043,.023,.013),vec3(.26,.083,.024),fine.r),worn);
  outgoingLight = mix(outgoingLight,vec3(.012,.009,.009)+fine.g*.025,scars);
  if(spokes) {
    // At speed a pixel integrates the alloy and darker rotor behind it.
    // Suppress only the angular detail, preserving the radial bevels.
    float r=length(local.yz);
    float spin=rotor.w*smoothstep(.058,.093,r);
    float coverage=.753-.342*smoothstep(.077,.191,r)+.019*cos(369.*r);
    vec3 incoming=(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse)/max(vec3(.001),diffuseColor.rgb);
    vec3 mean=mix(vec3(.038,.041,.045),rotor.rgb,coverage);
    float height=(worldPanel.y-hub.y)/max(.049,r);
    float sheen=1.-smoothstep(.0,.54,abs(height-.39));
    mean *= mix(vec3(.865-.534*weather.y),incoming,.086)*(.746+.226*sheen);
    mean += vec3(.038,.045,.049)*(sheen*sheen)*(1.-weather.y*.73);
    outgoingLight=mix(outgoingLight,mean,spin*.965);
  } else if(coat>3.7) {
    // Moulded police light bar with two counter-rotating silver reflectors.
    float pulse = local.x<0.?warning.x:warning.y;
    vec2 uv = vec2((abs(local.x)-.362)*3.25,(local.y-2.479)*15.9);
    uv.x -= sign(local.x)*warning.z*.57;
    float beam = exp(-dot(uv,uv)*3.81)*pulse;
    float prism = cos(local.y*337.)*.14+cos(local.x*198.)*.21+.86;
    outgoingLight = diffuseColor.rgb*((.78+pulse*2.83)*prism+beam*3.18);
    outgoingLight += reflected*(.116+.26*grazing)+beam*vec3(.76,.79,.92);
  } else if(coat>1.3) {
    float blackout = smoothstep(.32,.54,dent+sign(local.x)*.105+wear.r*.08);
    vec2 lens = vec2(abs(paneNormal.x)>.68 ? local.z : local.x,local.y);
    float detail = 1.-smoothstep(.004,.023,length(fwidth(lens)));
    float flute = cos(lens.x*392.);
    float prism = cos((lens.x+lens.y)*246.)*cos((lens.x-lens.y)*246.);
    vec2 bulb = (vec2(abs(local.x),local.y)-(local.z<0.?optics.xy:optics.zw))*vec2(8.7,14.2);
    float hotspot = exp(-dot(bulb,bulb)*1.8);
    float rib = mix(.717,.624+.194*flute+.241*prism,detail);
    float bright = coat>2.7 ? 1.31*ignition : coat>2.15 ? .238*ignition :
                   local.z<0. ? .33*ignition : .44*ignition+stopLight*2.99;
    vec3 shine = reflected*(.146+.24*grazing+.139*detail*flute);
    vec3 filament = diffuseColor.rgb*bright*(.14+rib+.77*hotspot);
    filament += vec3(1.,.51,.19)*bright*hotspot*(coat>2.7?.81:.07);
    vec3 optical = outgoingLight*(.18+rib*.42)+shine+filament;
    outgoingLight = mix(optical,vec3(.021,.016,.014)+chalk*.079,blackout);
  } else if(warning.x+warning.y>0.) {
    vec3 rack = mix(vec3(-.154,1.653,-.094),vec3(.362*sign(local.x),2.483,-1.117),axle.z);
    vec3 gap = rack-local;
    float flux = smoothstep(.027,.121,gap.y)*(1.-smoothstep(.45,1.28,gap.y));
    vec3 spill = vec3(1.,.017,.012)*warning.x+vec3(.021,.179,1.)*warning.y;
    outgoingLight += spill*(flux*.064/(dot(gap,gap)+.069));
  }
}
`

// Traffic steering and spin happen in the vertex stage to keep all four wheels
// in the same draw as the car. Parked accessories use smaller negative values.
const axlePose = /* glsl */ `
uniform vec3 axle;
uniform mat4 unsprung;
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
  transformed=(unsprung*vec4(center+wheelPose(position-center,position.z<0.?axle.y:0.),1.)).xyz;
  surface.x=-finish-2.;
} else if(finish<-.95){
  transformed=cabin>.5 ? vec3(0.) : swingBlade(position);
  surface.x=.074;
} else if(finish<0.){
  // The cheap dashboard and mirrors are baked into the body batch.
  // Collapse their triangles only while the instrumented parts are visible.
  surface.x=-(finish+.5)*4.;
  if(cabin>.5)transformed=vec3(0.);
}
worldPanel=(modelMatrix*vec4(transformed,1.)).xyz;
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
    unsprung = { value: new T.Matrix4() },
    shafts = { value: new T.Vector4() },
    bladeRotation = { value: new T.Vector4(1, 0, 1, 0) },
    curve = { value: new T.Vector3() },
    signal = { value: new T.Vector3() },
    lens = { value: new T.Vector4(0.55, 0.603, 0.536, 0.616) },
    rotor = { value: new T.Vector4() },
    brake = { value: 0 },
    headlights = { value: 1 },
    axle = { value: new T.Vector3(0, 0, van ? 1 : 0) }
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, vehicleLight)
    shader.uniforms.beads = { value: waterBeads() }
    shader.uniforms.oxide = { value: weathering() }
    shader.uniforms.age = { value: age }
    shader.uniforms.cabin = cabin
    shader.uniforms.warning = signal
    shader.uniforms.optics = lens
    shader.uniforms.rotor = rotor
    shader.uniforms.stopLight = brake
    shader.uniforms.density = { value: density }
    shader.uniforms.ignition = headlights
    shader.uniforms.axle = axle
    shader.uniforms.unsprung = unsprung
    shader.uniforms.shafts = shafts
    shader.uniforms.bladeRotation = bladeRotation
    shader.uniforms.curve = curve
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
      bladePose +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\n if(finish< -1.5)objectNormal=mat3(unsprung)*wheelPose(objectNormal,position.z<0.?axle.y:0.);'
        )
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + mount)
    shader.fragmentShader =
      'uniform sampler2D oxide,beads; uniform vec3 axle,warning; uniform vec4 optics,rotor,hub; uniform float stopLight,density,ignition,cabin,age,rainfall;\n' +
      varyings +
      reflections +
      bladeFilm +
      shader.fragmentShader.replace('#include <opaque_fragment>', treatment + '\n#include <opaque_fragment>')
  }
  return {
    mat,
    brake,
    headlights,
    cabin,
    axle: axle.value,
    lamps: lens.value,
    unsprung: unsprung.value,
    signal: signal.value,
    rotor: rotor.value,
    shafts: shafts.value,
    rotation: bladeRotation.value,
    curve: curve.value,
  }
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
