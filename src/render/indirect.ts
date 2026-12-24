import { airShader } from './air.ts'
import { headlampShader } from './headlamps.ts'

/** A small screen-space gather in scene-linear light. Reconstruct the
 * visible half of the neighbourhood from the existing depth buffer. The
 * three colour channels carry reflected light, alpha carries obscurance.
 * No normal target, scene redraw or material override is required. */
export const indirectShader = /* glsl */ `
  varying vec2 uv0;
  uniform sampler2D image, zBuffer;
  uniform vec2 pixel, scale;
  uniform vec2 clipDepth;
  uniform float details;
  ${airShader}
  ${headlampShader}
  float eyeZ(vec2 uv) {
    return 1./mix(clipDepth.x,clipDepth.y,texture2D(zBuffer,uv).r);
  }
  vec3 unproject(vec2 uv) {
    return vec3((uv*2.-1.)*scale,-1.)*eyeZ(uv);
  }
  // With a centred derivative a person on the edge of a building inherits
  // a normal from the building. Use the closer sample on each axis.
  vec3 along(vec3 p, vec2 uv, vec2 v) {
    vec3 a=p-unproject(uv-v);
    vec3 b=unproject(uv+v)-p;
    return abs(a.z)<abs(b.z)?a:b;
  }
  void main() {
    vec2 uv=(floor(uv0/pixel)+.5)*pixel;
    vec3 p=unproject(uv);
    float z=-p.z;
    gl_FragColor=vec4(0.);
    if(z>104.)return;
    vec3 dx=along(p,uv,vec2(pixel.x,0.));
    vec3 dy=along(p,uv,vec2(0.,pixel.y));
    vec3 normal=normalize(cross(dx,dy));
    // Seats and shoes up close, the foot of a tree line further away.
    float breadth=1.+.016*z;
    float size=clamp(.895*breadth/(scale.y*pixel.y*z),4.,73.);
    float bias=max(.003,z*.00095);
    // Interleaved angles stay fixed when the game clock is paused.
    float turn=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec2 direction=vec2(cos(turn),sin(turn));
    float samples=details>1.?22.:13.;
    float blocked=0.;
    vec3 bounce=vec3(0.);
    for(int i=0;i<22;i++){
      if(float(i)>=samples)break;
      float ring=(float(i)+.5)/samples;
      float r=2.+size*ring*ring;
      vec2 at=uv+floor(r*direction+.5)*pixel;
      direction=mat2(-.73737,-.67549,.67549,-.73737)*direction;
      if(any(lessThan(at,pixel)) || any(greaterThan(at,1.-pixel)))continue;
      vec3 v=unproject(at)-p;
      float d2=dot(v,v);
      float facing=max(0.,(dot(normal,v)-bias)*inversesqrt(d2+.00008)-.062);
      float w=facing*(1.-smoothstep(.018,2.4*breadth*breadth,d2));
      blocked+=w;
      if(w>0.){
        vec3 incoming=max(texture2D(image,at).rgb,vec3(0.));
        // Cap radiance before filtering. Keep a lit window or brake
        // lamp from spreading its colour across the whole pavement.
        bounce+=w*incoming/(1.+.39*max(incoming.r,max(incoming.g,incoming.b)));
      }
    }
    float strength=(1.-smoothstep(62.,104.,z))/samples;
    // Only the surface is in the corner, not the haze in front of it.
    if(airTint.w>.5)strength*=exp(-(airLayers.x+airLayers.z)*max(0.,z-airSun.w));
    gl_FragColor=vec4(bounce,min(blocked,.62*samples))*strength;
    gl_FragColor.rgb+=vec3(1.,.809,.504)*roadLight(p,normal)*(1.-smoothstep(48.,68.,z));
  }
`

// The low-resolution buffer follows silhouettes only approximately. Give
// precedence to samples on the same side of each change in depth.
export const resolveLight = /* glsl */ `
  uniform sampler2D indirect;
  uniform vec2 halfStep;
  void gatherLight(vec2 at,float center,float k,inout vec4 light,inout float sum) {
    float gap=abs(depth((floor(at/pixel)+.5)*pixel)-center);
    float delta=gap/(.034+.009*center);
    float w=k/(1.+delta*delta);
    light+=texture2D(indirect,at)*w;
    sum+=w;
  }
  vec3 lit(vec3 c,vec2 uv,float z) {
    vec2 g=uv/halfStep-.5;
    vec2 f=fract(g);
    vec2 here=(floor(g)+.5)*halfStep;
    vec4 lights=vec4(0.);
    float count=0.;
    gatherLight(here,z,(1.-f.x)*(1.-f.y),lights,count);
    gatherLight(here+vec2(halfStep.x,0.),z,f.x*(1.-f.y),lights,count);
    gatherLight(here+vec2(0.,halfStep.y),z,(1.-f.x)*f.y,lights,count);
    gatherLight(here+halfStep,z,f.x*f.y,lights,count);
    lights/=max(.035,count);
    vec3 ambient=1.-vec3(1.43,1.34,1.18)*min(lights.a,.48);
    vec3 bleed=lights.rgb*(.056+.42*sqrt(min(vec3(1.),max(c,vec3(0.)))));
    return c*ambient+bleed;
  }
  uniform sampler2D mirrored;
  void gatherGloss(vec2 at,float center,float k,inout vec4 light,inout float sum) {
    float gap=abs(depth((floor(at/pixel)+.5)*pixel)-center);
    float delta=gap/(.05+.02*center);
    float w=k/(1.+delta*delta);
    light+=texture2D(mirrored,at)*w;
    sum+=w;
  }
  vec3 glossy(vec3 c,vec2 uv,float z) {
    vec2 g=uv/halfStep-.5;
    vec2 f=fract(g);
    vec2 here=(floor(g)+.5)*halfStep;
    vec4 light=vec4(0.);
    float count=0.;
    gatherGloss(here,z,(1.-f.x)*(1.-f.y),light,count);
    gatherGloss(here+vec2(halfStep.x,0.),z,f.x*(1.-f.y),light,count);
    gatherGloss(here+vec2(0.,halfStep.y),z,(1.-f.x)*f.y,light,count);
    gatherGloss(here+halfStep,z,f.x*f.y,light,count);
    light/=max(.02,count);
    return c*(1.-min(1.,light.a))+light.rgb;
  }
`
