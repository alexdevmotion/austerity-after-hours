import * as T from 'three'
import type { Axles } from './enamel.ts'
import { vehicleLight } from './surroundings.ts'

/** The shade a car keeps under itself. An analytic ambient occlusion of the
 * hull over a flat road, darkest at the four tyres, plus the red pools of the
 * stop lamps. Drawn over the road as one patch that tilts with the slope.
 *
 * It darkens the picture but leaves the alpha of the scene target alone: that
 * is the road's gloss, and a wet road goes on mirroring the bumpers. */
const vertexShader = /* glsl */ `
  varying vec2 ground;
  void main(){
    ground=position.xz;
    vec4 seen=modelViewMatrix*vec4(position,1.);
    // A cambered road rises five centimetres through this level patch. Coming
    // that much closer along the line of sight moves nothing on the screen.
    float height=-dot(modelViewMatrix[3].xyz,normalize(modelViewMatrix[1].xyz));
    seen.xyz*=1.-.05/max(.35,height);
    gl_Position=projectionMatrix*seen;
  }`
const fragmentShader = /* glsl */ `
  varying vec2 ground;
  uniform vec2 lamps;
  uniform vec4 frame;
  uniform vec3 hull;
  uniform float bogie,rainfall;
  uniform vec4 weather,daylight;
  void main(){
    vec2 q=abs(ground)-hull.xy*vec2(.5,.485)+vec2(.34);
    float edge=length(max(q,0.))+min(max(q.x,q.y),0.)-.34;
    // Beside the car the flank hides part of the sky, less so in full sun.
    // Under the floor hardly any light leaks in from the sides.
    float sunny=daylight.w*(1.-rainfall)*(1.-weather.y);
    float sill=.58-.2*sunny;
    float beside=sill*exp(-max(0.,edge)*(3.1-hull.z*.7));
    float under=1.-(1.-sill)*exp(min(0.,edge)*4.2);
    float shade=edge<0.?under:beside;
    vec2 tyre=vec2(abs(ground.x)-frame.x,ground.y-(ground.y<0.?frame.y:frame.z));
    tyre.y=min(abs(tyre.y),abs(ground.y-bogie));
    tyre=max(abs(tyre)-vec2(.05,.045),0.)*vec2(9.,7.);
    shade=max(shade,.97*exp(-dot(tyre,tyre)));
    shade*=smoothstep(1.25,.75,edge);
    vec2 bulb=vec2((abs(ground.x)-frame.w)*2.02,(ground.y-.5*hull.y-.42)*1.31);
    float pool=exp(-dot(bulb,bulb))*(ground.x<0.?lamps.x:lamps.y)*(.35+.65*weather.y);
    vec3 color=vec3(.005,.0055,.007)*(1.+3.*weather.w);
    gl_FragColor=vec4(mix(color,vec3(.42,.018,.004),pool/max(.001,pool+shade)),max(shade,pool*.8));
    #include <colorspace_fragment>
  }`

function shadeMaterial(lamps: T.Vector2, axles: Axles, w: number, d: number, bulb: number) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    blending: T.CustomBlending,
    blendSrc: T.SrcAlphaFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneFactor,
    uniforms: {
      lamps: { value: lamps },
      frame: { value: new T.Vector4(axles.x, axles.front, axles.rear, bulb) },
      hull: { value: new T.Vector3(w, d, Math.min(2, axles.y / 0.31)) },
      bogie: { value: axles.rear2 ?? 100 },
      rainfall: vehicleLight.rainfall,
      weather: vehicleLight.weather,
      daylight: vehicleLight.daylight,
    },
    vertexShader,
    fragmentShader,
  })
}

const patches = new Map<string, T.PlaneGeometry>(),
  shades = new Map<string, T.ShaderMaterial>()
/** `bulb` is the distance of a tail lamp from the middle of the car. Returns
 * the strength of the left and the right stop lamp on the road, 0 to 1.
 * Traffic leaves `bulb` out and shares one material for each size of car. */
export function roadLight(root: T.Group, axles: Axles, w: number, d: number, bulb?: number) {
  const lamps = new T.Vector2()
  const wide = w + 2.1,
    long = d + 2.9
  const key = wide.toFixed(2) + long.toFixed(2)
  if (!patches.has(key))
    patches.set(key, new T.PlaneGeometry(wide, long).rotateX(-Math.PI / 2).translate(0, 0, 0.32))
  const kind = [w, d, ...Object.values(axles)].map((n) => n.toFixed(2)).join()
  const known = bulb === undefined ? shades.get(kind) : undefined
  const material = known ?? shadeMaterial(lamps, axles, w, d, bulb ?? 0)
  if (bulb === undefined) shades.set(kind, material)
  const mesh = new T.Mesh(patches.get(key), material)
  mesh.name = 'Contact shade'
  mesh.position.y = 0.024
  root.add(mesh)
  return lamps
}
