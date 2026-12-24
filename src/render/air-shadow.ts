import * as T from 'three'
import { airShader } from './air.ts'

const right = new T.Vector3(),
  up = new T.Vector3()
/** Move a shadow box onto its own texel grid, in the light's image plane.
 * Snapping world X/Z left every diagonal boulevard with a crawling fringe
 * along kerbs and lettering. `ray` points to the sun, `step` is one texel.
 * `corner` receives where a box of side `corner.z` begins in that plane. */
export function snapToLight(origin: T.Vector3, ray: T.Vector3, step: number, corner?: T.Vector4) {
  right.set(ray.z, 0, -ray.x).normalize()
  up.crossVectors(ray, right)
  const x = origin.dot(right),
    y = origin.dot(up)
  const u = Math.round(x / step) * step,
    v = Math.round(y / step) * step
  if (corner) corner.set(u - corner.z / 2, v - corner.z / 2, corner.z, corner.w)
  return origin.addScaledVector(right, u - x).addScaledVector(up, v - y)
}

const chunks = T.ShaderChunk as Record<string, string>
/** Two shadow maps for one sun. The renderer sees a second directional light
 * without any light of its own, which makes Three carry its map, matrix and
 * bias to every lit program. Only the first light shades a surface: `sunShadow`
 * reads the sharp map near the lens and the wide one past its border.
 * Scenes with any other number of shadow casters keep the stock loops. */
export function installSunShadow() {
  chunks.shadowmap_pars_fragment += /* glsl */ `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2 && defined( SHADOWMAP_TYPE_PCF )
  ${airShader}
  float sunShadow(){
    vec2 rim=abs(vDirectionalShadowCoord[0].xy-.5);
    float past=directionalLightShadows[1].shadowIntensity>0.?smoothstep(.41,.485,max(rim.x,rim.y)):0.;
    float shade=1.;
    if(past<1.){
      DirectionalLightShadow s=directionalLightShadows[0];
      shade=getShadow(directionalShadowMap[0],s.shadowMapSize,s.shadowIntensity,s.shadowBias,s.shadowRadius,vDirectionalShadowCoord[0]);
    }
    if(past>0.){
      vec3 q=vDirectionalShadowCoord[1].xyz;
      vec2 side=abs(q.xy-.5);
      float reach=1.-smoothstep(.44,.5,max(side.x,side.y));
      float far=1.;
      if(reach>0.&&q.z<1.){
        q.z+=directionalLightShadows[1].shadowBias;
        float r=directionalLightShadows[1].shadowRadius/directionalLightShadows[1].shadowMapSize.x;
        float phi=interleavedGradientNoise(gl_FragCoord.xy)*PI2;
        far=(texture(directionalShadowMap[1],vec3(q.xy+vogelDiskSample(0,3,phi)*r,q.z))+
          texture(directionalShadowMap[1],vec3(q.xy+vogelDiskSample(1,3,phi)*r,q.z))+
          texture(directionalShadowMap[1],vec3(q.xy+vogelDiskSample(2,3,phi)*r,q.z)))*.33333;
      }
      shade=mix(shade,mix(1.,far,reach),past);
    }
    return shade>0.?shade*cloudGap(vDirectionalShadowCoord[0].xy):0.;
  }
  #define SUN_SHADOW
#endif
`
  // Bodywork wound inside out is drawn from both sides, and its vertex normal
  // points into the car. Push the lookup towards the side in view instead.
  chunks.shadowmap_vertex = chunks.shadowmap_vertex.replace(
    'vec4 shadowWorldPosition;',
    /* glsl */ `#ifdef DOUBLE_SIDED
      if(dot(shadowWorldNormal,cameraPosition-worldPosition.xyz)<0.)shadowWorldNormal=-shadowWorldNormal;
    #endif
    vec4 shadowWorldPosition;`
  )
  const begin = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'
  chunks.lights_fragment_begin = chunks.lights_fragment_begin.replace(
    begin,
    /* glsl */ `#if defined( SUN_SHADOW ) && defined( RE_Direct )
  getDirectionalLightInfo(directionalLights[0],directLight);
  if(directLight.visible&&receiveShadow&&dot(geometryNormal,directLight.direction)>0.)directLight.color*=sunShadow();
  RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
#elif ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )`
  )
  chunks.shadowmask_pars_fragment = chunks.shadowmask_pars_fragment.replace(
    'float shadow = 1.0;',
    `#ifdef SUN_SHADOW
    return receiveShadow?sunShadow():1.;
  #endif
  float shadow = 1.0;`
  )
}

/** Half the side of the wide map in metres, by quality. 0 leaves it out. */
export const wideReach = [0, 130, 170]
const sizes = [16, 1024, 2048]

/** The wide map holds what stands still, so it is drawn again only after the
 * camera has covered a fifteenth of it, the sun has moved, or a second has
 * passed for the cars at the far end of the street. */
export function wideShadow() {
  const light = new T.DirectionalLight(0xffffff, 0)
  light.name = 'Wide sun shadow'
  light.castShadow = true
  const { shadow } = light
  shadow.autoUpdate = false
  shadow.radius = 1.25
  Object.assign(shadow.camera, { near: 1, far: 900 })
  const drawn = new T.Vector3(1e6, 0, 0),
    bearing = new T.Vector3(),
    focus = new T.Vector3()
  let reach = 0,
    age = 0
  function resize(quality: number) {
    reach = wideReach[quality]
    shadow.intensity = reach ? 1 : 0
    const size = sizes[quality]
    if (shadow.mapSize.x !== size) {
      shadow.mapSize.set(size, size)
      shadow.map?.dispose()
      shadow.map = null
    }
    const r = reach || 1
    Object.assign(shadow.camera, { left: -r, right: r, top: r, bottom: -r })
    shadow.camera.updateProjectionMatrix()
    const texel = (2 * r) / size
    shadow.normalBias = texel * 1.7
    shadow.bias = -(0.35 + texel) / 900
    drawn.x = 1e6
  }
  /** Returns true when this frame has to draw the wide map. */
  function aim(eye: T.Vector3, ahead: T.Vector3, ground: number, ray: T.Vector3, lit: boolean) {
    // Every program samples the map, so it has to exist even when unused.
    if (!shadow.map) shadow.needsUpdate = true
    if (!reach || !lit) {
      shadow.intensity = 0
      return false
    }
    shadow.intensity = 1
    age++
    focus
      .copy(ahead)
      .setY(0)
      .normalize()
      .multiplyScalar(reach * 0.55)
      .add(eye)
    focus.y = ground
    const moved = focus.distanceToSquared(drawn) > (reach / 15) ** 2
    if (!moved && age < 60 && bearing.distanceToSquared(ray) < 0.00001) return false
    age = 0
    drawn.copy(focus)
    bearing.copy(ray)
    snapToLight(focus, ray, (2 * reach) / shadow.mapSize.x)
    light.target.position.copy(focus)
    light.position.copy(focus).addScaledVector(ray, 420)
    light.target.updateMatrixWorld()
    light.updateMatrixWorld()
    shadow.needsUpdate = true
    return true
  }
  return { light, resize, aim }
}
