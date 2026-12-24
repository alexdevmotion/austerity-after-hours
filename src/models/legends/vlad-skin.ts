import * as T from 'three'
import { eyeAnchor } from '../portrait.ts'
import { boneFrame } from './vlad-body.ts'

/** Everything that tells one man from the other in a shader. Each actor owns
 * one set and every layer he wears reads it. */
export const makeLooks = () => ({
  /** 0 is Vlad, 1 the Count: skin, dress, hair, moustache, eyes. */
  uDrain: { value: 0 },
  uCloth: { value: 0 },
  uHair: { value: 0 },
  uLip: { value: 0 },
  uPeak: { value: 0 },
  /** How far the eyes burn. */
  uHunger: { value: 0 },
  uLids: { value: 0 },
  /** 0 the court, 1 the campaign of 1462. */
  uWar: { value: 0 },
  /** The shadow's own progress. It runs ahead of the man. */
  uShade: { value: 0 },
  /** From the world to the actor's own metres. */
  uHome: { value: new T.Matrix4() },
  /** Where long hair hangs once the head has turned under it. */
  uHang: { value: new T.Matrix4() },
})
export type Looks = ReturnType<typeof makeLooks>

/** `turned(p, k)` is positive where, at progress k, the Count's dress has
 * taken over. p is in metres above the soles; it climbs from the hem. */
export const turnNoise = /*glsl*/ `
float turnHash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float turnGrain(vec3 p){vec3 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
 return mix(mix(mix(turnHash(i),turnHash(i+vec3(1,0,0)),f.x),mix(turnHash(i+vec3(0,1,0)),turnHash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(turnHash(i+vec3(0,0,1)),turnHash(i+vec3(1,0,1)),f.x),mix(turnHash(i+vec3(0,1,1)),turnHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float turned(vec3 p,float k){
 if(k<=0.)return -1.;
 if(k>=1.)return 1.;
 float n=turnGrain(p*6.)*.6+turnGrain(p*17.)*.28+turnGrain(p*46.)*.12;
 return k*1.45-.03-p.y/1.95-n*.38;
}
`
/** The seam between the two: cold light, like the last thread of a fuse. */
export const turnSeam = /*glsl*/ `
vec3 seam(float front){float d=abs(front),w=fwidth(front)*.8;return vec3(.42,.56,1.)*1.25*(1.-smoothstep(.0,.009+w,d))+vec3(.045,.055,.11)*(1.-smoothstep(.0,.055,d));}
`
const bump = /*glsl*/ `
vec3 dented(vec3 n,vec3 view,float side,float h){
 vec3 sx=dFdx(-view),sy=dFdy(-view);
 vec3 a=cross(sy,n),b=cross(n,sx);
 float det=dot(sx,a)*side;
 vec3 g=sign(det)*(dFdx(h)*a+dFdy(h)*b);
 return normalize(abs(det)*n-g);
}
`
export const dents = bump

const skin = /*glsl*/ `
/** A face painted on the sculpture: h in the head's frame, right cheek or
 * left. Returns the colour; relief in metres goes to dent. */
vec3 flesh(vec3 h,float ao,vec3 thread){
 float x=abs(h.x),pale=uDrain;
 float front=smoothstep(.02,.055,h.z);
 float blur=fwidth(h.x)+fwidth(h.y);
 float fine=1.-smoothstep(.0004,.0016,blur);
 float blotch=turnGrain(h*52.),stain=turnGrain(h*140.+3.);
 float pores=mix(.5,turnGrain(h*1250.),fine),grit=mix(.5,turnGrain(h*2600.),fine*fine);
 vec2 e=vec2(x-uEye.x,h.y-uEye.y);
 // Blood close to the skin: cheeks, nose, ears. Six centuries drain it.
 float cheek=lump(length(vec2((x-.045)*.85,h.y-.002))/.024)*front;
 float nose=lump(length(vec2(x*1.3,h.y+.004))/.014)*smoothstep(.085,.1,h.z);
 float ear=smoothstep(.064,.076,x)*(1.-smoothstep(.02,.05,h.z));
 float jaw=smoothstep(-.03,-.052,h.y+.12*x)*smoothstep(-.02,.03,h.z);
 float brow=smoothstep(.06,.08,h.y)*front;
 vec3 warm=vec3(.47,.27,.175);
 warm=mix(warm,vec3(.5,.215,.14),.62*cheek+.6*nose+.55*ear);
 warm=mix(warm,vec3(.5,.315,.2),.4*brow);
 warm=mix(warm,vec3(.33,.225,.17),.42*jaw);
 vec3 cold=vec3(.45,.415,.39);
 cold=mix(cold,vec3(.4,.335,.34),.5*cheek+.62*nose+.75*ear);
 cold=mix(cold,vec3(.36,.36,.385),.45*jaw+.25*brow);
 vec3 c=mix(warm,cold,pale);
 c*=1.+(.2-.05*pale)*(blotch-.5)*vec3(.7,1.1,1.2)+.12*(stain-.5);
 c*=.93+.14*pores;
 // Veins at the temple and on the lids of a man who never sleeps.
 float vein=1.-smoothstep(.0,.055,abs(turnGrain(h*vec3(46.,30.,46.)+9.)-.5));
 c=mix(c,c*vec3(.72,.8,1.02),vein*(.16+.42*pale)*(smoothstep(.045,.07,x)*step(-.02,h.y)+.5*lump(length(e)/.02)));
 // Sockets, the fold over the eye and the bags under it.
 float under=e.y+.0145-9.*e.x*e.x,over=e.y-.0118+11.*e.x*e.x;
 float orbit=lump(length(vec2(e.x*.85,e.y-.001))/.019)*front;
 c=mix(c,c*mix(vec3(.74,.62,.6),vec3(.5,.4,.47),pale),(.55+.4*pale)*orbit);
 float bag=lump(under/.0016)*lump(e.x/.011),fold=lump(over/.0011)*lump(e.x/.0135);
 c*=1.-(.18+.22*pale)*bag-.42*fold;
 dent-=.0007*fold+.00055*bag;
 // A raw rim where lid meets eye.
 float rim=lump((length(vec2(e.x*.62,e.y))-.0077)/.0016)*front;
 c=mix(c,mix(vec3(.3,.1,.08),vec3(.25,.055,.06),pale),.5*rim);
 // Nose to mouth, brow to brow, corner of the eye.
 float smile=x-.0175-.3*max(0.,-h.y-.006)-2.2*max(0.,-h.y-.03)*max(0.,-h.y-.03);
 float laugh=lump(smile/.0036)*smoothstep(-.004,-.014,h.y)*(1.-smoothstep(-.042,-.056,h.y))*front;
 float frown=lump((x-.0058-.22*(h.y-.05))/.0013)*smoothstep(.041,.047,h.y)*(1.-smoothstep(.053,.063,h.y));
 float w=h.y+.0016*sin(h.x*92.)+.0009*sin(h.x*211.);
 float worry=(lump((w-.0735)/.0009)+.8*lump((w-.0835)/.0009)+.5*lump((w-.0645)/.0008))*(1.-smoothstep(.026,.05,x));
 float crow=(lump((e.y-.004-.55*(e.x-.017))/.0007)+lump((e.y+.001+.1*(e.x-.017))/.0007)+lump((e.y+.006+.6*(e.x-.017))/.0007))
  *smoothstep(.0145,.02,e.x)*(1.-smoothstep(.026,.036,e.x));
 float lines=.2*laugh+.15*frown+.075*worry+.08*crow;
 c*=1.-lines*(1.+.25*pale);
 dent-=.0009*laugh+.0005*frown+.00026*worry+.00022*crow;
 // Wings of the nose and what is dark inside.
 c*=1.-.62*lump(length(vec2((x-.0085)*1.,(h.y+.0118)*1.7))/.0042)*smoothstep(.088,.098,h.z);
 c*=1.-.24*lump((x-.0145)/.0025)*lump((h.y+.004)/.008)*front;
 // Lips: thinner blood in the one, a full lower lip in the other.
 float bow=.0022*lump((x-.006)/.0045),line=h.y+.0402+3.5*x*x-.0029*lump((x-.0215)/.0075);
 float corner=1.-smoothstep(.0195,.0255,x);
 float upper=smoothstep(.0,.0006,line)*(1.-smoothstep(.0052+bow-.0002*x,.0074+bow,line+4.*x*x));
 float lower=smoothstep(.0,.0006,-line)*(1.-smoothstep(.0078,.0104,-line+7.*x*x));
 float mouth=(upper+lower)*corner*smoothstep(.072,.086,h.z);
 float crease=turnGrain(vec3(h.x*760.,h.y*90.,3.));
 vec3 red=mix(vec3(.38,.145,.11),vec3(.25,.1,.11),pale)*(.84+.32*crease)*(1.-.22*upper);
 c=mix(c,red,.8*mouth);
 gloss=mix(gloss,.62,mouth);
 dent+=.00006*mouth*(crease-.5);
 float part=lump(line/(.0009+.0009*smoothstep(.011,.02,x)))*(1.-smoothstep(.0235,.0275,x))*smoothstep(.066,.08,h.z);
 c=mix(c,vec3(.05,.012,.012),.85*part);
 // Shaved this morning, or in 1476.
 float beard=jaw*(1.-mouth)*(1.-smoothstep(-.09,-.105,h.y));
 beard=max(beard,.75*lump((h.y+.028)/.0075)*(1.-smoothstep(.02,.034,x))*step(.0,.0-h.y-.018));
 float bristle=smoothstep(.55,.8,turnGrain(h*vec3(1500.,900.,1500.)+7.));
 c=mix(c,mix(vec3(.13,.095,.08),vec3(.17,.18,.21),pale),beard*(.16+.26*bristle*fine));
 dent+=(.00009*(pores-.5)+.00005*(grit-.5))*fine+.00016*(stain-.5);
 // Oil on the brow and the nose.
 gloss-=.13*(nose+.6*brow+.4*cheek)*(1.-.4*pale);
 gloss+=.16*(pores-.5);
 return c*(.4+.68*ao);
}
/** Eyes: x from the pupil, y up, in metres. */
vec3 gazing(vec3 h,float ao){
 vec2 p=vec2(abs(h.x)-uEye.x,h.y-uEye.y+.0005);
 float d=length(p),edge=clamp(fwidth(d),.0002,.0014),a=atan(p.y,p.x);
 float ray=turnGrain(vec3(a*7.,d*420.,1.))*.6+turnGrain(vec3(a*19.,d*300.,5.))*.4;
 // Large and green, says the legate who met him. Later, less so.
 vec3 iris=mix(vec3(.085,.115,.06),vec3(.16,.06,.025),uDrain);
 iris=mix(iris,vec3(.62,.05,.012),uHunger)*(.45+1.25*ray);
 iris=mix(iris,vec3(.2,.115,.035)*(1.-.4*uDrain),.55*lump((d-.0026)/.0011)*(1.-uHunger));
 iris*=1.-.72*smoothstep(.0046,.0061,d);
 iris*=1.3-.75*smoothstep(-.004,.0045,p.y);
 float vein=1.-smoothstep(.0,.09,abs(turnGrain(vec3(p*620.,2.))-.5));
 vec3 white=mix(vec3(.54,.485,.43),vec3(.52,.47,.45),uDrain)*(1.-.4*smoothstep(.0045,.0125,abs(p.x)));
 white=mix(white,vec3(.42,.12,.1),vein*(.1+.22*uDrain)*smoothstep(.006,.011,d));
 vec3 c=mix(vec3(.004),mix(iris,white,smoothstep(.0061-edge,.0061+edge,d)),smoothstep(.0023-edge,.0023+edge,d));
 // The lid's own shadow.
 c*=1.-.62*smoothstep(.0018,.0068,p.y+9.*p.x*p.x)-.2*smoothstep(-.003,-.0065,p.y);
 float spark=1.-smoothstep(.0004,.0011+edge,length(p-vec2(.0016*sign(h.x),.0021)));
 burn+=vec3(.55)*spark+iris*uHunger*.42*(1.-smoothstep(.0046,.006,d))*smoothstep(.0021,.0028,d);
 gloss=.07;
 // The upper lid comes down over all of it.
 float lid=.0057-uLids*.013-4.*p.x*p.x;
 float shut=smoothstep(lid-.0003,lid+.0003,p.y);
 vec3 cover=mix(vec3(.4,.21,.14),vec3(.31,.25,.25),uDrain)*(.75+.25*smoothstep(lid,lid+.004,p.y));
 cover*=1.-.7*lump((p.y-lid)/.0007);
 burn*=1.-shut;
 gloss=mix(gloss,.5,shut);
 return mix(c,cover,shut);
}
`
export const dress = /*glsl*/ `
/** Velvet woven in Florence for a prince: crimson, a trellis of vines and a
 * pomegranate in every eye of it. p in metres. */
vec3 velvet(vec2 p,float facing,vec3 thread,out float gold){
 vec2 size=vec2(.15,.27),q=p/size;
 float s=abs(fract(q.x+.5)-.5)-.25-.25*cos(q.y*6.28318);
 float steep=.873*sin(q.y*6.28318);
 float w=clamp(length(fwidth(p)),.0003,.02);
 float vine=abs(s)*size.x/sqrt(1.+steep*steep);
 float leaf=.0026+.0042*pow(abs(sin(p.y*82.)),3.);
 vec2 c=(s<0.?fract(q+.5)-.5:fract(q)-.5)*size;
 c.x=abs(c.x);
 float a=atan(c.x,c.y),r=length(c*vec2(1.,.72));
 float halo=abs(r-.0335-.0065*cos(a*9.));
 vec2 f=c-vec2(0.,-.006);float fruit=length(f*vec2(1.,.82))-.0155;
 float crown=max(abs(f.y-.0235)-.0065,c.x-.004-.55*(f.y-.0165)+.004*step(.5,fract(c.x*160.)));
 float seeds=step(.35,fract((c.x+f.y)*150.))*step(.35,fract((c.x-f.y)*150.));
 #define DRAWN(d,t) (1.-smoothstep((t)-w,(t)+w,d))
 gold=max(DRAWN(vine,leaf),.8*DRAWN(halo,.0021));
 gold=max(gold,max(DRAWN(abs(fruit),.0016),.75*seeds*DRAWN(fruit,-.003)));
 gold=max(gold,DRAWN(crown,0.));
 gold*=mix(.5,.3,smoothstep(.002,.012,w))*(.7+.6*thread.g);
 return mix(vec3(.19,.0075,.015),vec3(.055,.0025,.006),facing)*(.8+.4*thread.r);
}
/** Rings of 1462, riveted, each row leaning the other way. */
vec3 mail(vec2 p,out float relief){
 vec2 q=p*vec2(88.,78.);float row=floor(q.y);
 q.x+=.5*mod(row,2.);
 vec2 c=fract(q)-.5;
 float ring=abs(length(c*vec2(.92,1.12))-.36);
 float w=fwidth(q.y);
 w=max(w,fwidth(q.x)*.7);float far=smoothstep(.16,.5,w);
 float on=mix(1.-smoothstep(.09,.16+.5*w,ring),.27+.09*turnGrain(vec3(p*40.,2.)),far);
 relief=on*.0009*(1.-smoothstep(.12,.4,w));
 return mix(vec3(.018,.019,.021),vec3(.36,.365,.37)*(.8+.4*turnHash(vec3(floor(q),1.))),on);
}
`

/** One body, two wardrobes. `uCloth` burns the voivode's dress into the
 * porter's; `uDrain` takes the blood out of the face. */
export function complexion(mesh: T.SkinnedMesh, weave: T.Texture, looks: Looks) {
  const source = mesh.material as T.MeshStandardMaterial
  const m = new T.MeshStandardMaterial({ map: source.map, vertexColors: source.vertexColors, roughness: 0.8 })
  m.name = 'Voievodul și Contele'
  const eye = eyeAnchor(mesh)
  const skull = boneFrame(mesh, 'Head')
  const wrist = new T.Vector3().setFromMatrixPosition(boneFrame(mesh, 'LeftHand').invert())
  const elbow = new T.Vector3().setFromMatrixPosition(boneFrame(mesh, 'LeftForeArm').invert())
  const arm = elbow
    .clone()
    .sub(new T.Vector3().setFromMatrixPosition(boneFrame(mesh, 'LeftArm').invert()))
    .normalize()
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, looks, {
      uWeave: { value: weave },
      uSkull: { value: skull },
      uEye: { value: eye },
      uWrist: { value: wrist },
      uElbow: { value: elbow },
      uArm: { value: arm },
    })
    const shared = 'varying vec2 vPart;varying vec3 vHead;varying vec3 vRest;\n'
    s.vertexShader =
      shared +
      'uniform mat4 uSkull;\n#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vPart=uv1;vRest=position;vHead=(uSkull*vec4(position,1.)).xyz;'
      )
    s.fragmentShader =
      shared +
      /*glsl*/ `uniform sampler2D uWeave;uniform vec3 uEye,uWrist,uElbow,uArm;
uniform float uDrain,uCloth,uHair,uPeak,uHunger,uLids,uWar;
float gloss=.86,steel=0.,dent=0.,flush=0.,nap=0.;vec3 burn=vec3(0.);
float lump(float n){return exp(-n*n);}
${turnNoise}${turnSeam}${bump}${skin}${dress}` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 float ao=clamp(sqrt(max(0.,dot(diffuseColor.rgb,vec3(.23,.66,.11))))*1.5,.12,1.15);
 vec3 h=vHead;float x=abs(h.x);
 vec3 thread=texture2D(uWeave,(h.xy+h.z*vec2(.63,-.43))*1.5).rgb;
 bool eyes=vPart.x<.06,hair=vPart.x>.075&&vPart.x<.149,skin=vPart.x>.27&&vPart.x<.36;
 // The bind pose is a taller man than the one who walks.
 vec3 rest=vRest*vec3(.86,.923,.86)+vec3(0.,.922,0.);
 float front=turned(rest,uCloth);
 bool later=front>0.;
 float facing=clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.,1.);
 if(eyes){
  diffuseColor.rgb=gazing(h,ao);
 }else if(skin&&x>.3){
  if(later){
   // Cotton gloves, laundered weekly: three points down the back, soft at the joints.
   float back=turnGrain(rest*vec3(260.,260.,260.));
   float wrinkle=turnGrain(rest*vec3(95.,150.,95.));
   diffuseColor.rgb=vec3(.5,.475,.43)*(.3+.76*ao)*(.88+.16*back)*(.86+.24*wrinkle);
   dent+=.0011*(wrinkle-.5)+.00012*(back-.5);gloss=.93;nap=.35;
  }else{
   float knuckle=turnGrain(rest*70.),lines=turnGrain(rest*vec3(420.,420.,420.));
   vec3 c=mix(vec3(.45,.25,.165),vec3(.42,.385,.37),uDrain);
   c=mix(c,c*vec3(1.02,.78,.72),(1.-uDrain)*smoothstep(.45,.75,knuckle));
   float vein=1.-smoothstep(.0,.06,abs(turnGrain(rest*vec3(60.,24.,60.))-.5));
   c=mix(c,c*vec3(.75,.82,.95),.22*vein);
   diffuseColor.rgb=c*(.32+.76*ao)*(.92+.16*lines);
   dent+=.0002*(lines-.5)+.0007*(knuckle-.5)+.0004*vein;gloss=.56;flush=1.;
  }
 }else if(hair||(skin&&h.z>.03&&x<.052&&h.y>mix(.118,.081+.52*x,uPeak)+.0016*turnGrain(vec3(h.x*900.,1.,h.z*200.)))){
  float comb=turnGrain(vec3(h.x*420.,h.z*26.,h.y*30.));
  diffuseColor.rgb=mix(vec3(.017,.0095,.0065),vec3(.009,.0085,.0105),uHair)*(.55+1.1*comb);gloss=mix(.66,.36,uHair);
  dent+=.0003*comb;
 }else if(skin){
  diffuseColor.rgb=flesh(h,ao,thread);gloss=clamp(gloss-.31,.28,.7);flush=1.;
  // The throat sits in the shade of the chin.
  diffuseColor.rgb*=1.-.38*smoothstep(-.085,-.11,h.y);
 }else{
  bool coat=vPart.y>.5;
  bool shoe=h.y<-1.44;
  if(later){
   vec3 cloth=coat?vec3(.017,.016,.019):vec3(.014,.014,.017);gloss=.86;
   if(coat&&h.z>-.01&&x<.12){
    // Starched front with studs, white waistcoat, silk lapels.
    float y=h.y+.1;
    float open=.033+.036*smoothstep(-.27,-.02,y)+.075*smoothstep(-.27,-.43,y);
    float vest=step(y,.75*x-.235),hemline=-.385-.7*abs(x-.018);
    if(y<.0&&y>hemline&&x<open){
     float button=length(vec2(x-.014,fract((y+.008)*18.)/18.-.028));
     float stud=vest>.5?button:length(vec2(x,fract((y+.02)*13.)/13.-.038));
     cloth=vest>.5?vec3(.4,.385,.355)*(.9+.1*step(.5,fract((h.x+h.y)*170.)))*smoothstep(.0,.006,.75*x-.235-y)
      :vec3(.5,.49,.465)*(.95+.05*step(.5,fract(x*260.)));
     cloth=mix(vec3(.23,.17,.07),cloth,smoothstep(.0028,.0042,stud));
     dent+=.0006*(1.-smoothstep(.002,.0042,stud));
    }else if(y<.0&&y>-.36&&x<open+.034*smoothstep(-.36,-.12,y)){cloth=vec3(.024,.022,.028);gloss=.5;}
   }
   if(shoe){cloth=vec3(.008);gloss=.16;}
   diffuseColor.rgb=cloth*(.35+.75*ao)*(cloth.r>.2?.9+.18*thread.g:.72+.56*thread.g);
  }else{
   vec3 arm=vec3(abs(vRest.x),vRest.yz);
   // Along the forearm, 0 at the elbow and 1 at the wrist.
   vec3 bone=uWrist-uElbow;float along=dot(arm-uElbow,bone)/dot(bone,bone);
   bool sleeve=coat&&abs(vRest.x)>.2&&along>.0;
   float gold=0.;
   // Cloth is cut round the chest, round the upper arm and round the forearm.
   vec3 way=along>0.?normalize(bone):uArm,off=arm-uElbow;
   vec3 fore=normalize(vec3(0.,0.,1.)-way*way.z);
   vec2 p=abs(vRest.x)>.235?vec2(atan(dot(off,cross(way,fore)),dot(off,fore))*.055,dot(off,way))
    :vec2(atan(vRest.x,vRest.z+.08)*.16,vRest.y);
   if(coat&&uWar<.5){
    diffuseColor.rgb=velvet(p,facing*facing,thread,gold);nap=1.;
    if(sleeve){
     // Couched gold thread on the cuff, and buttons to the elbow.
     float cuff=smoothstep(.77,.785,along);
     float lace=.5+.5*sin(along*150.)*sin(atan(arm.y-uWrist.y,arm.z-uWrist.z)*9.);
     gold=mix(gold,.45+.55*lace,cuff);
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.29,.075)*(.65+.6*thread.g),gold);
    steel=.8*gold;gloss=mix(.88,.42,gold);dent+=.0006*gold;
   }else if(coat){
    float relief;
    diffuseColor.rgb=mail(p,relief);
    steel=.8;gloss=.44+.2*smoothstep(.15,.5,fwidth(p.y)*78.);dent+=relief;
    if(sleeve&&along>.42){
     // Boiled leather over the forearm, laced.
     float lace=lump((fract(along*9.)-.5)/.12);
     diffuseColor.rgb=vec3(.052,.026,.014)*(.7+.5*turnGrain(vRest*90.))*(1.-.4*lace);
     steel=0.;gloss=.52;dent+=-.0008*lace+.0004*turnGrain(vRest*140.);
    }
   }else if(vRest.y<-.47){
    // Soft boots to the knee, creased at the ankle.
    float fold=sin(vRest.y*150.+3.*turnGrain(vRest*22.))*smoothstep(-.7,-.84,vRest.y);
    float hide=turnGrain(vRest*160.);
    diffuseColor.rgb=mix(vec3(.105,.019,.013),vec3(.034,.02,.013),uWar)*(.75+.4*hide)*(1.+.2*fold);
    gloss=.44;dent+=.0016*fold+.0002*hide;
    if(vRest.y>-.5){diffuseColor.rgb=mix(vec3(.4,.23,.065),diffuseColor.rgb,uWar);steel=.7*(1.-uWar);}
   }else{diffuseColor.rgb=mix(vec3(.1,.005,.01),vec3(.034,.022,.02),uWar)*(.6+.7*thread.g);}
   diffuseColor.rgb*=.3+.78*ao;
   // Colour goes before the cloth does.
   float grey=dot(diffuseColor.rgb,vec3(.4,.5,.1));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(grey*.72,grey*.75,grey*.9),.82*uDrain);
  }
 }
 burn+=seam(front)*(eyes||hair||(skin&&x<.3)?0.:1.);`
        )
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=gloss;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor=steel;')
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\n if(dent!=0.)normal=dented(normal,vViewPosition,gl_FrontFacing?1.:-1.,dent);'
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
 if(flush>0.){
  // Light that went in and came out red a little further on.
  vec3 lit=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.004));
  float level=dot(lit,vec3(.33));
  vec3 bleed=mix(vec3(.16,.035,.012),vec3(.05,.035,.045),uDrain)*level/(1.+7.*level*level);
  reflectedLight.directDiffuse+=diffuseColor.rgb*bleed*2.2;
 }`
        )
        .replace(
          '#include <opaque_fragment>',
          `float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
 vec3 around=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
 outgoingLight+=diffuseColor.rgb*(.05+.2*rim)+vec3(.012,.014,.02)*rim*(1.-flush)+burn;
 // Velvet is brightest where it turns away.
 outgoingLight+=nap*rim*(around*2.4+diffuseColor.rgb*.25);
 #include <opaque_fragment>`
        )
  }
  return m
}
