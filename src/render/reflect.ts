import { airShader } from './air.ts'

/** 1 while the lens is below the decks of a ship: a ray that finds nothing
 * brings nothing back, though the day outside goes on. */
export const roofed = { value: 0 }

/** Reflections on wet and polished surfaces, traced in the finished picture.
 * Materials say how strongly they mirror through the alpha of the scene
 * target, see gloss.ts. Colour comes out premultiplied, alpha is the share of
 * the surface it replaces. A ray that leaves the frame falls back to the sky, or to nothing under a roof. */
export const reflectShader = /* glsl */ `
  varying vec2 uv0;
  uniform sampler2D image,zBuffer,grain;
  uniform vec2 pixel,scale,clipDepth;
  uniform float details,indoors,roofed;
  uniform mat3 eyeRotation;
  uniform vec3 eyeAt;
  ${airShader}
  float eyeZ(vec2 uv){return 1./mix(clipDepth.x,clipDepth.y,texture2D(zBuffer,uv).r);}
  vec3 unproject(vec2 uv){return vec3((uv*2.-1.)*scale,-1.)*eyeZ(uv);}
  vec2 project(vec3 p){return p.xy/(scale*max(.0001,-p.z))*.5+.5;}
  vec3 along(vec3 p,vec2 uv,vec2 v){
    vec3 a=p-unproject(uv-v);
    vec3 b=unproject(uv+v)-p;
    return abs(a.z)<abs(b.z)?a:b;
  }
  vec2 noise(vec2 p){return texture2D(grain,p/512.).rg-.5;}
  float border(vec2 uv){
    vec2 e=smoothstep(vec2(0.),vec2(.07,.09),uv)*(1.-smoothstep(vec2(.93,.95),vec2(1.),uv));
    return e.x*e.y;
  }
  vec3 radiance(vec2 at,float blur){
    vec3 c=texture2D(image,at).rgb*.4;
    c+=(texture2D(image,at+vec2(.3,1.)*blur).rgb+texture2D(image,at-vec2(.3,1.)*blur).rgb)*.3;
    return min(max(c,0.),vec3(5.));
  }
  void main(){
    gl_FragColor=vec4(0.);
    vec2 uv=(floor(uv0/pixel)+.5)*pixel;
    float dull=texture2D(image,uv).a;
    if(dull>.985)return;
    // Leaves write coverage where a road writes gloss. Their edges are one
    // pixel wide, a wet surface is not.
    dull=max(dull,max(texture2D(image,uv+vec2(pixel.x,0.)).a,texture2D(image,uv-vec2(pixel.x,0.)).a));
    dull=max(dull,max(texture2D(image,uv+vec2(0.,pixel.y)).a,texture2D(image,uv-vec2(0.,pixel.y)).a));
    float mirror=1.-min(1.,dull);
    if(mirror<.015)return;
    vec3 p=unproject(uv);
    float z=-p.z;
    if(z>260.)return;
    vec3 normal=normalize(cross(along(p,uv,vec2(pixel.x,0.)),along(p,uv,vec2(0.,pixel.y))));
    vec3 d=normalize(p);
    if(dot(normal,d)>0.)normal=-normal;
    vec3 world=eyeRotation*p+eyeAt;
    vec3 n=eyeRotation*normal;
    float rough=1.-mirror;
    float close=1.-smoothstep(6.,70.,z);
    float level=smoothstep(.6,.9,n.y);
    // Standing water is ruffled by wind and rain, damp tar by its own grit.
    vec2 drift=airStreet.y*vec2(.31,-.17);
    vec2 swell=noise(world.xz*1.7+drift)*.6+noise(world.zx*5.3-drift*2.1)*.4;
    vec2 grit=noise(world.xz*37.)+noise(world.xz*91.)*.7;
    n.xz+=level*(swell*(.009+.034*airZenith.w*mirror)+grit*rough*.085*close);
    n=normalize(n);
    normal=n*eyeRotation;
    float facing=clamp(-dot(d,normal),0.,1.);
    float fresnel=.045+.955*pow(1.-facing,mix(3.4,4.6,rough));
    vec3 r=reflect(d,normal);
    float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec3 sky=eyeRotation*r;
    sky.y=abs(sky.y);
    vec3 far=airSky(normalize(sky));
    float reach=min(90.,10.+z*2.4);
    if(r.z>0.)reach=min(reach,.94*z/r.z);
    vec3 q=p+r*reach;
    vec2 end=project(q);
    vec2 run=end-uv;
    // Stop at the edge of the frame, so no step is wasted outside it.
    vec2 room=mix((vec2(.002)-uv)/min(run,-.00001),(vec2(.998)-uv)/max(run,.00001),step(0.,run));
    float whole=min(1.,min(room.x,room.y));
    float from=1./z,to=1./max(.05,-q.z);
    float sure=0.,hit=0.,before=0.,at=0.,last=z;
    float count=details>1.?40.:18.;
    for(int i=0;i<40;i++){
      if(float(i)>=count)break;
      float s=(float(i)+.35+.65*dither)/count;
      s*=whole*mix(s,1.,.45);
      float rz=1./mix(from,to,s);
      float gap=rz-eyeZ(uv+run*s);
      if(gap>.015+.0016*rz&&gap<.35+.03*rz+1.6*abs(rz-last)){
        // A far road rises and dips by more than the ray clears it.
        vec3 v=vec3(((uv+run*s)*2.-1.)*scale,-1.)*rz-p;
        if(level<.5||(eyeRotation*v).y>.02+.004*z){hit=1.;at=s;break;}
      }
      before=s;last=rz;
    }
    vec3 found=far;
    if(hit>0.){
      for(int i=0;i<5;i++){
        float mid=.5*(before+at);
        float gap=1./mix(from,to,mid)-eyeZ(uv+run*mid);
        if(gap>.01)at=mid;else before=mid;
      }
      vec2 there=uv+run*at;
      sure=border(there);
      found=mix(far,radiance(there,pixel.y*(1.+26.*rough*at)),sure);
    }else if(r.z< -.02){
      // Hills and clouds are as good as infinitely far away.
      vec2 there=project(r*1000.);
      sure=border(there)*smoothstep(z,z*1.6+4.,eyeZ(clamp(there,.002,.998)));
      if(sure>0.)found=mix(far,radiance(there,pixel.y*(1.+18.*rough)),sure);
    }
    float share=mirror*fresnel*exp(-airMass(world.y-eyeAt.y,length(p)));
    share*=(1.-smoothstep(180.,260.,z))*mix(1.,sure,max(indoors,roofed));
    gl_FragColor=vec4(found*share,share);
  }
`

/** Performance has no spare pass. Damp ground takes the colour of the sky
 * above the horizon it points at, with nothing standing in it. */
export const sheenShader = /* glsl */ `
  uniform mat3 eyeRotation;
  uniform float roofed;
  vec3 sheen(vec3 c,float dull,vec2 uv,float d){
    if(dull>.985||roofed>.5)return c;
    vec3 ray=normalize(eyeRotation*vec3((uv-.5)*inverseLens,-1.));
    if(ray.y>-.004)return c;
    float share=(1.-dull)*(.045+.955*pow(1.+ray.y,4.))*exp(-airMass(ray.y*d,d));
    ray.y=-ray.y;
    return mix(c,airSky(ray)*.62,share*.8);
  }
`
