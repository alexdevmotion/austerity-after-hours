import * as T from 'three'
import asphalt from '../materials/asphalt_04_diff.webp?url'
import paving from '../materials/concrete_pavement_02_diff.webp?url'
import asphaltBump from '../materials/asphalt_04_nor_gl.webp?url'
import pavingBump from '../materials/concrete_pavement_02_nor_gl.webp?url'

const fragmentShader = /*glsl*/ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec3 world;
varying vec4 proj;
uniform sampler2D grain, mirror, asphalt, paving, asphaltBump, pavingBump, lampMask;
uniform float wet,dusk,time,storm;
uniform vec3 car,fogTint;
uniform vec2 lights;
uniform float lamps;
uniform vec4 fire[3],patrol;
float stripe(float d,float w){float f=min(.35,fwidth(d)*.55); return 1.-smoothstep(w-f,w+f+.005,abs(d));}
float noise(vec2 p){return texture2D(grain,p/512.).g;}
float square(float x){return x*x;}
vec3 pool(vec2 p,vec2 origin,float scale,vec3 color){
  float d=distance(p,origin);
  return color*scale/(1.+d*d*.74);
}
void main(){
  vec2 p=world.xz;
  vec2 axis=abs(mod(p+50.,100.)-50.);
  float r=min(axis.x,axis.y), s=max(axis.x,axis.y);
  vec3 eye=cameraPosition-world;
  float range=length(eye);
  eye/=max(.01,range);
  float road=stripe(r,7.99);
  float joint=stripe(r-8.,.152);
  vec2 uv0=p/4.87, uv1=p/2.95;
  vec3 stone=texture2D(paving,uv1).rgb;
  vec3 tar=texture2D(asphalt,uv0).rgb;
  vec2 grit=mix(texture2D(pavingBump,uv1).rg,texture2D(asphaltBump,uv0).rg,road)-.5;
  float broad=noise(p*.83);
  float mid=noise(p*3.2);
  float fine=noise(p*13.8);
  float flecks=noise(p*98.);
  float below=noise(p*.24)*.79+mid*.15+fine*.06;
  float puddle=smoothstep(.57,.635,below+.24*(broad-.5));
  float wear=smoothstep(.17,.95,mid*.42+flecks*.66+fine*.14);
  float shade=.58+.44*broad+.21*mid;
  float curb=stripe(r-7.83,.56);
  vec3 base=mix(stone*stone*.51,tar*tar*.43,road);
  base=mix(base,vec3(.215,.20,.163)*(.64+.76*fine),joint);
  base*=shade*(1.-.44*curb)*(1.-.56*puddle);
  // Rubber, gutter grime, old patch repairs, wheel paths and worn road paint.
  float tire=max(stripe(abs(r-2.)-.72,.225),stripe(abs(r-5.62)-.72,.21));
  base*=1.-.14*tire*road*smoothstep(8.,18.,s);
  float lane=max(stripe(r-4.,.065)*step(2.9,mod(s,6.)),stripe(r-7.57,.076));
  float middle=stripe(r-.15,.058);
  float zebra=stripe(s-10.6,1.42)*step(.42,mod(r,.90))*step(r,7.6);
  float stop=stripe(s-13.35,.17)*step(r,7.6);
  float tracks=stripe(abs(abs(p.y-100.)-2.)-.716,.058);
  float line=max(max(lane,middle)*smoothstep(12.,13.,s),max(stop,zebra));
  base=mix(base,vec3(.52,.46,.36),line*wear*(.52+.37*mid));
  base=mix(base,vec3(.21,.175,.152),tracks);
  vec2 swell=texture2D(grain,p*.014+time*vec2(.007,-.002)).rg-.5;
  vec2 bump=grit*(1.12-.93*puddle)+swell*(.019+.061*puddle);
  vec3 normal=normalize(vec3(bump.x,1.,bump.y));
  float fres=pow(1.-clamp(dot(normal,eye),0.,1.),2.);
  float occlusion=getShadowMask();
  float sun=saturate(dot(normal,normalize(vec3(-.5,.6,-1.))))*occlusion;
  vec3 irradiance=vec3(.42,.52,.62)+vec3(1.,.53,.237)*sun*1.35;
  irradiance=mix(irradiance,vec3(.175,.245,.37)+sun*vec3(.29,.17,.126),dusk);
  base*=irradiance+vec3(.66,.79,1.)*storm;
  vec2 uv=proj.xy/max(proj.w,.001)*.5+.5;
  float spread=(.003+.013*(1.-puddle))*(1.-smoothstep(16.,110.,range));
  uv+=bump*vec2(.072,.24)*(.38+.62*road);
  vec3 ref=texture2D(mirror,uv).rgb*.44;
  ref+=texture2D(mirror,uv+vec2(.001,.002+spread)).rgb*.28;
  ref+=texture2D(mirror,uv-vec2(.001,.002+spread)).rgb*.28;
  float shine=mix(.19,.62,road)*(.16+.96*puddle)*(.13+.87*fres);
  base+=mix(vec3(.21,.215,.24),ref,wet)*shine;
  float glint=pow(max(0.,dot(normal,normalize(eye+normalize(vec3(-.08,.14,-1.))))),90.);
  base+=vec3(.72,.39,.19)*glint*(.16+puddle)*occlusion*(1.-.94*dusk);
  float along=mod(s,33.33333)-16.66666;
  float lampDist=length(vec2((r-6.4)*1.3,along));
  // Same order as obstacles.ts: boulevard, 33 m segment, side, axis.
  bool vertical=axis.x<axis.y;
  vec2 street=vertical?p:p.yx;
  float boulevard=floor(street.x*.01+.5);
  float side=step(100.*boulevard,street.x);
  float lamp=(floor(street.y*.03)+12.)*4.+side*2.+(vertical?0.:1.);
  float activeLamp=texture2D(lampMask,(vec2(lamp,4.+boulevard)+.5)/vec2(96.,9.)).r;
  base+=vec3(1.,.367,.079)*.15*exp(-lampDist*.49)*(.42+fine)*activeLamp;
  vec2 beam=mat2(cos(car.z),sin(car.z),-sin(car.z),cos(car.z))*(p-car.xy);
  float ahead=-beam.y-lights.y;
  base+=vec3(1.,.77,.44)*lamps*smoothstep(-.6,.56,ahead)*exp(-max(0.,ahead)*.137)*exp(-square((abs(beam.x)-lights.x)/(.71+abs(ahead)*.24)))*(.47+fine)*1.24;
  for(int i=0;i<3;i++){
    base+=pool(p,fire[i].xy,fire[i].z,vec3(1.,.24,.033))*(.48+.38*wear);
  }
  vec3 color=mix(vec3(.08,.14,1.),vec3(1.,.03,.004),patrol.w);
  base+=pool(p,patrol.xy,patrol.z,color);
  base=mix(base,fogTint,smoothstep(18.,224.,range));
  gl_FragColor=vec4(base,1.);
  #include <colorspace_fragment>
}`

export function ground(
  grain: T.Texture,
  mirror: T.Texture,
  reflection: T.Matrix4,
  dusk: { value: number },
  fogTint: T.Color,
  lampMask: T.Texture
) {
  const loader = new T.TextureLoader()
  const map = (url: string) => {
    const tex = loader.load(url)
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.anisotropy = 4
    return { value: tex }
  }
  const fire = [new T.Vector4(), new T.Vector4(), new T.Vector4()]
  const uniforms = {
    ...T.UniformsUtils.clone(T.UniformsLib.lights),
    grain: { value: grain },
    mirror: { value: mirror },
    reflection: { value: reflection },
    dusk,
    wet: { value: 1 },
    car: { value: new T.Vector3() },
    lamps: { value: 0 },
    lampMask: { value: lampMask },
    time: { value: 0 },
    lights: { value: new T.Vector2() },
    fogTint: { value: fogTint },
    storm: { value: 0 },
    fire: { value: fire },
    patrol: { value: new T.Vector4() },
    asphalt: map(asphalt),
    paving: map(paving),
    pavingBump: map(pavingBump),
    asphaltBump: map(asphaltBump),
  }
  const material = new T.ShaderMaterial({
    uniforms,
    lights: true,
    vertexShader: /*glsl*/ `
      #include <common>
      #include <shadowmap_pars_vertex>
      uniform mat4 reflection; varying vec3 world; varying vec4 proj;
      void main(){
        vec3 transformedNormal=normalMatrix*normal;
        vec4 worldPosition=modelMatrix*vec4(position,1.);
        world=worldPosition.xyz;
        proj=reflection*worldPosition;
        gl_Position=projectionMatrix*viewMatrix*worldPosition;
        #include <shadowmap_vertex>
      }`,
    fragmentShader,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(1080, 1080).rotateX(-Math.PI / 2), material)
  mesh.receiveShadow = true
  mesh.name = 'Wet asphalt & pavement'
  return { mesh, uniforms }
}
