import * as T from 'three'
import { gloss } from '../../gloss.ts'
import { minerals } from './minerals.ts'
import { litterTile, meadowTile, photographs, rockface, rubbleTile } from './rockface.ts'
import { passMask } from '../../../carpati/terrain/shore.ts'
import { tunnel, arch, passLength } from '../../../carpati/terrain.ts'

// Reuse the city's physical asphalt, normal and micrograin. These are shared
// references, including the changing sky, lamp and weather values.
export function palette(scene: T.Scene) {
  const ground = scene.getObjectByName('Wet asphalt & pavement') as
    T.Mesh<T.BufferGeometry, T.ShaderMaterial> | undefined
  const u = ground?.material.uniforms
  const common = {
    ...photographs(),
    schistMap: { value: minerals() },
    pathShade: { value: null as T.Texture | null },
    shade: { value: null as T.Texture | null },
    lightSource: u?.solarDir ?? { value: new T.Vector3(0.2, 0.8, 0.5) },
    rough: u?.grain ?? { value: null },
    bed: u?.asphalt ?? { value: null },
    relief: u?.asphaltBump ?? { value: null },
    haze: u?.dusk ?? { value: 0 },
    weather: u?.wet ?? { value: 0 },
    clock: u?.time ?? { value: 0 },
    vehicle: u?.car ?? { value: new T.Vector3() },
    beams: u?.lights ?? { value: new T.Vector2() },
    lampOn: u?.lamps ?? { value: new T.Vector2() },
  }
  function paint(name: string, fragment: string, light = '', grain = false, mirror = '') {
    const m = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: grain })
    m.customProgramCacheKey = () => name
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, common)
      const v = 'varying vec3 vLand, vStone; varying vec2 vRoad;\n'
      shader.vertexShader =
        v +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n vLand=position;vStone=normal;vRoad=uv;\n#ifdef USE_INSTANCING\n vLand=(instanceMatrix*vec4(position,1.)).xyz;vStone=normalize(mat3(instanceMatrix)*normal);\n#endif\n'
        )
      shader.fragmentShader =
        v +
        fields +
        rockface +
        shader.fragmentShader
          .replace('#include <color_fragment>', '#include <color_fragment>\n' + fragment)
          .replace(
            '#include <normal_fragment_begin>',
            '#include <normal_fragment_begin>\n' +
              (fragment === stone ? '' : 'normal=normalize(normal+mat3(viewMatrix)*reliefNormal);')
          )
          .replace(
            '#include <opaque_fragment>',
            light + '\n#include <opaque_fragment>' + (mirror && gloss(mirror))
          )
    }
    m.name = name
    return m
  }
  return {
    land: paint('Mica and juniper', terrain),
    mica: paint('Șisturi', cutStone, '', true),
    road: paint('DN 7C', tarmac, headlamps, false, 'mirror'),
    horizon: paint('Creasta din zare', ridges),
    stone: paint('Porphyry and steel', stone, '', true),
    paving: paint('Dală de beton / refugiu', paving, headlamps, true),
    common,
  }
}
export type Palette = ReturnType<typeof palette>
const fields = `
${passMask}
uniform sampler2D rough,bed,relief,shade,schistMap,pathShade;
uniform float haze,weather,clock;
uniform vec3 vehicle;
uniform vec2 beams,lampOn;
// Gap between the two nearest plates of a cracked crust.
float plates(vec2 p){
 vec2 i=floor(p),f=fract(p);float a=9.,b=9.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 g=vec2(float(x),float(y)),c=i+g;
  vec2 o=.12+.76*fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5453);
  vec2 r=g+o-f;float d=dot(r,r);
  if(d<a){b=a;a=d;}else if(d<b)b=d;
 }
 return sqrt(b)-sqrt(a);
}
float lineWidth(float t, float s){float w=max(.012,min(.45,fwidth(t)*.67));return 1.-smoothstep(s-w,s+w,abs(t));}
float field(vec2 p){return texture2D(rough,p/512.).g;}
float pathDistance(vec2 p,vec2 a,vec2 b){
 vec2 e=b-a,v=p-a;
 return length(v-e*clamp(dot(v,e)/dot(e,e),0.,1.));
}
`
const stone = `
 vec2 cut=vLand.xz+vLand.y*vec2(.52,-1.03);
 float frost=field(cut*.47);
 float fleck=texture2D(bed,cut*.23).r;
 float patching=field(cut*.167+vec2(frost*.38,.76))*field(cut*.327);
 float concrete=smoothstep(.71,.74,patching);
 diffuseColor.rgb*=(.73+.16*frost+.51*fleck)*(1.-concrete*.268);
`
// The yard is a single receiver. Coplanar strips for the expansion joints
// broke into dots in a grazing view and could write an incorrect shadow.
const paving = `
 vec2 p=vLand.xz, st=vRoad;
 vec2 m=vec2(dot(p,vec2(.86,.51)),dot(p,vec2(-.51,.86)));
 vec3 grit=texture2D(bed,m*.23).rgb;
 vec3 chip=texture2D(bed,p*.571).rgb;
 vec2 n=texture2D(relief,m*.23).rg-.5;
 float nearField=1.-smoothstep(12.,56.,distance(cameraPosition,vLand));
 float fine=field(p*4.85);
 float waterSpot=field(p*.433+fine*.117);
 float pore=field(m*1.583+.26*waterSpot);
 float years=field(m*.143+.15*grit.y);
 float chipMask=smoothstep(.57,.74,.57*pore+.35*fine+.21*waterSpot);
 vec2 size=vec2(4.95,6.17);
 vec2 cell=floor(st/size);
 vec2 joint=(fract(st/size-.5)-.5)*size;
 vec2 edge=abs(joint)+(.5-pore)*.034+(.5-fine)*.013;
 vec2 aa=clamp(.65*fwidth(st),vec2(.004),vec2(.19));
 vec2 groove=1.-smoothstep(vec2(.019)-aa,vec2(.019)+aa,edge);
 float slab=step(-128.,st.x);
 float seam=max(groove.x,groove.y)*nearField*slab;
 float lip=1.-smoothstep(.007,.16,min(edge.x,edge.y));
 float lotTone=fract(52.982*.01+dot(mod(cell,31.),vec2(.29851,.6292)));
 float efflorescence=smoothstep(.49,.74,.7*years+.3*pore);
 float dark=smoothstep(.49,.64,waterSpot*.69+years*.24+pore*.15);
 vec3 base=diffuseColor.rgb*(vec3(.62,.63,.66)+grit*.89+chip*.41)*(.82+.21*years+.13*lotTone);
 base*=1.-.24*dark-.11*lip*slab-.31*seam-.36*chipMask*lip*slab*nearField;
 base+=efflorescence*vec3(.034,.026,.014);
 float x=abs(st.x);
 float bay=abs(mod(x-3.2+1.8,3.6)-1.8);
 float bayLine=1.-smoothstep(.052-aa.x,.052+aa.x,bay);
 float parking=step(2.98,x)*step(x,25.)*step(4.6,st.y)*step(st.y,9.58);
 float flakes=clamp(.49+.64*grit.r+fine*.44-.78*chipMask,0.,1.);
 float ink=bayLine*parking*flakes*nearField;
 float rim=exp(-abs(bay-.93)*5.5);
 float track=parking*rim*(.28*pore+.14*waterSpot);
 vec2 oil=vec2((bay-1.8)*1.58,st.y-8.373);
 float spots=1.-smoothstep(.27,.96,length(oil)+.53*(fine-.5)+1.08*(pore-.54));
 base*=1.-(.4*track+.64*spots*parking*waterSpot)*(1.+weather*.24);
 diffuseColor.rgb=mix(base,vec3(.692,.655,.531),ink*.73)*(1.-weather*(.086+.22*dark));
 vec3 reliefNormal=vec3(n.x,.0,n.y)*(.063+.15*nearField);
 reliefNormal.xz+=sign(joint)*groove*nearField*.174;
`
const cutStone = `
 vec3 n=normalize(vStone);
 if(!gl_FrontFacing)n=-n;
 float rng=distance(cameraPosition,vLand);
 vec3 reliefNormal;
 float cover;
 vec3 rock=bare(vLand,n,rng,reliefNormal);
 float soil=smoothstep(.1,.3,shine(diffuseColor.rgb));
 float high=smoothstep(170.,300.,vLand.y);
 rock=overgrown(rock,vLand,n,reliefNormal,1.-.8*high,cover);
 reliefNormal*=1.-.6*cover;
 float snow=smoothstep(330.,372.,vLand.y+14.*field(vLand.xz*.4))*smoothstep(.3,.8,n.y);
 diffuseColor.rgb=mix(rock*(.55+.6*soil),vec3(.632,.686,.718),snow*.78);
`
const terrain = `
 if (min(vLand.x,vLand.z)> -2480. && max(vLand.x,vLand.z)<=-610. && !inRange(vLand.xz)) discard;
 vec2 p=vLand.xz;
 float h=vLand.y;
 vec3 n=normalize(vStone);
 float rng=length(cameraPosition-vLand);
 float close=1.-smoothstep(70.,240.,rng);
 mat2 turn=mat2(.816,.578,-.578,.816);
 float b=field(turn*p*.029),a=field(turn*p*.119+b*.7),w=field(turn*p*.638+vec2(b,a));
 float elevation=h+19.*(b-.52)+13.*(a-.5)+3.6*(w-.5);
 float trees=1.-smoothstep(127.,220.,elevation);
 float steep=1.-abs(n.y);
 // Grass keeps to the ledges: the bed of the stone decides, not a contour.
 float ledge=field(vec2(p.x*.31+p.y*.27,h*.62+p.x*.12));
 float cliff=smoothstep(.17,.42,steep+.2*(a-.5)+.26*(ledge-.5)+.14*(w-.5)+.07*(1.-trees));
 float scree=smoothstep(262.,350.,elevation);
 vec3 reliefNormal=vec3(0.);
 vec3 c=vec3(0.);
 if(cliff<.99){
  // Two sizes of the same sward, so that no square repeats down a slope.
  vec3 sward=texture2D(turfMap,p*${meadowTile}).rgb;
  float weave=shine(texture2D(turfMap,turn*p*.071).rgb)*4.1;
  float dry=clamp(.08+.36*smoothstep(90.,250.,elevation)+.8*(a-.5)+.6*(b-.45),0.,1.);
  vec3 tint=mix(mix(vec3(.17,.33,.22),vec3(.29,.45,.3),w),vec3(.56,.62,.72),dry);
  c=sward*tint*(.32+.68*weave)*(.74+.34*a);
  // Tussocks and cattle tracks catch the light on the open slope.
  vec2 hump=texture2D(rubbleRelief,turn*p*.083).xy*2.-1.;
  reliefNormal+=offFace(hump,1)*.55;
  c*=1.+.5*hump.x*smoothstep(20.,90.,rng);
  // Needles, leaves and moss under the trees.
  float floorOf=clamp(texture2D(shade,(-p-610.)/1870.).r*2.6,0.,1.)*trees;
  floorOf=smoothstep(.25,.75,floorOf+.5*(w-.5));
  if(floorOf>.01){
   vec3 leaves=texture2D(litterMap,p*${litterTile}).rgb*vec3(.5,.52,.5);
   vec3 pads=texture2D(mossMap,p*.41).rgb*vec3(.42,.66,.16);
   c=mix(c,mix(leaves,pads,smoothstep(.5,.68,w)*.7),floorOf*close*.9+floorOf*.0);
   c*=1.-.35*floorOf*(1.-close);
  }
  // Frost breaks the high ground into stones between the tussocks.
  float moraine=abs(length((p+vec2(1826.,1717.))*vec2(.64,1.))-64.);
  float gravel=(1.-smoothstep(2.,21.,moraine))*(1.-smoothstep(235.,244.,h));
  float stones=clamp(max(gravel*.8,scree*.85)+.9*smoothstep(.62,.8,b+.35*(w-.5))*smoothstep(150.,240.,elevation),0.,1.);
  if(stones>.01){
   vec3 chips=texture2D(rubbleMap,p*${rubbleTile}).rgb;
   vec3 talus=mix(vec3(shine(chips)),chips,.18)*vec3(.7,.72,.72)*(.7+.6*w);
   c=mix(c,talus,smoothstep(.2,.6,stones+.4*(w-.5)));
   reliefNormal+=offFace(texture2D(rubbleRelief,p*${rubbleTile}).xy*2.-1.,1)*.5*stones*close;
  }
 }
 if(cliff>.01){
  vec3 rough;float cover;
  vec3 rock=bare(vLand,n,rng,rough);
  rock=overgrown(rock,vLand,n,rough,(1.-.75*smoothstep(180.,300.,h))*.95,cover);
  rock*=.86+.4*(b-.4);
  // The stone breaks through the turf where it stands proudest.
  float bite=smoothstep(.32,.68,cliff+.34*(rough.x+rough.z)*close+.3*(shine(rock)*7.-.5)*close);
  c=mix(c,rock,bite);
  reliefNormal=mix(reliefNormal,rough*(1.-.55*cover),bite);
 }
 float shelf=smoothstep(.3,.85,abs(n.y)+reliefNormal.y*.3);
 float firn=smoothstep(338.,392.,elevation+42.*(b-.49)+30.*(ledge-.5)+22.*(w-.51))*shelf;
 c=mix(c,vec3(.72,.75,.77)*(.8+.2*w),smoothstep(.45,.75,firn));
 c*=1.-texture2D(shade,(-p-610.)/1870.).r*.8;
 if(abs(p.x+1785.)<63.&&abs(p.y+1798.)<63.){
   c*=1.-texture2D(pathShade,(p+vec2(1849.,1862.))/128.).r*.86;
 }
 float trail=1000.;
 if(abs(p.x+1785.)<39.&&abs(p.y+1798.)<49.){
   trail=min(pathDistance(-p,vec2(1774.,1821.),vec2(1778.,1802.)),pathDistance(-p,vec2(1778.,1802.),vec2(1793.,1786.)));
   trail=min(trail,pathDistance(-p,vec2(1793.,1786.),vec2(1792.,1779.)));
 }
 if(abs(p.x+1114.)<56.&&abs(p.y+2220.)<44.){
   trail=min(pathDistance(-p,vec2(1148.,2224.),vec2(1119.,2229.)),pathDistance(-p,vec2(1119.,2229.),vec2(1088.,2215.)));
 }
 float earth=1.-smoothstep(.77,1.42,trail+.77*(w-.58)+.21*a);
 if(earth>.01){vec3 dust=texture2D(rubbleMap,p*.7).rgb;c=mix(c,mix(vec3(shine(dust)),dust,.4)*vec3(.62,.57,.5),earth*.82);}
 diffuseColor.rgb=c;
`
/** The divide across the valley: forest skirts, pale grass and grey crests.
 * It is always far away, so two broad reads do. */
const ridges = `
 vec3 n=normalize(vStone);
 if(!gl_FrontFacing)n=-n;
 vec2 p=vLand.xz;
 float h=vLand.y;
 float b=field(p*.0047+h*.002),a=field(p*.021+vec2(b,h*.011)),w=field(p*.083+vec2(a,h*.05));
 vec3 m=abs(n);
 vec2 q=m.x>m.z?vec2(p.y,h*1.3):vec2(p.x,h*1.3);
 vec4 fold=texture2D(cragMap,q*.0071);
 vec2 tilt=texture2D(cragRelief,q*.0071).xy*2.-1.;
 vec3 reliefNormal=(m.x>m.z?vec3(0.,tilt.y,tilt.x):vec3(tilt,0.))*.85;
 float top=h+70.*(b-.5)+38.*(a-.5)+16.*(w-.5);
 float bareness=smoothstep(.3,.62,1.-n.y+.3*(a-.5)+.25*(w-.5)+.35*smoothstep(210.,380.,top)-.1);
 vec3 grass=mix(vec3(.058,.076,.027),vec3(.17,.15,.066),clamp(a+.4*(w-.5),0.,1.));
 vec3 rock=vec3(shine(fold.rgb))*vec3(.92,1.,1.03)*(.62+.7*w);
 vec3 c=mix(grass,rock,bareness);
 float wood=(1.-smoothstep(120.,205.,top))*(1.-.6*bareness);
 c=mix(c,vec3(.018,.032,.016)*(.6+w),wood*smoothstep(.3,.5,w+.3*a));
 // Last winter's snow lies on in the north gullies only.
 float gully=smoothstep(.62,.76,field(vec2(dot(p,vec2(.7,-.7))*.052,h*.006)))*smoothstep(400.,520.,top);
 diffuseColor.rgb=mix(c,vec3(.42,.45,.48),gully*.55);
`
const tarmac = `
 vec2 t=vRoad;
 float q=abs(t.x),s=t.y;
 vec2 p=vLand.xz;
 float v=length(cameraPosition-vLand);
 float close=1.-smoothstep(28.,85.,v);
 float deck=max(1.-smoothstep(184.,223.,min(s,${passLength.toFixed(3)}-s)),step(${arch.start.toFixed(3)},s)*(1.-step(${arch.end.toFixed(3)},s)));
 float tunnel=smoothstep(${(tunnel.start - 8).toFixed(3)},${(tunnel.start + 17).toFixed(3)},s)*(1.-smoothstep(${(tunnel.end - 17).toFixed(3)},${(tunnel.end + 8).toFixed(3)},s));
 float open=1.-tunnel;
 vec2 coords=p*.186;
 vec3 grit=texture2D(bed,coords).rgb;
 vec3 fine=texture2D(bed,p*.71).rgb;
 vec2 n=texture2D(relief,coords).rg-.5;
 float broad=field(p*.047),patina=field(p*.19),silt=field(p*1.52);
 // Where the crossfall and the wheels leave the water after rain.
 float ruts=exp(-pow((q-1.75)*2.1,2.))+exp(-pow((q-3.75)*2.1,2.));
 float gutter=smoothstep(4.7,5.5,q)*(1.-smoothstep(5.7,6.5,q));
 float hollow=broad*.55+patina*.3+silt*.08+.13*ruts+.15*gutter;
 float level=.665-.1*weather;
 float puddle=smoothstep(level,level+.03,hollow)*open*(1.-deck*.6);
 float damp=max(.42+.58*smoothstep(level-.2,level+.01,hollow),weather*.8)*open;
 // Aggregate, polished in the wheel tracks and dusted between them.
 vec3 tar=(grit*.25+fine*.11*close+.012)*vec3(.94,.97,1.);
 tar*=.45+.2*patina-.08*ruts+.14*(silt-.5)+.14*(broad-.5);
 // Squares cut out and filled by the road crew, sealed with bitumen.
 vec2 bay=vec2(t.x/2.9+2.,s/7.3);
 vec2 slot=floor(bay),in0=fract(bay)-.5;
 float job=fract(sin(dot(slot,vec2(41.3,289.1)))*4373.7);
 vec2 size0=vec2(.3+.18*fract(job*17.),.16+.3*fract(job*31.));
 vec2 out0=(abs(in0)-size0)*vec2(2.9,7.3)+.11*(silt-.5)+.3*(patina-.5);
 float rim=max(out0.x,out0.y),aa=max(.012,fwidth(rim));
 float mended=step(job,.11)*step(q,5.8)*open*(1.-deck);
 float inside=(1.-smoothstep(-aa,aa,rim))*mended;
 tar=mix(tar,tar*.45+vec3(.012,.0125,.013)+fine*.05,inside*.7);
 tar*=1.-.5*mended*(.35+.65*smoothstep(.4,.6,silt))*(1.-smoothstep(.02,.02+aa*1.5,abs(rim)));
 // Frost opens the surface: long cracks along the lanes, a few across, and
 // nets of small plates where the outer wheel has worn it through.
 float crack=0.;
 float sight=(1.-smoothstep(34.,95.,v))*(1.-deck)*open*(1.-.8*inside);
 if(sight>.01){
  float wander=field(vec2(s*.21,t.x>0.?3.:91.))+.12*silt;
  crack=lineWidth(q-4.9+(wander-.5)*2.6,.009)*smoothstep(.45,.6,patina);
  crack=max(crack,lineWidth(q-.34+(wander-.5)*.7,.008)*smoothstep(.42,.58,broad));
  float across=mod(s+2.6*field(vec2(t.x*1.3,floor(s/17.)*37.))+.3*silt,17.)-8.5;
  crack=max(crack,lineWidth(across,.01)*step(.35,fract(floor(s/17.)*.618)));
  float worn=smoothstep(.6,.74,patina*.55+broad*.3+silt*.08+.1*ruts+.14*gutter);
  if(worn>.01&&v<60.)crack=max(crack,(1.-smoothstep(.0,.07+fwidth(p.x+p.y)*3.,plates(p*6.1+vec2(1.6*silt,1.3*patina))))*worn*(1.-smoothstep(25.,60.,v)));
  crack*=sight;
 }
 tar*=1.-.6*crack;
 // The tarmac crumbles into the shoulder.
 float edge=smoothstep(5.62,5.86,q+.34*(silt-.5)+.2*(patina-.5));
 vec3 chips=texture2D(rubbleMap,p*${rubbleTile}).rgb;
 vec3 fill=mix(vec3(shine(chips)),chips,.42)*vec3(.62,.6,.57)*(.58+.6*silt);
 fill=mix(fill,vec3(.05,.042,.03),.35*smoothstep(.45,.7,patina));
 // Grass creeps in from the verge.
 float green=smoothstep(7.1,8.7,q+1.5*(silt-.5)+1.3*(patina-.5))*open*(1.-deck);
 vec3 sward=texture2D(turfMap,p*${meadowTile}).rgb;
 float alpine=smoothstep(90.,250.,vLand.y);
 fill=mix(fill,sward*mix(vec3(.2,.36,.24),vec3(.5,.55,.6),clamp(alpine*.5+patina*.4,0.,1.))*(.6+.5*silt),green);
 fill=mix(fill,grit*.3+.03,deck);
 vec3 c=mix(tar,fill,edge);
 float nose=1.-smoothstep(1.9,2.1,abs(mod(s+6.,12.)-6.));
 float core=lineWidth(t.x,.078)*max(nose,max(tunnel,deck));
 float paint=max(lineWidth(q-5.43,.092),core);
 paint*=clamp(1.02-.62*smoothstep(.5,.78,silt)-.5*smoothstep(.55,.8,patina)-.7*crack-.55*inside,0.,1.);
 paint*=1.-smoothstep(96.,273.,v);
 c=mix(c,vec3(.6,.585,.53)*(.75+.5*fine.g),paint);
 float joint=lineWidth(mod(s,12.)-6.,.028);
 c*=1.-deck*joint*.62;
 // Wet stone is darker, and a standing puddle hides the grain below it.
 c*=1.-.46*damp*(1.-.3*edge);
 c=mix(c,c*.35+vec3(.006,.007,.008),puddle);
 vec3 view=normalize(cameraPosition-vLand);
 float graze=pow(1.-clamp(view.y,0.,1.),4.);
 c+=fogColor*graze*(.05*damp+.3*puddle)*open;
 float mirror=clamp(puddle*.92+damp*(1.-puddle)*(.1+.24*graze),0.,1.)*open;
 float glow=pow(max(0.,cos(s*.469)),4.);
 c=mix(c,c*vec3(.145,.141,.15)+vec3(.053,.033,.011)*glow,tunnel);
 vec2 loose=(texture2D(rubbleRelief,p*${rubbleTile}).xy*2.-1.)*edge*(1.-.7*green)*(1.-deck);
 vec3 reliefNormal=vec3(n.x*.5+loose.x*.55,0.,n.y*.5+loose.y*.55)*(1.-puddle)*close;
 diffuseColor.rgb=c;
`
const headlamps = `
 vec2 delta=vLand.xz-vehicle.xy;vec2 lightDir=-vec2(sin(vehicle.z),cos(vehicle.z));
 float r=dot(delta,lightDir),right=dot(delta,vec2(-lightDir.y,lightDir.x)),q0=abs(right);
 float ahead=r-beams.y;
 float depth=max(.0,ahead);
 float lateral=(q0-beams.x)/(.43+depth*.219);
 float cone=exp(-lateral*lateral)*smoothstep(-.23,1.56,ahead)*exp(-depth*.103);
 float pool=smoothstep(.0,4.,ahead)*exp(-depth*.086)*exp(-q0*q0/(2.7+.054*depth*depth));

 outgoingLight+=vec3(.604,.453,.26)*(cone*.688*(right<0.?lampOn.x:lampOn.y)+pool*.17*(lampOn.x+lampOn.y))*(.63+.93*grit.r);
`
