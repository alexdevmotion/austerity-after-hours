import * as T from 'three'
import concreteURL from './textures/cracked_concrete_wall.webp?url'
import brickURL from './textures/broken_brick_wall.webp?url'
import rustURL from './textures/rusty_metal_sheet.webp?url'

// Real-world scale surface detail is independent of the atlas UVs. Masonry therefore
// lines up across adjacent faces and is still present on small pieces of debris.
function surfaceMaps() {
  const loader = new T.TextureLoader()
  const load = (url: string) => {
    const tex = loader.load(url)
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.anisotropy = 4
    return { value: tex }
  }
  return { plaster: load(concreteURL), rust: load(rustURL), brick: load(brickURL) }
}

export const gusts = { value: 0 }
let maps: ReturnType<typeof surfaceMaps> | undefined
export function makeWeatheredMaterial(atlas?: T.Texture) {
  maps ??= surfaceMaps()
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    map: atlas ?? null,
    alphaTest: atlas ? 0.45 : 0,
    alphaToCoverage: true,
  })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, maps, { gusts })
    shader.vertexShader =
      `
      attribute float finish;
      uniform float gusts;
      varying vec4 weather;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 p=(modelMatrix*vec4(position,1.)).xyz;
      if(finish>6.5 && finish<7.5){
        float phase = p.x*.94 + p.z*1.14 + gusts*2.35;
        float gust = sin(phase)*.112 + sin(phase*1.7)*.053;
        transformed+=vec3(.11 + gust,.3*abs(gust),-.07-gust*.79);
      }
      vec2 uvDetail = abs(normal.y) > 0.6 ? p.xz : vec2(abs(normal.x)>abs(normal.z)?p.z:p.x,p.y);
      weather=vec4(uvDetail,p.y,finish);
    `
      )
    shader.fragmentShader =
      `
      varying vec4 weather;
      uniform float gusts;
      uniform sampler2D plaster;
      uniform sampler2D rust;
      uniform sampler2D brick;
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec2 coord=weather.xy;
      float type=weather.w;
      vec3 plasterRGB=texture2D(plaster,coord*.31).rgb;
      float wash=texture2D(plaster,coord*vec2(.078,.039)).g;
      float pit=clamp(1.+(plasterRGB.g-.686)*2.1+(wash-.69)*1.58,.22,1.29);
      float rim=1.-smoothstep(.0,1.1,weather.z+wash-.72);
      vec3 albedo=diffuseColor.rgb;
      if(type<.5){
        albedo*=pit*vec3(1.,.992,.965);
      }else if(type<1.5){
        vec3 raw=texture2D(brick,coord*.54).rgb;
        albedo*=raw*raw*2.7*pit;
      }else if(type<2.5){
        vec3 steel=texture2D(rust,coord*.57).rgb;
        float age=smoothstep(.04,.25,steel.r-steel.b);
        albedo=mix(albedo*steel*1.95,vec3(.236,.085,.033),age*.6)*pit;
      }else if(type<3.5){
        totalEmissiveRadiance+=albedo*1.95;
      }else if(type<4.5){
        albedo*=vec3(.38,.41,.42)*pit*pit;
      }else if(type>7.5){
        float blink=smoothstep(.55,.84,sin(gusts*5.11+coord.x*.17));
        totalEmissiveRadiance+=vec3(3.2,.9,.09)*blink;
      }else{
        albedo*=.71+.41*pit;
      }
      diffuseColor.rgb=albedo*(1.-.39*rim);
      // Amber windows and lit signs retain a trace of light across the blackout.
      float windowLamp = smoothstep(.34,.72,albedo.r) * smoothstep(.09,.37,albedo.r-albedo.b);
      totalEmissiveRadiance+=albedo*windowLamp*.48;
    `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      // Surface-gradient bump mapping. Sample once above, then recover the
      // physical size of each chip from the projected position differentials.
      vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition);
      vec3 rx=cross(sy,normal), ry=cross(normal,sx);
      float determinant=dot(sx,rx);
      vec3 slope=sign(determinant)*(dFdx(pit)*rx+dFdy(pit)*ry);
      float relief=(type < 2.5 ? .009 : .002)*(1.-smoothstep(8.,45.,vViewPosition.z));
      normal=normalize(normal*max(abs(determinant),.0000001)-slope*relief);
    `
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float edge = 1.-max(0.,dot(normal,normalize(vViewPosition)));
      float gleam = edge*edge*edge*edge;
      float wet = type>1.5 && type<2.5 ? .041 : .011;
      outgoingLight+=vec3(.69,.92,1.)*gleam*wet*pit;
      #include <opaque_fragment>
    `
        )
  }
  return mat
}
