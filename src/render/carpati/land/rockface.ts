import { natural, surface } from '../../natural.ts'

/** The photographed surfaces of the pass. Reads start downloading here, so
 * call it when the region is built. */
export function photographs() {
  const crag = surface('crag'),
    moss = surface('moss'),
    rubble = surface('rubble')
  return {
    cragMap: { value: crag.diff },
    cragRelief: { value: crag.nor },
    mossMap: { value: moss.diff },
    turfMap: { value: surface('turf').diff },
    litterMap: { value: surface('litter').diff },
    rubbleMap: { value: rubble.diff },
    rubbleRelief: { value: rubble.nor },
  }
}
const per = (metres: number) => (1 / metres).toFixed(4)

/** GLSL for wet, fractured schist. `bare` returns the colour of the stone and
 * `rough` the world-space tilt of its surface. It needs `field` from the
 * paint and reads the crag twice: folds that carry from across the valley,
 * and the close grain that fades in near the eye. */
export const rockface = `
uniform sampler2D cragMap,cragRelief,mossMap,turfMap,litterMap,rubbleMap,rubbleRelief;
vec2 onFace(vec3 p,int axis){return axis==0?p.zy:axis==1?p.xz:p.xy;}
vec3 offFace(vec2 t,int axis){return axis==0?vec3(0.,t.y,t.x):axis==1?vec3(t.x,0.,t.y):vec3(t,0.);}
float shine(vec3 c){return dot(c,vec3(.3,.6,.1));}
// Two photographs on the faces that look at the stone most, not three.
vec4 cladding(vec3 p,int one,int two,float w,out vec3 tilt){
 vec2 a=onFace(p,one),b=onFace(p,two)+vec2(.37,.61);
 vec2 ax=dFdx(a),ay=dFdy(a),bx=dFdx(b),by=dFdy(b);
 vec3 c=vec3(0.);tilt=vec3(0.);
 if(w>.02){c+=w*textureGrad(cragMap,a,ax,ay).rgb;tilt+=w*offFace(textureGrad(cragRelief,a,ax,ay).xy*2.-1.,one);}
 if(w<.98){c+=(1.-w)*textureGrad(cragMap,b,bx,by).rgb;tilt+=(1.-w)*offFace(textureGrad(cragRelief,b,bx,by).xy*2.-1.,two);}
 return vec4(c,shine(c)*6.25);
}
vec3 bare(vec3 p,vec3 n,float away,out vec3 rough){
 vec3 m=abs(n);
 int one=m.x>m.y&&m.x>m.z?0:m.y>m.z?1:2;
 int least=m.x<m.y&&m.x<m.z?0:m.y<m.z?1:2;
 int two=3-one-least;
 float w=clamp((m[one]-m[two])*2.6+.5,0.,1.);
 // The beds dip to the south-east and split along their own plane.
 vec3 q=vec3(p.x,p.y*1.45+p.x*.34-p.z*.22,p.z);
 vec3 fold,grain=vec3(0.);
 vec4 broad=cladding(q*${per(natural.crag * 5.3)},one,two,w,fold);
 float near=1.-smoothstep(55.,150.,away);
 float body=broad.a;
 vec3 tone=broad.rgb;
 if(near>0.){
  vec4 close=cladding(q*${per(natural.crag)},one,two,w,grain);
  body*=mix(1.,close.a,near);
  tone=mix(tone,close.rgb,near*.6);
 }
 rough=fold*1.05+grain*near*.8;
 float across=one==0?p.z:p.x;
 float drift=field(vec2(across*.31,p.y*.045+across*.02)*2.);
 float iron=field(vec2(across*.17+p.y*.05,p.y*.11));
 // Grey mica schist, rusty where water has worked along a bed.
 vec3 stone=mix(vec3(shine(tone)),tone,.2)*vec3(.94,1.,.98)*.92;
 stone=mix(stone,stone*vec3(1.35,1.02,.72),smoothstep(.55,.8,iron)*.5);
 stone*=.35+.7*body;
 // Seeps run dark down the face and never quite dry.
 float upright=1.-smoothstep(.35,.72,m.y);
 float seep=smoothstep(.52,.74,drift)*upright;
 return stone*(1.-seep*(.52+.1*weather));
}
/** Moss holds on where water can rest: on top, and in the joints. */
vec3 overgrown(vec3 stone,vec3 p,vec3 n,vec3 rough,float damp,out float cover){
 vec3 m=abs(n);
 vec2 wall=m.x>m.z?p.zy:p.xy;
 float top=smoothstep(.62,.84,m.y);
 float rest=n.y+rough.y*.5+rough.x*.1;
 float patchy=field(p.xz*.31+p.y*.17)*.6+field(p.xz*1.3+p.y*.9)*.4;
 cover=smoothstep(.36,.6,rest*.66+patchy*.62-.2-.6*max(0.,shine(stone)-.1))*damp;
 if(cover<.01)return stone;
 vec3 green=vec3(0.);
 if(top>.01)green+=top*texture2D(mossMap,p.xz*${per(natural.moss)}).rgb;
 if(top<.99)green+=(1.-top)*texture2D(mossMap,wall*${per(natural.moss)}).rgb;
 vec3 pad=mix(vec3(shine(green)),green,.55)*mix(vec3(.36,.44,.17),vec3(.6,.55,.27),patchy);
 return mix(stone,pad,cover);
}
`
export const meadowTile = per(natural.turf),
  litterTile = per(natural.litter),
  rubbleTile = per(natural.rubble)
