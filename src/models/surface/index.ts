import * as T from 'three'
import { layer, repeat, swatches, type Layer } from './swatches.ts'

export { layer, loadSwatches, repeat, swatches, type Layer } from './swatches.ts'

/** Shared look of skin, cloth, leather and hair on every person. Call this at
 * the start of `onBeforeCompile` on a MeshStandardMaterial. It adds:
 *
 * - `Chart unroll(vec3 p)`: a chart in metres across a rest-pose position.
 * - `vec3 swatch(Chart c, float layer, float metres)`: slope in XY and
 *   brightness around 1 in Z, for one repeat of `metres`.
 * - `vec3 emboss(vec3 normal, vec2 slope, Chart c)`: the relief as a normal.
 * - `vec3 winterSkin(vec3 colour)`: the one correction every bare arm and
 *   face goes through, so a neck matches the hands.
 * - globals to set before the lights: `gFlesh` (0 to 1, how warm the light
 *   turns toward the shade), `gThin` (0 to 1, light through an ear or a finger),
 *   `gNap` (0 to 1, fibres that catch the sky at the edge of wool) and
 *   `gOpen` (0 to 1, share of the sky that reaches a crease). Hair sets
 *   `gStrand`, the direction of the fibre in view space, and `gHair` to 1.
 *
 * All of it scales with the light in the scene, so nobody glows at night. */
export function surface(shader: T.WebGLProgramParametersWithUniforms) {
  shader.uniforms.uSwatch = { value: swatches }
  shader.uniforms.uFine = fine
  shader.fragmentShader = shader.fragmentShader
    .replace('varying vec3 vViewPosition;', 'varying vec3 vViewPosition;\n' + surfaceFunctions)
    .replace('#include <lights_physical_pars_fragment>', bleeding)
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + skylight)
}

/** Performance skips the second fetch for creases, so a body costs no more
 * reads than it did before. */
const fine = { value: true }
export const setSurfaceQuality = (quality: number) => {
  fine.value = quality > 0
}

/** `swatch()` arguments for a named material, at its true scale. */
export const weave = (name: Layer, scale = 1) => `${layer[name]}.,${(repeat[name] * scale).toFixed(4)}`

const surfaceFunctions = `
uniform highp sampler2DArray uSwatch;
uniform bool uFine;
float gFlesh=0., gThin=0., gNap=0., gOpen=1., gHair=0.; vec3 gStrand=vec3(0.,1.,0.);
struct Chart { vec2 st; vec2 dx; vec2 dy; };
// Lay the pattern on the plane the cloth faces. The gradients come from the
// position itself, so the mip level never jumps where the plane changes.
Chart unroll(vec3 p) {
  vec3 a=dFdx(p), b=dFdy(p);
  vec3 n=abs(cross(a,b));
  if(n.x>n.z && n.x>n.y*.7) return Chart(p.zy,a.zy,b.zy);
  if(n.y*.7>n.z) return Chart(p.xz,a.xz,b.xz);
  return Chart(p.xy,a.xy,b.xy);
}
vec3 swatch(Chart c,float layer,float metres) {
  float k=1./metres;
  vec3 s=textureGrad(uSwatch,vec3(c.st*k,layer),c.dx*k,c.dy*k).rgb;
  return vec3((s.xy-.502)*vec2(-2.,2.),s.z*2.);
}
// Change of the chart along the surface, one row each for S and T.
void axes(vec3 n,vec2 dx,vec2 dy,out vec3 s,out vec3 t) {
  vec3 a=-dFdx(vViewPosition), b=-dFdy(vViewPosition);
  vec3 u=cross(b,n), v=cross(n,a);
  float area=dot(a,u);
  float k=1./(abs(area)<1e-12?1e-12:area);
  s=(dx.x*u+dy.x*v)*k;
  t=(dx.y*u+dy.y*v)*k;
}
// December in Bucharest. The scans were taken somewhere sunnier.
vec3 winterSkin(vec3 c) {
  float grey=dot(c,vec3(.3,.6,.1));
  return mix(vec3(grey),c,.7)*vec3(1.1,1.05,1.07);
}
vec3 emboss(vec3 n,vec2 slope,Chart c) {
  vec3 a=-dFdx(vViewPosition), b=-dFdy(vViewPosition);
  vec3 u=cross(b,n), v=cross(n,a);
  float area=dot(a,u);
  vec3 grade=sign(area)*(dot(slope,c.dx)*u+dot(slope,c.dy)*v);
  return normalize(max(abs(area),1e-12)*n-grade);
}
`

/** Red light travels furthest under the skin. Everything else keeps the
 * stock response, since both weights are zero there. */
const bleeding = T.ShaderChunk.lights_physical_pars_fragment
  .replace(
    'reflectedLight.directSpecular += irradiance * BRDF_GGX_Multiscatter( directLight.direction, geometryViewDir, geometryNormal, material );',
    `
  if(gHair>0.) {
    // One pale band from the surface of the fibre, one tinted from inside.
    vec3 halfway=normalize(directLight.direction+geometryViewDir);
    float along=dot(normalize(gStrand+geometryNormal*.1),halfway);
    float inner=dot(normalize(gStrand-geometryNormal*.16),halfway);
    float lit=saturate(dot(geometryNormal,directLight.direction)*.8+.2);
    reflectedLight.directSpecular+=directLight.color*lit*gOpen*
      (vec3(.018)*pow(max(0.,1.-along*along),64.)+material.diffuseContribution*.36*pow(max(0.,1.-inner*inner),14.));
  } else
  reflectedLight.directSpecular += irradiance * BRDF_GGX_Multiscatter( directLight.direction, geometryViewDir, geometryNormal, material );`
  )
  .replace(
    'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );',
    `
  if(gFlesh>0.) {
    float facing=dot(geometryNormal,directLight.direction);
    // Red travels furthest under the skin, so it fades last toward the shade.
    // Nothing goes past the terminator: the shadow map cuts it off there, and
    // what leaked by its bias drew a red line across the cheek.
    irradiance=directLight.color*pow(vec3(saturate(facing)),mix(vec3(1.),vec3(.76,1.,1.08),gFlesh));
    irradiance+=directLight.color*vec3(.62,.13,.055)*gThin*saturate(.35-facing*.9);
  }
  reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );`
  )

/** The city has no environment map. The hemisphere light stands in for the
 * sky in eyes, wet leather and on the bridge of a nose. */
const skylight = `
#if NUM_HEMI_LIGHTS > 0
{
  float grazing=1.-saturate(dot(geometryNormal,geometryViewDir));
  vec3 bounce=reflect(-geometryViewDir,geometryNormal);
  float up=dot(bounce,hemisphereLights[0].direction);
  vec3 sky=mix(hemisphereLights[0].groundColor*.35,hemisphereLights[0].skyColor,smoothstep(-.35,.75,up));
  float smoothness=1.-material.roughness;
  float fresnel=pow(grazing,5.);
  vec3 mirrored=material.specularColor+(max(vec3(smoothness),material.specularColor)-material.specularColor)*fresnel;
  if(gHair>0.) mirrored=vec3(.022);
  reflectedLight.indirectSpecular+=sky*mirrored*(.12+.88*smoothness*smoothness)*gOpen*.32;
  reflectedLight.indirectDiffuse*=mix(1.,gOpen,.75);
  float nap=gNap*grazing*grazing*grazing;
  reflectedLight.indirectDiffuse+=(diffuseColor.rgb*.8+.035)*sky*nap*.3*gOpen;
}
#endif
`
