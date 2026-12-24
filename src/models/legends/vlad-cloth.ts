import * as T from 'three'
import { turnNoise, turnSeam, type Looks } from './vlad-skin.ts'

export type Wearer = 'vlad' | 'count'
const home = 'varying vec3 vTurn;uniform mat4 uHome;\n'
const locate = '\n vTurn=(uHome*modelMatrix*vec4(transformed,1.)).xyz;'
const cut = (who: Wearer, by: string) =>
  `float front=turned(vTurn,${by});if(${who === 'vlad' ? 'front>0.' : 'front<0.'})discard;`

/** Put a mesh in one man's half of the wardrobe. It burns away, or in, as the
 * change climbs past it, and its shadow does so earlier. Materials are the
 * actor's own: they carry his progress. */
export function worn(mesh: T.Mesh, looks: Looks, who: Wearer) {
  const base = mesh.material as T.MeshStandardMaterial
  const m = new T.MeshStandardMaterial()
  m.copy(base)
  m.name = base.name || mesh.name
  m.onBeforeCompile = (s, renderer) => {
    base.onBeforeCompile(s, renderer)
    Object.assign(s.uniforms, looks)
    s.vertexShader =
      home + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>' + locate)
    s.fragmentShader =
      'varying vec3 vTurn;uniform float uCloth,uDrain;\n' +
      turnNoise +
      turnSeam +
      s.fragmentShader
        .replace(
          '#include <clipping_planes_fragment>',
          '#include <clipping_planes_fragment>\n' + cut(who, 'uCloth')
        )
        .replace(
          '#include <roughnessmap_fragment>',
          who === 'vlad'
            ? `{float grey=dot(diffuseColor.rgb,vec3(.4,.5,.1));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.75,.9)*grey,.82*uDrain);}
 #include <roughnessmap_fragment>`
            : '#include <roughnessmap_fragment>'
        )
        .replace('#include <opaque_fragment>', 'outgoingLight+=seam(front);\n #include <opaque_fragment>')
  }
  const key = base.customProgramCacheKey()
  m.customProgramCacheKey = () => key + ' / ' + who
  mesh.material = m
  mesh.customDepthMaterial = shadowOf(looks, who)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
export function shadowOf(looks: Looks, who: Wearer) {
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  depth.onBeforeCompile = (s) => {
    s.uniforms.uShade = looks.uShade
    s.uniforms.uHome = looks.uHome
    s.vertexShader =
      home + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>' + locate)
    s.fragmentShader =
      'varying vec3 vTurn;uniform float uShade;\n' +
      turnNoise +
      s.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\n' + cut(who, 'uShade')
      )
  }
  depth.customProgramCacheKey = () => 'worn / ' + who
  return depth
}

/** Gold, steel, pearl, gems and leather in one material: vertex colour, and
 * `finish` as metalness above 1 or polish below. It mirrors a candlelit hall
 * that is not there. */
export function regalia(weave: T.Texture) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.4 })
  m.name = 'Odoare'
  m.onBeforeCompile = (s) => {
    s.uniforms.uWeave = { value: weave }
    s.vertexShader =
      'attribute float finish;varying float vFinish;varying vec3 vAt;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFinish=finish;vAt=position;')
    s.fragmentShader =
      'varying float vFinish;varying vec3 vAt;uniform sampler2D uWeave;float polish=0.;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 float wear=texture2D(uWeave,vAt.xy*1.7+vAt.z*vec2(.6,-.4)).r,scuff=texture2D(uWeave,vAt.xy*.31+vAt.z*.23).r;
 diffuseColor.rgb*=.86+.16*wear+.16*(scuff-.5);`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\n roughnessFactor=clamp(vFinish>1.?.24+.2*wear*wear+.1*scuff:.95-.85*vFinish,.05,1.);'
        )
        .replace(
          '#include <metalnessmap_fragment>',
          '#include <metalnessmap_fragment>\n metalnessFactor=vFinish>1.?.9:0.;'
        )
        .replace(
          '#include <opaque_fragment>',
          `{
  vec3 eye=normalize(vViewPosition);
  vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
  float rim=pow(1.-max(0.,dot(normal,eye)),4.);
  // Metal has little to mirror without a room around it: a row of candles
  // at shoulder height, a dark vault and a warm floor.
  float az=atan(ray.x,ray.z)*4.;
  float flame=smoothstep(.09,.0,abs(ray.y-.12))*smoothstep(.62,1.,cos(az*3.14159));
  vec3 room=mix(vec3(.16,.1,.06),vec3(.05,.055,.075),smoothstep(-.4,.5,ray.y))+vec3(2.2,1.25,.5)*flame;
  vec3 seen=reflectedLight.indirectDiffuse+reflectedLight.directDiffuse;
  float level=clamp(dot(seen+reflectedLight.directSpecular,vec3(.6))*2.,.12,1.);
  float share=vFinish>1.?1.:.35*clamp(vFinish,0.,1.)*(.1+.9*rim);
  outgoingLight+=room*level*share*(vFinish>1.?diffuseColor.rgb:vec3(1.));
  outgoingLight+=diffuseColor.rgb*.05;
 }
 #include <opaque_fragment>`
        )
  }
  return m
}
