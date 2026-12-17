import * as T from 'three'
import { minerals } from './minerals.ts'
import { passMask } from '../../../carpati/terrain/shore.ts'
import { tunnel, arch, passLength } from '../../../carpati/terrain.ts'

// Reuse the city's physical asphalt, normal and micrograin. These are shared
// references, including the changing sky, lamp and weather values.
export function palette(scene: T.Scene) {
  const ground = scene.getObjectByName('Wet asphalt & pavement') as
    | T.Mesh<T.BufferGeometry, T.ShaderMaterial>
    | undefined
  const u = ground?.material.uniforms
  const common = {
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
    lampOn: u?.lamps ?? { value: 0 },
  }
  function paint(name: string, fragment: string, light = '', grain = false) {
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
        shader.fragmentShader
          .replace('#include <color_fragment>', '#include <color_fragment>\n' + fragment)
          .replace(
            '#include <normal_fragment_begin>',
            '#include <normal_fragment_begin>\n' +
              (fragment === terrain || fragment === cutStone || fragment === paving
                ? 'normal=normalize(normal+mat3(viewMatrix)*reliefNormal);'
                : '')
          )
          .replace('#include <opaque_fragment>', light + '\n#include <opaque_fragment>')
    }
    m.name = name
    return m
  }
  return {
    land: paint('Mica and juniper', terrain),
    mica: paint('Șisturi', cutStone, '', true),
    road: paint('DN 7C', tarmac, headlamps),
    stone: paint('Porphyry and steel', stone, '', true),
    paving: paint('Dală de beton / refugiu', paving, headlamps, true),
    common,
  }
}
export type Palette = ReturnType<typeof palette>
const fields = `
${passMask}
uniform sampler2D rough,bed,relief,shade,schistMap,pathShade;
vec4 outcrop(vec3 q,vec3 n){
 vec3 w=n*n;w=w*w;
 vec2 layer=vec2(q.x*.74+.85*q.z,q.y-.19*q.x+.27*q.z);
 vec4 a=texture2D(schistMap,layer);
 vec4 b=texture2D(schistMap,q.xz*1.13+vec2(.13,.41));
 vec4 c=texture2D(schistMap,vec2(q.x*.78-q.z*.71,q.y+.12*q.x));
 return (a*w.x+b*w.y+c*w.z)/max(.01,w.x+w.y+w.z);
}
uniform float haze,weather,clock,lampOn;
uniform vec3 vehicle;
uniform vec2 beams;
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
 vec2 stratum=vec2(.73*vLand.x-.84*vLand.z,.96*vLand.y+.29*vLand.x-.17*vLand.z);
 float grain0=field(stratum*.43),stripes=field(stratum*vec2(.42,3.54)+.63*grain0);
 float erosion=field(stratum*3.23);
 vec3 grain1=texture2D(bed,stratum*.228+vec2(.32*grain0,.14*stripes)).rgb;
 float line0=smoothstep(.243,.28,stripes)*(1.-smoothstep(.275,.35,stripes));
 float seam=smoothstep(.42,.52,erosion)*(1.-smoothstep(.52,.62,erosion));
 vec4 detail=outcrop(vLand*.083,normalize(vStone));
 vec4 joint=texture2D(schistMap,stratum*.271+detail.b*.039);
 vec3 reliefNormal=vec3(detail.b-.5,.2*(joint.g-.5),detail.a-.5)*.66;
 float snow=smoothstep(316.,363.,vLand.y+14.*grain0);
 diffuseColor.rgb*=vec3(.78,.89,.97)*(.271+.18*grain0+.18*stripes+.07*erosion+.114*line0-.137*seam+grain1*.4+.62*detail.r+.51*joint.g);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.632,.686,.718),snow*.78);
`
const terrain = `
 if (min(vLand.x,vLand.z)> -2480. && max(vLand.x,vLand.z)<=-610. && !inRange(vLand.xz)) discard;
 vec2 p=vLand.xz;
 float h=vLand.y;
 vec3 n=normalize(vStone);
 float rng=length(cameraPosition-vLand);
 float m=1.-smoothstep(80.,290.,rng);
 // Lay minerals on a continuous, warped fault plane. Sampling the
 // horizontal grid alone stretches out the stone in near-vertical cuts.
 mat2 turn=mat2(.816,.578,-.578,.816);
 vec2 run=vec2(p.x*.824+p.y*.684, h*.901+p.y*.231-p.x*.156);
 vec2 warp=texture2D(rough,(turn*run)/25335.).rg-.5;
 float b=field(turn*p*.029+1.6*warp);
 vec2 rockUv=run+warp*11.4+vec2(1.7,-.9)*b;
 float a=field(turn*rockUv*.119);
 float f=field(turn*turn*rockUv*.463+vec2(b,a)*2.1);
 float w=field(turn*p*.638+vec2(f,a)*1.12);
 float elevation=h+19.*(b-.52)+13.*(a-.5)+3.6*(w-.5);
 float trees=1.-smoothstep(127.,220.,elevation);
 float steep=1.-abs(n.y);
 float cliff=smoothstep(.08,.44,steep+.14*(a-.5)+.19*(f-.5)+.12*(w-.5)+.1*(1.-trees));
 float alpine=smoothstep(165.,252.,elevation);
 float scree=smoothstep(260.,343.,elevation);
 vec3 woods=mix(vec3(.073,.123,.048),vec3(.113,.172,.074),smoothstep(.24,.78,b));
 vec3 grass=mix(vec3(.139,.192,.076),vec3(.27,.265,.123),a*.92+.08*b);
 vec3 meadow=mix(grass,woods,trees);
 vec2 cleavage=vec2(rockUv.x*.56,rockUv.y*1.08+f*1.2+a*3.1);
 vec2 parting=texture2D(rough,turn*cleavage/1750.).gb;
 float fold=1.-abs(parting.x*2.-1.);
 float fissure=1.-smoothstep(.028,.145,abs(parting.y-.23*f-.42)+.083*(1.-m));
 float mica=clamp(.25*f+.22*a+.15*w+.11*b+.29*fold-.21*fissure,.026,1.);
 vec3 schist=mix(vec3(.073,.083,.086),vec3(.371,.348,.299),mica);
 float chalk=field(p*.24)*.39+.61*field(p*.097);
 vec3 talus=mix(vec3(.172,.168,.135),vec3(.394,.381,.349),chalk);
 vec4 slate=outcrop(vLand*.024,n);
 vec4 seam=texture2D(schistMap,rockUv*.107+vec2(w*.061,a*.34));
 float raking=clamp(.377+.59*slate.r+.46*seam.r+.204*slate.g,.31,1.56);
 vec3 reliefNormal=(vec3(slate.b-.5,(slate.g-.5)*.36,slate.a-.5)*.41+vec3(seam.a-.5,0.,seam.b-.5)*.22)*cliff;
 vec3 c=mix(meadow,talus,scree*.72);
 c=mix(c,schist*raking,cliff);
 c*=.81+.158*seam.r+.205*slate.r;
 vec2 stoneUv=mix(turn*p,rockUv,smoothstep(.073,.45,steep));
 vec3 detail=texture2D(bed,stoneUv*.193+vec2(a,f)*.36).rgb;
 float luma=dot(detail,vec3(.33));
 float stain=field(turn*stoneUv*2.7+vec2(4.*f,1.46*b));
 float layers=field(cleavage*vec2(.17,1.2)+vec2(.9*f,b));
 c*=.732+.16*w+.19*(a-.45)+.17*b+.194*layers+(luma-.25)*(.44+cliff*.54)+m*.39*(stain-.52);
 float shelf=smoothstep(.12,.77,abs(n.y));
 float firn=smoothstep(303.,349.,elevation+49.*(b-.49)+37.*(chalk-.45)+26.*(w-.51))*shelf;
 float ice=smoothstep(.45,.87,firn+(.53*luma-.09));
 c=mix(c,vec3(.845,.867,.871)*(.816+.184*w),ice);
 float moraine=abs(length((p+vec2(1826.,1717.))*vec2(.64,1.))-64.);
 float gravel=(1.-smoothstep(2.,21.,moraine))*(1.-smoothstep(235.,244.,h));
 c=mix(c,talus*(.7+.61*stain),.72*gravel);
 float wear=texture2D(rough,(turn*p)*.028).g;
 c*=.92+m*(wear-.35)*.27;
 c*=1.-texture2D(shade,(-p-610.)/1870.).r*.89;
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
 float earth=1.-smoothstep(.77,1.42,trail+.77*(w-.58)+.21*stain);
 c=mix(c,vec3(.39,.306,.192)*(.61+.41*stain+.75*luma),earth*.82);
 diffuseColor.rgb=c;
`
const tarmac = `
 vec2 t=vRoad;
 float q=abs(t.x),s=t.y;
 vec2 p=vLand.xz;
 float v=length(cameraPosition-vLand);
 float deck=max(1.-smoothstep(184.,223.,min(s,${passLength.toFixed(3)}-s)),step(${arch.start.toFixed(3)},s)*(1.-step(${arch.end.toFixed(3)},s)));
 float tunnel=smoothstep(${(tunnel.start - 8).toFixed(3)},${(tunnel.start + 17).toFixed(3)},s)*(1.-smoothstep(${(tunnel.end - 17).toFixed(3)},${(tunnel.end + 8).toFixed(3)},s));
 vec2 coords=p*.186;
 vec3 grit=texture2D(bed,coords).rgb;
 vec3 gravel=texture2D(bed,coords*2.7).rgb;
 float patina=field(p*.19),silt=field(p*1.52);
 vec2 n=texture2D(relief,coords).rg-.5;
 float rubber=(lineWidth(q-1.86,.245)+lineWidth(q-3.49,.245))*(.043+.045*patina);
 float patched=field(p*.58);
 float damp=.15*weather+.07*(1.-patina);
 vec3 tar=(grit*.294+.019)*(.74+.29*patina-rubber-.72*damp);
 tar*=vec3(.933,.967,1.01);
 tar=mix(tar,tar*.64,smoothstep(.71,.84,patched)*smoothstep(.52,.61,silt));
 float edge=smoothstep(5.74,5.92,q+.16*(silt-.5));
 vec3 fill=gravel*vec3(.61,.545,.423)*(.85+.56*silt)+.029;
 fill=mix(fill,grit*.43+.059,deck);
 vec3 c=mix(tar,fill,edge);
 float nose=1.-smoothstep(1.9,2.1,abs(mod(s+6.,12.)-6.));
 float core=lineWidth(t.x,.078)*max(nose,max(tunnel,deck));
 float paint=max(lineWidth(q-5.43,.092),core);
 paint*=.86-.43*smoothstep(.56,.76,silt)-.12*patched;
 paint*=1.-smoothstep(96.,273.,v);
 c=mix(c,vec3(.80,.764,.652),paint);
 float joint=lineWidth(mod(s,12.)-6.,.028);
 c*=1.-deck*joint*.62;
 float spec=pow(clamp(dot(normalize(cameraPosition-vLand),normalize(vec3(.45+n.x,.16,-.71+n.y))),0.,1.),7.);
 c+=vec3(.095,.108,.122)*spec*(.28+weather*.48);
 float glow=pow(max(0.,cos(s*.469)),4.);
 c=mix(c,c*vec3(.145,.141,.15)+vec3(.053,.033,.011)*glow,tunnel);
 diffuseColor.rgb=c;
`
const headlamps = `
 vec2 delta=vLand.xz-vehicle.xy;vec2 lightDir=-vec2(sin(vehicle.z),cos(vehicle.z));
 float r=dot(delta,lightDir),q0=abs(dot(delta,vec2(-lightDir.y,lightDir.x)));
 float ahead=r-beams.y;
 float depth=max(.0,ahead);
 float lateral=(q0-beams.x)/(.43+depth*.219);
 float cone=exp(-lateral*lateral)*smoothstep(-.23,1.56,ahead)*exp(-depth*.103);
 float pool=smoothstep(.0,4.,ahead)*exp(-depth*.086)*exp(-q0*q0/(2.7+.054*depth*depth));

 outgoingLight+=vec3(.604,.453,.26)*(cone*.688+pool*.34)*(.63+.93*grit.r)*lampOn;
`
