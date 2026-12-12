import * as T from 'three'
import asphalt from '../materials/asphalt_04_diff.webp?url'
import paving from '../materials/concrete_pavement_02_diff.webp?url'
import asphaltBump from '../materials/asphalt_04_nor_gl.webp?url'
import pavingBump from '../materials/concrete_pavement_02_nor_gl.webp?url'
import { terrainFields, terrainSize } from '../fringe.ts'

const fragmentShader = /*glsl*/ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec3 world;
varying vec4 proj;
uniform sampler2D grain, mirror, asphalt, paving, asphaltBump, pavingBump, lampMask;
uniform sampler2D terrain;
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
  float radius=max(abs(p.x),abs(p.y));
  float eroded=smoothstep(404.,410.,radius+3.1*(broad-.5)+1.2*(mid-.5));
  line*=1.-eroded;
  tracks*=1.-eroded;
  base=mix(base,vec3(.52,.46,.36),line*wear*(.52+.37*mid));
  base=mix(base,vec3(.21,.175,.152),tracks);
  vec2 swell=texture2D(grain,p*.014+time*vec2(.007,-.002)).rg-.5;
  vec2 bump=grit*(1.12-.93*puddle)+swell*(.019+.061*puddle);
  float lake=0.;
  if(radius>408.){
    // Physics and the water shader use the same metre grid. A much smaller
    // wave runs up and down the mud without moving that collision contour.
    vec2 field=texture2D(terrain,p/${terrainSize}.+.5).rg;
    float depth=field.r*64.-32.;
    float path=field.g*16.;
    float patchwork=noise(p*.089);
    float verge=noise(p*.35);
    float sand=clamp(.65*patchwork+.45*verge+.24*mid-.1,0.,1.);
    float chipped=3.*(verge-.5)+2.4*(broad-.5)+1.2*(mid-.5)+.6*flecks;
    float wild=smoothstep(408.,410.,radius)*smoothstep(407.9,412.5,radius+1.54*chipped-1.56*road);
    float track=path+.43*chipped;
    float shoulder=mix(5.65,2.11,smoothstep(409.,425.,radius));
    float beaten=1.-smoothstep(shoulder-.88,shoulder+.74,track);
    float rut=1.-smoothstep(.085,.354,abs(path-.86+.047*chipped)+.05*chipped);
    beaten*=1.-.7*smoothstep(413.,426.,radius)*(1.-smoothstep(.23,.6,path))*smoothstep(.31,.73,sand);
    float broken=smoothstep(.45,.94,sand+.18*grit.y);
    float clump=smoothstep(.24,.81,sand+.42*grit.y+.24*(mid-.5));
    float thatch=texture2D(asphalt,vec2(p.x*.52,p.y*.19)).r;
    vec3 fieldColor=mix(vec3(.027,.036,.014),vec3(.118,.115,.039),clump);
    fieldColor=mix(fieldColor,vec3(.186,.107,.041),smoothstep(.47,.86,sand));
    fieldColor*=.28+.47*mid+.48*fine+.81*grit.y+thatch*.85;
    vec3 gravel=mix(vec3(.111,.087,.061),vec3(.23,.178,.12),sand);
    gravel*=.46+.47*mid+.74*fine+.63*grit.x;
    gravel+=.2*broken*tar*tar;
    vec3 meadow=mix(fieldColor,gravel*(1.-.52*rut),beaten);
    vec2 eddy=vec2(p.x*.56-time*.19,p.y*3.1+time*.33);
    float wave=noise(eddy)-.5;
    float ripple=noise(eddy*vec2(4.7,3.)+time*.91)-.5;
    float lineDepth=depth+chipped*.13+wave*.31+ripple*.18;
    float mud=smoothstep(-5.3,-.24,lineDepth+.63*chipped);
    float deck=1.-smoothstep(15.7,18.3,abs(p.y-350.-6.*sin(sign(p.x)*5.6)));
    wild=mix(wild,smoothstep(412.18,412.86,abs(p.x)),deck);
    float froth=1.-smoothstep(.03,.31,abs(lineDepth-.23));
    lake=smoothstep(-.075,.075,lineDepth);
    float deep=smoothstep(.03,5.,depth);
    vec3 bed=mix(vec3(.047,.036,.023),vec3(.042,.068,.069),.55+.45*wave);
    vec3 water=mix(bed,vec3(.015,.044,.055),deep)*(.84+.38*wave+.15*ripple);
    water+=vec3(.19,.168,.104)*froth*wear;
    meadow=mix(meadow,gravel*.34,mud);
    meadow=mix(meadow,water,lake);
    // Keep the entire palace apron paved, including the projector sightline.
    float court=step(p.y,0.)*(1.-smoothstep(91.,97.,abs(p.x)))*(1.-smoothstep(419.,428.,radius));
    meadow=mix(meadow,stone*stone*shade*.57,court);
    lake*=1.-court;
    float glaze=mix(.16*puddle,.61*puddle+.21*rut,beaten);
    glaze=mix(glaze,puddle,court);
    glaze=mix(glaze,.24+.53*puddle,mud);
    puddle=mix(puddle,mix(glaze,.92,lake),wild);
    road=mix(road,mix(.07,.31,beaten),wild);
    base=mix(base,meadow,wild);
    vec2 waterNormal=vec2(wave*.044+ripple*.036,ripple*.051+wave*.108);
    bump=mix(bump,grit*1.1*(1.-.85*puddle),wild);
    bump=mix(bump,waterNormal,lake);
  }
  vec3 normal=normalize(vec3(bump.x,1.,bump.y));
  float fres=pow(1.-clamp(dot(normal,eye),0.,1.),2.);
  float occlusion=getShadowMask();
  float sun=saturate(dot(normal,normalize(vec3(-.5,.6,-1.))))*occlusion;
  vec3 irradiance=vec3(.42,.52,.62)+vec3(1.,.53,.237)*sun*1.35;
  irradiance=mix(irradiance,vec3(.175,.245,.37)+sun*vec3(.29,.17,.126),dusk);
  base*=irradiance+vec3(.66,.79,1.)*storm;
  vec2 uv=proj.xy/max(proj.w,.001)*.5+.5;
  float spread=(.003+.013*(1.-puddle))*(1.-smoothstep(16.,110.,range));
  uv+=bump*vec2(.072,.24)*(.38+.62*road+lake*.88);
  vec3 ref=texture2D(mirror,uv).rgb*.44;
  ref+=texture2D(mirror,uv+vec2(.001,.002+spread)).rgb*.28;
  ref+=texture2D(mirror,uv-vec2(.001,.002+spread)).rgb*.28;
  float shine=mix(.19,.62,road)*(.16+.96*puddle)*(.13+.87*fres);
  shine=mix(shine,.21+.49*fres,lake);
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
  base+=vec3(1.,.367,.079)*.15*exp(-lampDist*.49)*(.42+fine)*activeLamp*(1.-smoothstep(406.,411.,radius));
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
  const terrain = new T.DataTexture(terrainFields(), terrainSize, terrainSize, T.RGFormat)
  terrain.magFilter = terrain.minFilter = T.LinearFilter
  terrain.needsUpdate = true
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
    terrain: { value: terrain },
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
  const mesh = new T.Mesh(new T.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2), material)
  mesh.receiveShadow = true
  mesh.name = 'Wet asphalt & pavement'
  return { mesh, uniforms }
}
