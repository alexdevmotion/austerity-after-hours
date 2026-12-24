import * as T from 'three'
import concreteURL from './textures/cracked_concrete_wall.webp?url'
import brickURL from './textures/broken_brick_wall.webp?url'
import rustURL from './textures/rusty_metal_sheet.webp?url'
import grainURL from './textures/fine_grained_wood.webp?url'
import plankURL from './textures/wooden_planks.webp?url'
import snowURL from './textures/snow_01.webp?url'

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
  return {
    plaster: load(concreteURL),
    rust: load(rustURL),
    brick: load(brickURL),
    oak: load(grainURL),
    planks: load(plankURL),
    snow: load(snowURL),
  }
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
      varying vec2 place;
    ` +
      shader.vertexShader
        .replace(
          '#include <begin_vertex>',
          `
      #include <begin_vertex>
      vec3 p=(modelMatrix*vec4(position,1.)).xyz;
      if((finish>6.5 && finish<7.5) || (finish>14.5 && finish<15.5)){
        float phase = p.x*.94 + p.z*1.14 + gusts*2.35;
        float gust = sin(phase)*.112 + sin(phase*1.7)*.053;
        transformed+=vec3(.11 + gust,.3*abs(gust),-.07-gust*.79);
      }
      vec2 uvDetail = abs(normal.y) > 0.6 || (finish>11.5 && finish<15.5) ? p.xz : vec2(abs(normal.x)>abs(normal.z)?p.z:p.x,p.y);
      weather=vec4(uvDetail,p.y,finish);
      place=p.xz;
    `
        )
        .replace(
          '#include <fog_vertex>',
          `
      #include <fog_vertex>
      // A 4 cm cable falls below a pixel across at boulevard distances.
      // Let the sky colour through before the thin span breaks into dashes.
      #ifdef USE_FOG
        if(finish>17.5 && finish<18.5) vFogDepth*=3.84;
      #endif
    `
        )
    shader.fragmentShader =
      `
      varying vec4 weather;
      varying vec2 place;
      uniform float gusts;
      uniform sampler2D plaster;
      uniform sampler2D rust;
      uniform sampler2D brick;
      uniform sampler2D oak, planks, snow;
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
      }else if(type>18.5){
        albedo*=type>19.5&&type<20.5?vec3(.71+.41*pit):pit*vec3(1.,.992,.965);
      }else if(type>17.5){
        if(vViewPosition.z>78.)discard;
        pit=1.;
      }else if(type>15.5) {
        vec2 silk=fract(coord*vec2(217.,156.));
        float twill=sin(silk.x*6.283)*cos(silk.y*6.283);
        twill*=1.-smoothstep(.17,.48,length(fwidth(coord)*vec2(217.,156.)));
        vec2 q=coord*(type>16.5?vec2(6.39,4.55):vec2(3.21,2.38));
        q.x+=.5*mod(floor(q.y),2.);
        q=fract(q)-.5;
        float flower=length(q)+.069*cos(atan(q.x,q.y+.00001)*6.);
        float f=max(fwidth(flower),.033);
        float petal=1.-smoothstep(0.,2.74*f,abs(flower-.237));
        float leaf=1.-smoothstep(.02,f+.05,abs(q.x)-.27*sin(q.y*13.4)+.176);
        float motif=(.6*petal+.219*leaf)*(1.-smoothstep(.112,.512,f));
        albedo*=vec3(1.,.959,.913)*(.91+.19*pit+.172*twill-.37*motif);
        pit=.42*pit+.067*twill+.21*motif;
      }else if(type>13.5){
        float powder=texture2D(snow,coord*.373).g;
        float patchiness=smoothstep(.71,.828,powder+.14*(pit-.9));
        albedo=mix(albedo*vec3(.62,.85,.92),vec3(.59,.66,.72),patchiness);
        pit=powder;
      }else if(type>11.5){
        // On the roof one continuous field covers adjoining courses of
        // shingles. The lower, windward slopes retain less powder.
        float powder=texture2D(snow,coord*.297).g;
        float drift=texture2D(snow,coord*.123+vec2(.29,.83)).r;
        float cover=smoothstep(.57,.633,.63*drift+.37*powder+.023*(pit-1.)-(type>12.5?.046:0.));
        float tile=texture2D(planks,coord*.23).r;
        albedo=mix(vec3(.103,.058,.033)*(.13+tile*1.77),albedo*clamp(1.+(powder-.72)*2.1,.48,1.18),cover);
        pit=powder*2.+cover*.62;
      }else if(type>9.5){
        vec3 raw=texture2D(planks,(type>10.5?coord.yx:coord)*.231).rgb;
        albedo*=clamp(1.+(raw-vec3(.49,.398,.315))*3.6,.19,1.47);
        pit=raw.g*2.;
      }else if(type>8.5){
        vec3 raw=texture2D(oak,coord*.69).rgb;
        albedo*=clamp(1.+(raw-vec3(.258,.188,.128))*5.5,.51,1.35);
        pit=raw.r*3.;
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
      // The dusk tint removes most of the red, so the test above finds no lamp
      // after dark. Judge the paint itself. The tint is also the clock: 0 by
      // day and indoors, 1 once it is fully dark.
      float night=clamp((diffuse.b-diffuse.r)*2.64,0.,1.);
      if(night>0.){
        vec3 own=albedo/max(diffuse,vec3(.01));
        // The nearest street lamp, 33 m apart along the kerb, washes the ground floor.
        vec2 axis=abs(mod(place+50.,100.)-50.);
        float along=mod(max(axis.x,axis.y),33.3333)-16.6667;
        float near=(1.-smoothstep(13.5,17.,min(axis.x,axis.y)))*step(max(abs(place.x),abs(place.y)),406.);
        vec3 lit=vec3(1.,.47,.15)*.4*near*exp(-along*along*.02-max(0.,weather.z-2.4)*.36);
        #ifdef USE_MAP
          vec3 paint=sampledDiffuseColor.rgb;
          float ink=max(paint.r,max(paint.g,paint.b));
          totalEmissiveRadiance+=paint*night*1.1*smoothstep(.7,.95,paint.r)*smoothstep(.42,.56,1.-paint.b/max(paint.r,.01));
          // The sign takes up the top quarter of a shop.
          if(type>18.5&&type<19.5)lit+=.8*smoothstep(.05,.32,ink)*mix(.7,1.,smoothstep(.72,.74,fract(vMapUv.y*16.)));
          if(type>19.5&&type<20.5)lit+=1.2*smoothstep(.06,.3,ink);
        #endif
        if(type>20.5)lit+=vec3(1.,.86,.7)*.5*smoothstep(2.7,3.4,weather.z)*mix(1.,.45,smoothstep(3.,75.,weather.z));
        totalEmissiveRadiance+=own*lit*night;
      }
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
      float relief=(type > 18.5 ? .009 : type > 17.5 ? 0. : type > 15.5 ? .0012 : type > 11.5 ? .028 : (type < 2.5 || type > 8.5 ? .009 : .002))*(1.-smoothstep(8.,45.,vViewPosition.z));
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
