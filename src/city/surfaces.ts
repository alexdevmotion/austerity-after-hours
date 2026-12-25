import * as T from 'three'
import { airShader } from '../render/air.ts'
import { signs } from './atlas.ts'
import { frontShader, storeShader } from './fronts.ts'
import { layer, walls } from './walls.ts'

export const gusts = { value: 0 }
/** 0 on Performance and 1 with rooms behind the glass, share of flats with
 * a lamp on, 0 in a power cut, 1 during the two hours of television. */
export const street = { value: new T.Vector4(1, 0.2, 1, 0) }

// A box carries the blank tile from edge to edge, everything else sits on its
// centre. The shader therefore knows how far a point is from the arris of a
// kerb, a sill or a sign, and wears it there.
const fragment = /* glsl */ `
#ifdef USE_FOG
  #ifndef FOG_EXP2
    #define OUTDOORS
  #endif
#endif
#ifndef OUTDOORS
${airShader}
#endif
varying vec4 weather;
varying vec2 place;
varying vec3 aim;
flat varying float tone;
uniform float gusts;
uniform vec4 street;
uniform sampler2DArray walls;
vec2 coordX, coordY;
vec4 wall(float id,vec2 at,vec2 scale){
  return textureGrad(walls,vec3(at*scale,id),coordX*scale,coordY*scale);
}
float light(vec4 texel){return 2.*texel.z*texel.z;}
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
// What a still pane or wet stone sees: the haze, the sky, and dark street below.
vec3 mirrored(vec3 ray){
  if(airTint.w<.5)return vec3(.05);
  vec3 sky=airSky(vec3(ray.x,max(.02,ray.y),ray.z));
  // Roofs across the street, as a ragged line.
  float skyline=.16+.12*sin(floor(ray.x*5.)*3.7+floor(ray.z*5.)*2.1);
  return sky*mix(.2,1.,smoothstep(skyline-.05,skyline+.05,ray.y));
}
${frontShader}
${storeShader(signs.board, signs.letter, signs.neon)}
`

// Every branch chooses a photograph, a scale and a depth. One read serves
// them all, so a seam between two materials never leaves the texture cache.
const pigments = /* glsl */ `
#include <color_fragment>
vec2 coord=weather.xy;
float type=weather.w;
coordX=dFdx(coord);coordY=dFdy(coord);
float metresAway=length(vViewPosition);
float grain=length(coordX)+length(coordY);
vec3 facing=inverseTransformDirection(normalize(vNormal),viewMatrix)*(gl_FrontFacing?1.:-1.);
bool upright=abs(facing.y)<.6;
vec4 stain=wall(${layer('weather')},coord,vec2(.113,.097));
float wash=.57+.24*stain.x;
float chip=stain.y;
float pit=1.;
vec2 bend=vec2(0.);
vec3 bevel=vec3(0.);
float mirror=0.;
float worn=0.,hang=0.;
float exposed=airTint.w>.5?airStreet.x:0.;
vec3 albedo=diffuseColor.rgb;
vec3 ink=albedo;
// The dusk tint is also the clock: 0 by day and indoors, 1 once it is dark.
float night=clamp((diffuse.b-diffuse.r)*2.64,0.,1.);

// Distance to the edges of a box, in metres.
vec4 arris=vec4(9.);
vec3 across=vec3(0.),along=vec3(0.);
bool print_=false;
#ifdef USE_MAP
  vec3 spanX=dFdx(vViewPosition),spanY=dFdy(vViewPosition);
  vec3 gram=vec3(dot(spanX,spanX),dot(spanX,spanY),dot(spanY,spanY));
  float area=max(gram.x*gram.z-gram.y*gram.y,1e-20);
  #define climb(q) (((gram.z*dFdx(q)-gram.y*dFdy(q))*spanX+(gram.x*dFdy(q)-gram.y*dFdx(q))*spanY)/-area)
  vec2 sheet=vec2(vMapUv.x,1.-vMapUv.y)*4096.;
  vec2 local=(sheet-4034.5)/27.;
  vec3 du=climb(local.x),dv=climb(local.y);
  vec2 soft=vec2(length(vec2(dFdx(sheet.x),dFdy(sheet.x))),length(vec2(dFdx(sheet.y),dFdy(sheet.y))));
  print_=length(du)>.02;
  if(local.x>-.03&&local.x<1.03&&local.y>-.03&&local.y<1.03){
    float lu=length(du),lv=length(dv);
    if(lu>1e-5&&lv>1e-5){
      across=du/lu;along=-dv/lv;
      arris=vec4(local.x/lu,(1.-local.x)/lu,(1.-local.y)/lv,local.y/lv);
    }
  }
#endif
vec2 span=vec2(arris.x+arris.y,arris.z+arris.w);
float rim=1.-smoothstep(.0,1.1,weather.z+wash-.72);

if(type>21.5&&type<22.5){
  #ifdef USE_MAP
    vec3 tint=diffuse*vColor.rgb;
    float metres=1./(27.*length(du));
    soft=soft*vec2(metres,.01875)+1e-4;
    // Far away a window is a few texels, and the drawn tile filters them.
    // Performance changes over as soon as the tile is as sharp as the screen.
    vec2 swap=street.x>.5?vec2(.3,.62):vec2(.05,.09);
    float distant=smoothstep(swap.x,swap.y,max(soft.x,soft.y));
    albedo*=.8;
    if(distant<1.){
      Front near=front(coord,sheet,metres,facing,stain,tint,metresAway,night,soft);
      albedo=mix(near.paint,albedo,distant);
      totalEmissiveRadiance+=near.glow*(1.-distant);
      bend=near.bend*(1.-distant);
      mirror=near.mirror*(1.-distant);
    }
    float lit=smoothstep(.36,.6,sampledDiffuseColor.r)*smoothstep(.3,.6,1.-sampledDiffuseColor.b/max(sampledDiffuseColor.r,.01));
    totalEmissiveRadiance+=sampledDiffuseColor.rgb*lit*distant*street.z*mix(.3,1.,night);
  #endif
}else if(type>18.5&&type<19.5){
  #ifdef USE_MAP
    vec2 each=1./(27.*vec2(length(du),length(dv)));
    Front near=store(coord,sheet,each,stain,night,soft*each+1e-4);
    albedo=near.paint*diffuse;
    totalEmissiveRadiance+=near.glow;
    bend=near.bend;
    mirror=near.mirror;
  #endif
}else if(type>2.5&&type<3.5){
  totalEmissiveRadiance+=albedo*1.95;
}else if(type>5.5&&type<7.5){
  albedo*=.84+.22*stain.x;
}else if(type>7.5&&type<8.5){
  float blink=smoothstep(.55,.84,sin(gusts*5.11+coord.x*.17));
  totalEmissiveRadiance+=vec3(3.2,.9,.09)*blink;
}else if(type>17.5&&type<18.5){
  if(vViewPosition.z>78.)discard;
}else if(type>15.5&&type<17.5) {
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
  albedo*=vec3(1.,.959,.913)*(.98+.19*(stain.x-.5)+.172*twill-.37*motif);
}else if(type>13.5&&type<15.5){
  vec4 snow=wall(${layer('snow')},coord,vec2(.373));
  float powder=.72*sqrt(light(snow));
  float patchiness=smoothstep(.71,.828,powder+.12*(stain.x-.5)+.02);
  albedo=mix(albedo*vec3(.62,.85,.92),vec3(.59,.66,.72),patchiness);
  bend=(snow.xy*2.-1.)*.7;
}else if(type>11.5&&type<13.5){
  // On the roof one continuous field covers adjoining courses of
  // shingles. The lower, windward slopes retain less powder.
  vec4 snow=wall(${layer('snow')},coord,vec2(.297));
  float powder=.72*sqrt(light(snow));
  float drift=.72+.16*(stain.x-.5);
  float cover=smoothstep(.57,.633,.63*drift+.37*powder-(type>12.5?.046:0.)-.1);
  float board=light(wall(${layer('planks')},coord,vec2(.23)))*.49;
  albedo=mix(vec3(.103,.058,.033)*(.13+board*1.77),albedo*clamp(1.+(powder-.72)*2.1,.48,1.18),cover);
  bend=(snow.xy*2.-1.)*cover;
}else{
  // Pigment tells a plank from a painted sheet where the builder did not say.
  float high=max(ink.r,max(ink.g,ink.b)),low=min(ink.r,min(ink.g,ink.b));
  float vivid=(high-low)/max(high,.004);
  bool loose=type<.5||(type>4.5&&type<5.5)||type>31.5;
  bool printed=loose&&print_&&arris.x>8.5;
  float id=${layer('plaster')};
  vec2 scale=vec2(.5);
  float depth=.75,shade=.62,hue=0.,drips=.55,crumble=.5;
  bool metal=false,timber=false,polished=false;
  if(loose){
    float ochre=(ink.g-ink.b)/max(ink.r-ink.b,.004);
    if(vivid>.7&&ink.r>ink.g&&ink.g>=ink.b&&ochre>.2&&ochre<.62&&high<.5)timber=true;
    else if(vivid>.62||high<.05)metal=true;
    else if(type<.5){id=${layer('concrete')};shade=.8;}
  }
  if(type>8.5&&type<9.5)timber=true;
  if((type>1.5&&type<2.5)||(type>27.5&&type<28.5))metal=true;
  if(timber){
    id=${layer('oak')};scale=span.x>span.y*1.5?vec2(.41,.93):vec2(.93,.41);
    shade=.9;hue=.5;drips=.2;crumble=.35;
    if(span.x>span.y*1.5)scale=scale.yx*vec2(.62,1.4);
  }else if(metal){
    id=${layer('enamel')};scale=vec2(.71);shade=.9;depth=.5;drips=.75;crumble=1.;
    if(type>1.5&&type<2.5){id=${layer('rust')};scale=vec2(.455);shade=.34;}
  }else if(type>.5&&type<1.5){
    id=${layer('brick')};scale=vec2(.25);shade=1.;depth=1.3;
  }else if(type>9.5&&type<11.5){
    id=${layer('planks')};scale=vec2(.36);shade=1.35;depth=1.;hue=.8;
  }else if(type>3.5&&type<4.5){
    id=${layer('concrete')};shade=1.5;
  }else if(type>22.5&&type<24.5){
    // Painted render on the older walls, float-finished concrete panels on the new.
    id=type<23.5?${layer('concrete')}:${layer('plaster')};scale=vec2(type<23.5?.36:.42);
    shade=type<23.5?.55:.9;depth=1.;drips=1.;hue=.4;
  }else if(type>24.5&&type<25.5){
    id=${layer('marble')};scale=vec2(.52);shade=.55;depth=0.;polished=true;drips=.85;crumble=.25;
    // Slabs, each cut from another part of the block.
    vec2 slab=vec2(1.22,.81),cell=floor(coord/slab),q=fract(coord/slab)*slab;
    vec2 gap=min(q,slab-q);
    float joint=1.-smoothstep(.004,.004+max(.004,grain),min(gap.x,gap.y));
    float tilt=hash(cell);
    ink*=(.9+.17*tilt)*(1.-.62*joint*(1.-smoothstep(.02,.09,grain)));
    coord+=cell*vec2(3.71,1.93);
    bend+=(vec2(tilt,hash(cell+7.))-.5)*.05;
  }else if(type>25.5&&type<26.5){
    id=${layer('terrazzo')};scale=vec2(1.15);shade=.75;depth=.2;polished=true;drips=.4;
  }else if(type>26.5&&type<27.5){
    id=${layer('tiles')};scale=vec2(.787);shade=.9;depth=1.1;polished=true;drips=.7;
  }else if(type>28.5&&type<29.5){
    id=${layer('concrete')};scale=vec2(.41);shade=1.05;depth=1.2;drips=1.;hue=.8;
  }else if(type>29.5&&type<30.5){
    id=${layer('aggregate')};scale=vec2(.62);shade=.72;depth=1.3;drips=1.;
  }
  vec4 skin=wall(id,coord,scale);
  float bright=light(skin);
  float sharp=1.-smoothstep(16.,70.,metresAway);
  pit=1.+(bright-1.)*shade;
  if(!printed||metal||type>.5&&type<4.5)bend+=(skin.xy*2.-1.)*depth*sharp;
  albedo=ink*pit;
  albedo*=1.+hue*(skin.w-.5)*vec3(1.,.1,-1.1);
  if(id==${layer('brick')}){
    vec3 fired=mix(vec3(.33,.27,.21),vec3(.37,.125,.07),smoothstep(.44,.56,skin.w));
    albedo=ink*fired*(.35+.95*bright);
  }
  if(type>3.5&&type<4.5)albedo*=vec3(.38,.41,.42)*pit;

  // Slow stains break up the tile of the photograph.
  float slow=stain.x-.5;
  albedo*=1.+slow*(printed?.12:polished?.2:.3)*vec3(1.,.97,.9);

  // Arris: rounded where it has been handled, broken where it has been hit.
  float breadth=min(span.x,span.y);
  float nearest=min(min(arris.x,arris.y),min(arris.z,arris.w));
  float visible=1.-smoothstep(.004,.03,grain);
  if(breadth<200.&&visible>.0){
    float r=clamp(breadth*.16,.003,breadth>2.?.035:.016);
    vec4 near4=1.-smoothstep(vec4(0.),vec4(max(r,grain*1.4)),arris);
    bevel+=(across*(near4.y-near4.x)+along*(near4.w-near4.z))*.85*visible;
    float bite=(metal?.012:.05)*crumble*clamp(breadth*2.,.12,1.);
    float lost=smoothstep(.0,.22,(chip-.6)-nearest/bite*.22)*visible;
    float rub=(1.-smoothstep(0.,r*2.4,nearest))*smoothstep(.35,.75,chip+.18*bright)*visible;
    if(metal){
      worn=max(lost,.0);
      albedo=mix(albedo,vec3(.17,.062,.026)*(.5+.6*bright),worn*.85);
    }else if(timber)albedo=mix(albedo,ink*1.5+.03,rub*.45);
    else{
      albedo=mix(albedo,mix(ink*.7,vec3(.3,.28,.25),.55)*(.55+.5*bright),lost*.75);
      albedo*=1.+.16*rub;
      bend+=lost*(skin.xy*2.-1.)*1.5;
    }
  }
  if(metal&&!printed){
    // Scratches in the sheet, and rust that starts in them and runs.
    float ox=type<2.5&&type>1.5?smoothstep(.52,.72,skin.w+.5*(chip-.5)):smoothstep(.1,.7,skin.w);
    worn=max(worn,ox*.7);
    albedo=mix(albedo,vec3(.155,.056,.024)*(.45+.6*bright),ox*(type<2.5&&type>1.5?.62:.8));
    mirror=(1.-worn)*.75;
  }
  if(polished)mirror=mix(.85,.25,smoothstep(.1,.6,skin.w));

  if(type>22.5&&type<24.5&&upright){
    if(type<23.5&&span.x>5.&&span.y>5.){
      // Storey-high panels. The leaks between them were painted over with bitumen.
      vec2 unit=vec2(4.21,3.06),cell=floor(arris.xz/unit);
      vec2 gap=abs(fract(arris.xz/unit+.5)-.5)*unit;
      float seam=min(gap.x,gap.y);
      float aa=.004+grain;
      albedo*=.92+.16*hash(cell+floor(span.x*3.));
      float smear=(1.-smoothstep(.03,.036+aa,seam-.05*(chip-.45)))*step(.4,hash(cell*1.7+floor(span.y)));
      albedo=mix(albedo,vec3(.034,.032,.03)*bright,smear*.82);
      albedo*=1.-.6*(1.-smoothstep(.006,.006+aa,seam))*(1.-smoothstep(.02,.12,grain));
    }else if(type>23.5){
      float loss=stain.x*.75+chip*.38+.1*(1.-smoothstep(0.,2.,weather.z));
      float gone=smoothstep(.72,.73+grain*.3,loss);
      if(gone>0.){
        vec4 bare=wall(${layer('ruin')},coord,vec2(.54));
        vec3 brick=mix(vec3(.3,.25,.19),vec3(.32,.13,.075),smoothstep(.45,.6,bare.w))*(.25+.8*light(bare));
        albedo=mix(albedo,brick*(.4+.6*max(ink.r,ink.g)/max(ink.r,.05)),gone)*(1.-.45*gone*(1.-smoothstep(.73,.77,loss)));
        bend=mix(bend,(bare.xy*2.-1.)*1.3*sharp,gone);
      }
    }
  }

  if(upright){
    // Rain brings soot down from the top edge, and splashes mud from the foot.
    float drop=arris.w<8.5&&span.y>.35?arris.w:9.;
    float reach=clamp(span.y*.8,.3,2.7);
    if(span.y>6.&&span.y<200.&&drop>reach){drop=3.06-mod(arris.z,3.06);reach=2.9;drips*=.55;}
    if(drop<reach&&drips>.0)
      hang=wall(${layer('weather')},vec2(coord.x*.27,1.-drop/reach),vec2(1.)).z;
    albedo*=1.-hang*drips*(metal?.42:.5)*vec3(.86,.93,1.);
    if(metal)albedo+=hang*hang*worn*vec3(.05,.016,.004);
  }
  if(type>22.5&&type<30.5){
    if(upright&&weather.z<1.6){
      float damp=wall(${layer('weather')},vec2(coord.x*.21,weather.z*.6),vec2(1.)).w*(1.-smoothstep(1.1,1.6,weather.z));
      albedo*=1.-.72*damp*vec3(.9,.95,1.);
    }
    float soak=polished&&type>25.5?0.:exposed*(upright?.2+.6*hang:1.);
    albedo*=1.-.42*soak;
    mirror=max(mirror,soak*(upright?.35:.9));
  }
  if(type>19.5&&type<20.5)albedo*=1.02;
}
diffuseColor.rgb=albedo*(1.-.33*rim);
// Amber windows and lit signs retain a trace of light across the blackout.
bool painted=type<18.5||type>19.5&&type<21.5;
if(painted){
  float windowLamp = smoothstep(.34,.72,albedo.r) * smoothstep(.09,.37,albedo.r-albedo.b);
  totalEmissiveRadiance+=albedo*windowLamp*.3;
}
// The dusk tint removes most of the red, so the test above finds no lamp
// after dark. Judge the paint itself.
if(night>0.){
  vec3 own=albedo/max(diffuse,vec3(.01));
  // The nearest street lamp, 33 m apart along the kerb, washes the ground floor.
  vec2 axis=abs(mod(place+50.,100.)-50.);
  float along=mod(max(axis.x,axis.y),33.3333)-16.6667;
  float near=(1.-smoothstep(13.5,17.,min(axis.x,axis.y)))*step(max(abs(place.x),abs(place.y)),406.);
  vec3 lit=vec3(1.,.47,.15)*.4*near*exp(-along*along*.02-max(0.,weather.z-2.4)*.36);
  #ifdef USE_MAP
    vec3 paint=sampledDiffuseColor.rgb;
    float inked=max(paint.r,max(paint.g,paint.b));
    if(painted)totalEmissiveRadiance+=paint*night*1.1*smoothstep(.7,.95,paint.r)*smoothstep(.42,.56,1.-paint.b/max(paint.r,.01));
    if(type>19.5&&type<20.5)lit+=1.2*smoothstep(.06,.3,inked);
  #endif
  if(type>20.5&&type<21.5)lit+=vec3(1.,.86,.7)*.5*smoothstep(2.7,3.4,weather.z)*mix(1.,.45,smoothstep(3.,75.,weather.z));
  totalEmissiveRadiance+=own*lit*night;
}
`

const relief = /* glsl */ `
#include <normal_fragment_maps>
{
  // The photograph's axes follow the world, like its coordinates.
  vec3 right=upright?(abs(facing.x)>abs(facing.z)?vec3(0.,0.,1.):vec3(1.,0.,0.)):vec3(1.,0.,0.);
  vec3 up=upright?vec3(0.,1.,0.):vec3(0.,0.,1.);
  vec3 tilted=normalize(facing+right*bend.x+up*bend.y);
  normal=normalize((viewMatrix*vec4(tilted,0.)).xyz+bevel);
  facing=inverseTransformDirection(normal,viewMatrix);
}
`

const sheen = /* glsl */ `
if(mirror>.01){
  vec3 toEye=normalize(cameraPosition-vec3(place.x,weather.z,place.y));
  vec3 ray=reflect(-toEye,facing);
  float grazing=pow(1.-clamp(dot(facing,toEye),0.,1.),4.);
  // A ribbon of cable seen edge-on would flash the whole sky.
  float turned=abs(dot(normalize(vNormal),normalize(vViewPosition)));
  outgoingLight+=mirrored(ray)*mirror*(.035+.5*grazing)*smoothstep(.02,.1,turned);
}
#include <opaque_fragment>
`

/** The one material of the streets. `atlas` holds print, signs and leaves. */
export function makeWeatheredMaterial(atlas?: T.Texture) {
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    map: atlas ?? null,
    alphaTest: atlas ? 0.45 : 0,
    alphaToCoverage: true,
  })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { gusts, street, walls })
    shader.vertexShader =
      `
      attribute float finish;
      uniform float gusts;
      varying vec4 weather;
      varying vec2 place;
      varying vec3 aim;
      flat varying float tone;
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
      // Unnormalised, so both triangles of a window share one perspective.
      vec3 look=p-cameraPosition;
      aim=vec3(dot(look,vec3(normal.z,0.,-normal.x)),look.y,-dot(look,normal));
      tone=floor(color.g*640.)+61.*floor(dot(p,normal)*.5+.31);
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
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_pars_begin>', '#include <lights_pars_begin>\n' + fragment)
      .replace('#include <color_fragment>', pigments)
      .replace('#include <normal_fragment_maps>', relief)
      .replace('#include <opaque_fragment>', sheen)
  }
  return mat
}
