import { airShader } from './air.ts'

/** Sunlight through trees and between blocks. A short march through the haze
 * asks the two sun shadow maps whether each piece of air is lit. The fog in
 * every material already contains the average glow, so shade takes some of it
 * away and only the open beams add light. Alpha is the distance, for the
 * upsampling in the finish. */
export const shaftShader = /* glsl */ `
  varying vec2 uv0;
  uniform sampler2D zBuffer;
  uniform sampler2DShadow nearShade,wideShade;
  uniform mat4 nearMatrix,wideMatrix;
  uniform vec2 scale,clipDepth;
  uniform float details,wideWeight,beam;
  uniform mat3 eyeRotation;
  uniform vec3 eyeAt;
  ${airShader}
  float bayer(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
  float open(vec3 p){
    vec3 a=(nearMatrix*vec4(p,1.)).xyz;
    vec2 e=abs(a.xy-.5);
    float gap=cloudGap(a.xy);
    if(max(e.x,e.y)<.48&&a.z<1.)return gap*texture(nearShade,vec3(a.xy,a.z-.0004));
    if(wideWeight<.5)return gap;
    a=(wideMatrix*vec4(p,1.)).xyz;
    e=abs(a.xy-.5);
    if(max(e.x,e.y)>.49||a.z>1.)return gap;
    return gap*texture(wideShade,vec3(a.xy,a.z-.0009));
  }
  void main(){
    float z=1./mix(clipDepth.x,clipDepth.y,texture2D(zBuffer,uv0).r);
    vec3 ray=eyeRotation*vec3((uv0*2.-1.)*scale,-1.);
    float slant=length(ray);
    ray/=slant;
    float mu=dot(ray,airSun.xyz);
    float phase=airPhase(mu);
    float len=min(z*slant,details>1.?150.:110.);
    gl_FragColor=vec4(0.,0.,0.,z);
    if(beam<=0.)return;
    // A 4 by 4 pattern. Four bilinear taps in the finish average it out.
    float dither=.03+.25*bayer(gl_FragCoord.xy*.5)+bayer(gl_FragCoord.xy);
    float count=details>1.?24.:12.;
    float lit=0.,shaded=0.,from=0.;
    for(int i=0;i<24;i++){
      if(float(i)>=count)break;
      // Shorter steps near the lens, where a beam is widest on screen.
      float to=(float(i)+1.)/count;
      to=len*to*mix(to,1.,.35);
      float t=mix(from,to,dither);
      vec3 p=ray*t;
      vec2 fall=exp(-clamp(airLayers.yw*p.y,-6.,40.));
      float density=dot(airLayers.xz,fall);
      float amount=density*(to-from)*exp(-airMass(p.y,t));
      float sun=open(eyeAt+p);
      lit+=amount*sun;
      shaded+=amount*(1.-sun);
      from=to;
    }
    gl_FragColor.rgb=airGlow.rgb*phase*beam*(lit*.95-shaded*.92);
  }
`
/** Resolve in the finish. Reads four bilinear taps across the pattern. */
export const shaftResolve = /* glsl */ `
  uniform sampler2D shafts;
  uniform vec2 shaftStep;
  vec3 beams(vec2 uv,float z){
    vec4 sum=vec4(0.);
    for(int i=0;i<4;i++){
      vec4 s=texture2D(shafts,uv+(vec2(float(i&1),float(i>>1))*2.-1.)*shaftStep);
      float gap=abs(s.a-z)/(.6+.12*z);
      sum+=vec4(s.rgb,1.)/(1.+gap*gap*6.);
    }
    return sum.rgb/max(.0001,sum.a);
  }
`
