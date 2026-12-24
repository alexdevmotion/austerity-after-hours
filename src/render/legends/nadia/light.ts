import * as T from 'three'
import { hall } from '../../../legends/nadia/places.ts'
import { gloss } from '../../gloss.ts'
import { surface } from '../../natural.ts'
import { stuff } from './craft.ts'

/** The glass wall on the north side: eight bays between concrete piers. */
export const glazing = {
  z: hall.z - hall.d / 2 + 0.42,
  x0: hall.x - hall.w / 2,
  x1: hall.x + hall.w / 2,
  bay: 6,
  bays: 8,
  /** Half the width of a pier. */
  pier: 0.92,
  sill: 1.05,
  head: 9.1,
  panes: 4,
  rows: 6,
  bar: 0.035,
} as const
export const eaves = 9.7

export type Hall = ReturnType<typeof hallLight>
export function hallLight() {
  return {
    /** Towards the sun. */
    uSun: { value: new T.Vector3(-0.27, 0.35, -0.9).normalize() },
    uGold: { value: new T.Color(1, 0.72, 0.42) },
    uGlass: { value: new T.Color(0.86, 0.94, 1) },
    /** 1 by day, 0 once the lamps are lit. */
    uDay: { value: 1 },
    /** Dust in the shafts. None when seen from the street. */
    uHaze: { value: 1 },
    uClock: { value: 0 },
  }
}

const g = (n: number) => n.toFixed(4)
/** Shared by every surface in the hall. All of it is closed form: the window
 * pattern, its soft edges, and the light scattered along a line of sight. */
export const windowLight = /* glsl */ `
  uniform vec3 uSun, uGold, uGlass;
  uniform float uDay, uHaze, uClock;
  const float GZ=${g(glazing.z)}, GX=${g(glazing.x0)}, GE=${g(glazing.x1)}, SILL=${g(glazing.sill)}, HEAD=${g(glazing.head)};
  const float HALF=${g(glazing.bay / 2 - glazing.pier)}, PANE=${g((glazing.bay - glazing.pier * 2) / glazing.panes)}, ROW=${g((glazing.head - glazing.sill) / glazing.rows)};
  float bars(float d,float w){return 1.-clamp((${g(glazing.bar)}+w-d)/(2.*w),0.,1.)*min(1.,${g(glazing.bar)}/w);}
  /** How much of the glass at (u, v) is open, blurred by w metres. */
  float panes(vec2 q,float w){
    float x=mod(q.x-GX,6.)-3.;
    float open=smoothstep(GX-w,GX+w+.01,q.x)*smoothstep(GE+w,GE-w-.01,q.x)*smoothstep(HALF+w,HALF-w,abs(x))*smoothstep(SILL-w,SILL+w,q.y)*smoothstep(HEAD+w,HEAD-w,q.y);
    float px=abs(fract((x+HALF)/PANE+.5)-.5)*PANE, py=abs(fract((q.y-SILL)/ROW+.5)-.5)*ROW;
    return open*bars(px,w)*bars(py,w);
  }
  vec2 throughGlass(vec3 p){return p.xy+uSun.xy*(p.z-GZ)/max(.05,-uSun.z);}
  float sunPatch(vec3 p){
    float far=(p.z-GZ)/max(.05,-uSun.z);
    return panes(throughGlass(p),.012+.0085*far);
  }
  /** Sunlit dust between the eye and a surface, bay by bay, thinning with distance. */
  float shaft(vec3 eye,vec3 p){
    vec3 d=p-eye;
    vec2 a=throughGlass(eye),span=throughGlass(p)-a;
    float t0=0.,t1=1.,len=length(d);
    if(d.z<0.)t1=min(1.,(GZ-eye.z)/min(-1e-4,d.z));
    float dv=abs(span.y)<1e-4?1e-4:span.y;
    vec2 cut=vec2(SILL-a.y,HEAD-a.y)/dv;
    t0=max(t0,min(cut.x,cut.y)); t1=min(t1,max(cut.x,cut.y));
    if(t1<=t0)return 0.;
    float du=abs(span.x)<1e-4?1e-4:span.x,way=sign(du);
    float bay=floor((a.x+du*t0-GX)/6.),sum=0.;
    for(int i=0;i<6;i++){
      float middle=GX+bay*6.+3.-a.x;
      vec2 hit=vec2(middle-HALF,middle+HALF)/du;
      float from=max(t0,min(hit.x,hit.y)),to=min(t1,max(hit.x,hit.y));
      if(from>t1)break;
      // Some bays have been cleaned this year.
      if(to>from&&bay>=0.&&bay<8.)sum+=(exp(-from*len*.075)-exp(-to*len*.075))*(.55+.9*fract(bay*.618+.27));
      bay+=way;
    }
    return sum/.075;
  }
  vec3 haze(vec3 eye,vec3 p){
    vec3 ray=normalize(p-eye);
    float toward=max(0.,dot(ray,uSun));
    float len=length(p-eye);
    vec3 glow=uGold*shaft(eye,p)*uDay*(.0034+.017*pow(toward,2.5)+.06*pow(toward,12.));
    // The air between the shafts is never quite black either.
    glow+=mix(vec3(.0007,.0006,.0005),vec3(.00042,.0004,.00043),uDay)*len;
    return glow*uHaze;
  }
  float arc(float c){c=clamp(c,-.9999,.9999);float x=abs(c);float r=(1.5707963-.1565827*x)*sqrt(1.-x);return c>0.?r:3.1415927-r;}
  vec3 edge(vec3 a,vec3 b){vec3 c=cross(a,b);float l=length(c);return l<1e-5?vec3(0.):c/l*arc(dot(a,b));}
  /** Share of the view from p, facing n, taken up by a rectangle. */
  float seen(vec3 p,vec3 n,vec3 a,vec3 b,vec3 c,vec3 d){
    a=normalize(a-p);b=normalize(b-p);c=normalize(c-p);d=normalize(d-p);
    vec3 f=edge(a,b)+edge(b,c)+edge(c,d)+edge(d,a);
    return max(0.,dot(f,n))*.1591549;
  }
  vec3 bounceLight(vec3 p,vec3 n){
    vec3 q=vec3(clamp(p.x,GX+.05,GE-.05),max(p.y,.02),p.z);
    float glass=seen(q,n,vec3(GX,HEAD,GZ-.1),vec3(GE,HEAD,GZ-.1),vec3(GE,SILL,GZ-.1),vec3(GX,SILL,GZ-.1));
    float warm=seen(q,n,vec3(GX,-.05,-315.6),vec3(GE,-.05,-315.6),vec3(GE,-.05,-295.),vec3(GX,-.05,-295.));
    // High windows on the south side, seen only as a lift from above.
    float south=.06*(1.+n.y*.4+n.z*.5);
    vec3 day=uGlass*(glass*2.15+south*.3)+uGold*vec3(1.,.78,.56)*warm*.62+vec3(.017,.018,.022)+uGold*.012*(1.-n.y);
    // Every other pendant is out, by order of the electricity board.
    vec2 grid=(p.xz-vec2(${g(hall.x)},${g(hall.z)}))/vec2(12.,12.);
    float pool=.5+.5*cos(6.2831853*(grid.x+.5))*cos(6.2831853*grid.y);
    vec3 night=vec3(1.,.71,.41)*(.19+.17*pool+.3*max(0.,n.y)*(.55+.6*pool)+.06*(1.-n.y))+uGlass*glass*.32;
    return mix(night,day,uDay);
  }
  /** What a polished surface shows of the far walls. */
  vec3 mirrored(vec3 p,vec3 r,float rough){
    vec3 c=mix(vec3(.05,.036,.024),mix(vec3(.2,.17,.14),vec3(.1,.09,.08),clamp(r.y*1.6,0.,1.)),uDay);
    if(r.z<-.001){
      float t=(GZ-p.z)/r.z;
      vec3 q=p+r*t;
      float w=.03+rough*t*.5;
      float hot=pow(max(0.,dot(r,uSun)),mix(90.,14.,rough));
      vec3 sky=uGlass*mix(.05,.85,uDay)*(1.05-.035*q.y)+uGold*(.12+1.6*hot);
      c=mix(c,sky,panes(q.xy,w));
    }
    if(r.y>.01){
      vec2 q=(p.xz+r.xz*(8.2-p.y)/r.y-vec2(${g(hall.x)},${g(hall.z)}));
      if(abs(q.x)<23.&&abs(q.y)<17.){
        q=mod(q+vec2(6.,6.),12.)-6.;
        c+=vec3(1.,.72,.42)*(1.-uDay)*2.4*exp(-dot(q,q)/(.09+rough*3.));
      }
    }
    return c;
  }
`

const vertex = /* glsl */ `
  attribute vec4 tint; attribute vec4 stuff;
  varying vec4 vTint; varying vec4 vStuff; varying vec3 vPlace; varying vec3 vFace;
`
export const surfaces = /* glsl */ `
  float grain(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*43.7);}
  float wool(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);return mix(mix(grain(i),grain(i+vec2(1.,0.)),f.x),mix(grain(i+vec2(0.,1.)),grain(i+1.),f.x),f.y);}
  float cloudy(vec2 p){return .53*wool(p)+.29*wool(p*2.13+7.1)+.18*wool(p*4.31+3.7);}
`

type Look = 'joinery' | 'floor' | 'print'
/** Lambert keeps the engine's sun shadow. Everything else is replaced. */
export function hallMaterial(u: Hall, look: Look, print?: T.Texture) {
  const m = new T.MeshLambertMaterial({ side: look === 'print' ? T.DoubleSide : T.FrontSide })
  m.name = 'Sala de gimnastică · ' + look
  const oak = look === 'floor' ? surface('parquet') : undefined
  m.defines = { ['HALL_' + look.toUpperCase()]: '' }
  m.customProgramCacheKey = () => 'hall ' + look
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u)
    if (oak) {
      shader.uniforms.uOak = { value: oak.diff }
      shader.uniforms.uOakNormal = { value: oak.nor }
      shader.uniforms.uOakRough = { value: oak.arh }
    }
    if (print) shader.uniforms.uPrint = { value: print }
    shader.vertexShader =
      vertex +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vTint=vec4(pow(tint.rgb,vec3(2.2)),tint.a); vStuff=stuff;
        vPlace=(modelMatrix*vec4(position,1.)).xyz; vFace=normalize(mat3(modelMatrix)*normal);`
      )
    const chunk = T.ShaderChunk.lights_fragment_begin
    const from = chunk.indexOf('#if ( NUM_DIR_LIGHTS > 0 )')
    const to = chunk.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )')
    // Only the sun, through the glass. Lamps are part of bounceLight.
    const sunOnly =
      `vec3 geometryPosition=-vViewPosition; vec3 geometryNormal=normal; vec3 geometryViewDir=normalize(vViewPosition);
      vec3 geometryClearcoatNormal=vec3(0.); IncidentLight directLight; float sunlit=1.;\n` +
      chunk
        .slice(from, to)
        .replace(
          'getDirectionalLightInfo( directionalLight, directLight );',
          'getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=patch_; '
        )
    shader.fragmentShader =
      windowLight +
      surfaces +
      `varying vec4 vTint; varying vec4 vStuff; varying vec3 vPlace; varying vec3 vFace;
      #ifdef HALL_FLOOR
        uniform sampler2D uOak,uOakNormal,uOakRough;
      #endif
      #ifdef HALL_PRINT
        uniform sampler2D uPrint;
      #endif
      ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          /* glsl */ `
          vec3 face=normalize(vFace)*(gl_FrontFacing?1.:-1.);
          vec3 eye=normalize(cameraPosition-vPlace);
          float kind=floor(vStuff.x+.5), shine=vStuff.y, rough=mix(.7,.04,shine), metal=0., fuzz=0.;
          vec3 base=vTint.rgb;
          float dark=vTint.a*vTint.a;
          vec2 q=abs(face.y)>.6?vPlace.xz:abs(face.x)>.6?vPlace.zy:vPlace.xy;
          float near=1.-smoothstep(9.,26.,length(cameraPosition-vPlace));
          #ifdef HALL_FLOOR
            vec2 tile=vPlace.xz/1.5;
            vec3 oak=texture2D(uOak,tile).rgb;
            vec3 arh=texture2D(uOakRough,tile).rgb;
            vec2 bump=(texture2D(uOakNormal,tile).xy-.5)*2.;
            // Thirty years of varnish, worn pale where everybody runs.
            float wear=cloudy(vPlace.xz*.21);
            base*=oak*mix(1.5,1.95,wear)*vec3(1.04,.93,.78);
            base*=.86+.28*cloudy(vPlace.xz*1.7+4.);
            // A handball court nobody books, painted in 1968 and danced on since.
            vec2 court=abs(vPlace.xz-vec2(1096.,-300.)), px=fwidth(vPlace.xz)+.004;
            vec2 rail=abs(court-vec2(20.4,15.1));
            float paint=max((1.-smoothstep(.028,.028+px.x,rail.x))*step(court.y,15.12),(1.-smoothstep(.028,.028+px.y,rail.y))*step(court.x,20.42));
            paint=max(paint,(1.-smoothstep(.028,.028+px.x,court.x))*step(court.y,15.1));
            float ring=length(vec2(20.4-court.x,vPlace.z+300.));
            paint=max(paint,(1.-smoothstep(.028,.028+fwidth(ring),abs(ring-6.)))*step(court.x,20.4));
            paint*=smoothstep(.2,.52,cloudy(vPlace.xz*2.6+9.)+.22*(1.-wear));
            base=mix(base,vec3(.56,.52,.42)*(.8+.3*arh.r),paint*.72);
            rough=clamp(.07+.2*arh.g*arh.g+.13*wear*wear,.05,.4);
            face=normalize(vec3(bump.x*.055,1.,-bump.y*.055)+vec3(.013*(wool(vPlace.xz*2.3)-.5),0.,.013*(wool(vPlace.zx*2.1)-.5)));
            shine=.62-.3*wear;
            dark*=mix(.8,1.,arh.r);
          #elif defined(HALL_PRINT)
            vec4 ink=texture2D(uPrint,vStuff.zw);
            base*=ink.rgb;
            if(kind==6.){float fold=sin(vPlace.x*3.1+vPlace.z*2.7)*.5+sin(vPlace.x*7.3+vPlace.z*6.1+1.)*.25;base*=1.+.09*fold;}
          #else
            if(kind==0.)base*=.95+.1*cloudy(q*1.3)+.045*(wool(q*37.)-.5)*near;
            else if(kind==1.){
              float form=abs(fract(q.y*1.65)-.5);
              base*=.8+.33*cloudy(q*vec2(.7,2.1))+.1*(wool(q*23.)-.5)*near;
              base*=1.-.13*(1.-smoothstep(.0,.03,form))*near;
            }else if(kind==2.){
              vec2 w=abs(face.y)>.6?vPlace.xz:abs(face.x)>.6?vPlace.zy:vPlace.xy;
              vec2 s=fract(vStuff.z*7.)<.5?w:w.yx;
              float ring=wool(vec2(s.x*2.6,s.y*46.));
              base*=.76+.3*ring+.2*wool(vec2(s.x*.9,s.y*11.));
            }else if(kind==3.)metal=1.;
            else if(kind==4.){base*=.93+.13*cloudy(q*2.1);rough=.34+.2*wool(q*3.);}
            else if(kind==6.){base*=.84+.3*mix(.5,wool(q*70.),near);fuzz=.5;}
            else if(kind==8.){base*=.86+.26*cloudy(q*vec2(9.,9.));fuzz=.35;}
          #endif
          diffuseColor.rgb=base;
          float patch_=face.z<.02||face.y>.1||abs(face.x)>.1?sunPatch(vPlace):0.;
          `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          normal=normalize((viewMatrix*vec4(face,0.)).xyz);`
        )
        .replace('#include <lights_fragment_begin>', sunOnly)
        .replace('#include <lights_fragment_maps>', '')
        .replace('#include <lights_fragment_end>', '')
        .replace(
          '#include <opaque_fragment>',
          /* glsl */ `
          vec3 sunColour=reflectedLight.directDiffuse;
          vec3 ambient=bounceLight(vPlace,face)*dark;
          float graze=pow(1.-max(0.,dot(face,eye)),5.);
          vec3 r=reflect(-eye,face);
          vec3 seenThere=mirrored(vPlace,r,rough);
          vec3 tone=base*ambient*(1.-metal)+sunColour*(1.-metal);
          tone+=base*fuzz*pow(1.-max(0.,dot(face,eye)),2.)*(ambient*.5+uGold*patch_*.2*uDay);
          float fresnel=mix(.04,1.,graze*(1.-rough*.8));
          vec3 f0=mix(vec3(fresnel),base*(.85+.3*graze),metal);
          tone+=seenThere*f0*mix(.25+shine*.95,1.,metal)*mix(dark,1.,.4);
          if(kind==7.)tone=base*mix(1.,3.4,shine);
          outgoingLight=tone;
          #include <opaque_fragment>
          gl_FragColor.rgb+=haze(cameraPosition,vPlace);
          ${gloss(look === 'floor' ? 'shine*.42*mix(.35,1.,graze)' : 'shine>.55&&kind!=7.?(shine-.5)*.5:0.')}`
        )
  }
  return m
}
