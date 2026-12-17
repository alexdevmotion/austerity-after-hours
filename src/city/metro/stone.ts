import * as T from 'three'
import { random } from '../atlas.ts'
import { escalator } from './stairs.ts'
import { print, printRoom } from './printing.ts'
import { linings } from './palette.ts'

// Four scales of periodic value noise in one sample. The texture and
// procedural stone are made only when the underground scene is opened.
function mineral() {
  const size = 256
  const pixels = new Uint8Array(size * size * 4)
  const rand = random(1968)
  for (const [channel, grid] of [256, 67, 22, 6].entries()) {
    const table = Float32Array.from({ length: grid * grid }, () => rand())
    const value = (i: number, j: number) => table[(i % grid) + (j % grid) * grid]
    for (let i = 0; i < size; i++)
      for (let j = 0; j < size; j++) {
        const x = (i * grid) / size,
          y = (j * grid) / size
        const u = Math.floor(x),
          v = Math.floor(y)
        const r = x - u,
          s = y - v
        const a = r * r * (3 - 2 * r),
          b = s * s * (3 - 2 * s)
        const p = value(u, v) * (1 - a) + value(u + 1, v) * a,
          q = value(u, v + 1) * (1 - a) + value(u + 1, v + 1) * a
        pixels[(j * size + i) * 4 + channel] = Math.round(255 * (p * (1 - b) + q * b))
      }
  }
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

const vary = `
  varying vec4 subwayPoint;
  varying float sectionOrigin;
  uniform vec4 metroLight;
  uniform vec4 metroStock;
  uniform float civilHour;
  uniform float metroStop;
  uniform sampler2D mineral;
  // A joint narrower than its footprint on screen loses contrast. It
  // should never become a band of moving black dots down the platform.
  float metroJoint(vec2 p,float width){
    vec2 g=abs(fract(p+.5)-.5);
    vec2 span=max(fwidth(p),vec2(.0002));
    vec2 dark=1.-smoothstep(vec2(width)-.55*span,vec2(width)+.55*span,g);
    vec2 m=dark*min(vec2(1.),vec2(2.4*width)/span);
    return max(m.x,m.y);
  }
  float slabShadow(vec2 p,vec2 halfSize){
    vec2 d=max(abs(p)-halfSize,0.);
    return 1./(1.+6.*dot(d,d));
  }
  float hand(vec2 point,float phase,float distanceOut,float width){
    vec2 dir=vec2(sin(phase),cos(phase));
    float l=clamp(dot(point,dir),-.124,distanceOut);
    return 1.-smoothstep(width,width+max(.005,fwidth(point.x)),length(point-dir*l));
  }
  float stripe(float d, float edge, float w){
    return 1.-smoothstep(edge,edge+w,abs(d));
  }
  float trainZ(float z,float s) {
    return (z-metroLight.z-(s>0.?metroStock.x:metroStock.y))*s;
  }
  // An analytic image of the silver side, lower red band and door openings.
  // Trace only from polished stone to the vertical plane of the coach.
  // No second render of the passengers or the moving carriages.
  vec3 carriage(vec3 base,vec3 p,vec3 ray,vec2 noise){
    float s=ray.x<0.?1.:-1.;
    float t=(4.09-s*p.x)/max(.01,abs(ray.x));
    float blur=.039+.021*t;
    float height=t*ray.y+noise.x*(.12+blur*1.63);
    if(height>=2.44||t>24.)return base;
    float z=trainZ(p.z-t*ray.z,s)+noise.y*(.14+blur*2.9);
    float whole=stripe(z+9.5,37.674,.37+blur);
    float pitch=abs(mod(z+9.5,19.)-9.5);
    float bay=min(abs(pitch-2.125),abs(pitch-6.375));
    float window=stripe(height-1.42,.317,.123+blur);
    float opening=stripe(bay,0.,.675*(s>0.?metroStock.z:metroStock.w)+.01);
    float red=stripe(height-.69,.091,blur+.051);
    float panes=1.-stripe(bay-.76,.079,.13+blur);
    vec3 sheet=mix(vec3(.246,.282,.312),vec3(.454,.038,.019),red);
    sheet=mix(sheet,mix(vec3(.059,.086,.102),vec3(.688,.499,.273),panes),window);
    sheet=mix(sheet,vec3(.108,.076,.056),opening);
    sheet*=1.-.83*smoothstep(8.95,9.428,pitch);
    float alpha=(.23+.16*pow(1.-ray.y,2.))*exp(-.037*t);
    return mix(base,sheet,whole*alpha*(1.-smoothstep(2.08,2.44,height)));
  }
  // A pair of warm travelling pools reaches the kerb ahead of the cab.
  // In the running tunnels p.z and metroLight.z both wrap by 360 metres.
  vec3 sweep(vec3 p){
    float s=p.x<0.?-1.:1.;
    float gap=-47.31-(p.z-(s>0.?metroStock.x:metroStock.y))*s;
    vec2 d=vec2(abs(abs(p.x)-5.64)-1.085,p.y-.19);
    float width=.41+.092*max(0.,gap);
    float radiance=1./(.47+.074*gap*gap+dot(d,d)/(width*width));
    return vec3(1.,.693,.341)*radiance*smoothstep(-1.28,.222,gap)*(1.-smoothstep(7.,15.,gap));
  }
`

const body = `
  vec3 p=subwayPoint.xyz;
  float origin=6.*floor(sectionOrigin/6.+.5);
  // 30 m is a common period of both noise scales and the tunnel lamps.
  // Removing whole periods keeps filtering identical across the wrap.
  float uvZ=p.z+mod(origin,30.);
  vec3 world=vec3(p.xy,p.z+(origin-metroLight.z));
  p.z+=origin;
  float type=subwayPoint.w;
  vec3 n=inverseTransformDirection(normal,viewMatrix);
  vec3 viewDelta=cameraPosition-world;
  vec3 ray=normalize(viewDelta);
  vec3 facing=abs(n);
  vec2 q=facing.y>.64?vec2(p.x,uvZ):vec2(facing.x>facing.z?uvZ:p.x,p.y);
  vec4 grain=texture2D(mineral,q*.5);
  vec4 grain2=texture2D(mineral,q.yx/10.);
  float dust=grain.x*.41+grain.y*.34+grain.z*.25-.5;
  float shell=grain.w*.45+grain2.z*.35+grain2.w*.2-.5;
  float inside=1.-smoothstep(53.,64.,abs(p.z));
  float angle=clamp(dot(ray,n),0.,1.);
  float side=abs(p.x);
  float lamps=.5+.5*cos(.78539816*p.z+.016*sin(.123*metroLight.x));
  if(metroStop<.5)lamps=.5-.5*cos(1.57079633*p.z);
  else if(metroStop>2.5)lamps=1.-lamps;
  float escape=1.-smoothstep(38.,50.,p.z);
  float under=max(0.,metroLight.y-p.y);
  float along=mod(p.z+4.,8.)-4.;
  float wing=abs(side-(metroStop<.5?2.39:metroStop>2.5?2.148:3.37));
  vec3 ice=vec3(.76,.87,1.);
  vec3 warm=vec3(1.,.823,.574);
  vec3 lampTint=mix(warm,ice,metroLight.w);
  float innerLight=(.69+(.187+.413*lamps)/(1.+.251*wing*wing))*(.741+.259*escape);
  float nearRail=smoothstep(2.8,4.13,side);
  float coachShade=stripe(trainZ(p.z,p.x<0.?-1.:1.)+9.5,37.38,1.08);
  vec3 colour=outgoingLight;
  if(type<1.5 || abs(type-9.)<.1 || abs(type-21.)<.1) {
    vec2 dims=type>20.5?vec2(.756,.62):vec2(1.02,1.22);
    vec2 tile=floor(q/dims);
    vec4 chip=texture2D(mineral, (tile+vec2(.5,.5))/256.);
    float vein=abs((grain.w-.5)*.49+(grain2.z-.5)*.64+(grain2.g-.5)*.32+.51*(chip.r-.5)+dust*.152);
    float stone=1.+.27*shell+.17*(chip.g-.5)-.115*exp(-11.*vein)-.102*exp(-83.*vein);
    stone+=(type<1.5?.71:.37)*dust+.083*(grain.y-.5);
    if(type<1.5)stone-=.33*smoothstep(.84,1.,grain.x);
    float groove=metroJoint(q/dims,type>20.5?.004:.003);
    if(type>8.5)stone*=1.-.49*groove;
    colour*=stone;
    // Reflected strips on the polished surface stay fixed to the roof
    // above the viewer as the camera moves. Rough aggregate blurs them.
    if(type>20.5 && facing.y>.72 && inside>.01){
      float y=max(.046,ray.y);
      float distanceUp=under/y;
      vec2 reflected=p.xz-ray.xz*distanceUp+vec2(grain.y-.5,dust)*(.31+distanceUp*.0011);
      float blur=.135+distanceUp*.025;
      float haze=exp(-distanceUp*.028);
      float rx=abs(reflected.x);
      float spread=smoothstep(.15,.83,rx);
      float halo=0.;
      if(metroStop<.5){
        float panel=stripe(rx-2.39,.54,blur)*stripe(mod(reflected.y,4.)-2.,.51,blur);
        float rail=stripe(rx-6.81,.062,blur);
        halo=panel+.51*rail;
      } else if(metroStop>2.5){
        halo=.36*stripe(rx-7.52,.092,blur);
        float travel=max(.2,(under-1.624)/y);
        vec2 pendant=p.xz-travel*ray.xz+vec2(dust,shell)*.499;
        float a=abs(pendant.x);
        halo+=stripe(min(abs(a-2.148),abs(a-5.923)),.129,blur)*stripe(mod(pendant.y,8.)-4.,.26,1.89*blur);
      }else{
        halo=.79*stripe(rx-3.40,.1,blur);
        if(metroStop>1.5)halo+=.5*stripe(rx-.88,.08,blur);
      }
      float ceiling=1.-smoothstep(45.,57.,abs(reflected.y));
      float fresnel=pow(1.-angle,3.);
      colour=carriage(colour,p,ray,vec2(dust,grain.y-.5));
      colour+=lampTint*(.41*halo+.046*(1.-spread))*haze*ceiling*(1.-.82*groove);
      colour+=ice*.117*fresnel*haze;
      colour*=1.-.317*nearRail*coachShade;
      vec2 bevel=q/dims;
      float glint=metroJoint(bevel-vec2(.008),.002);
      colour+=vec3(.074)*glint*(.337+fresnel);
      float contactShadow=slabShadow(vec2(side,along),vec2(.529,.604))*(1.-step(25.,p.z))*step(-50.,p.z);
      contactShadow=max(contactShadow,slabShadow(p.xz-vec2(0.,27.64),vec2(1.24,1.17)));
      contactShadow=max(contactShadow,slabShadow(p.xz-vec2(0.,49.81),vec2(2.39,6.7)));
      contactShadow=max(contactShadow,slabShadow(p.xz-vec2(0.,20.),vec2(.61,1.61)));
      vec2 seats=vec2(p.x,mod(p.z-4.,16.)-8.);
      if(p.z<16.&&p.z> -40.)contactShadow=max(contactShadow,slabShadow(seats,vec2(.61,1.59)));
      colour*=1.-.71*contactShadow;
      colour*=.92+.08*smoothstep(.03,.93,side);
    }
  } else if(abs(type-2.)<.3||abs(type-17.)<.3){
    float polished=pow(1.-angle,2.);
    float highlight=pow(max(0.,dot(reflect(-ray,n),normalize(vec3(.25,1.,-.3)))),19.);
    colour*=.96+.34*dust+.29*shell;
    colour+=mix(ice,warm,step(10.,type))*(.154*polished+.33*highlight);
  } else if(abs(type-4.)<.1){
    float slat=metroJoint(q*vec2(6.7,.58),.089);
    colour=(colour*3.48+vec3(.021,.022,.025))*(1.-.71*slat)*(1.+.15*dust);
    colour+=lampTint*.031*stripe(wing,.06,.38);
  } else if(abs(type-10.)<.1 || abs(type-16.)<.1){
    float fine=step(type,10.5);
    vec2 joints=mix(vec2(.304,.152),vec2(.035),fine);
    float ceramic=.9+.28*dust+.12*grain2.g+.22*shell;
    ceramic*=1.-.47*metroJoint(q/joints,.018+.022*fine);
    colour*=ceramic;
    colour+=lampTint*.11*pow(1.-angle,3.);
  } else if(abs(type-23.)<.1){
    float groove=metroJoint(vec2(p.x*52.,.5),.136);
    colour*=.94+.41*grain.r-.59*groove;
    colour+=.07*ice*(1.-angle);
  } else if(abs(type-18.)<.1){
    colour*=.941+.84*dust+.31*shell;
  } else {
    colour*=1.+.091*shell+.21*dust;
    if(abs(type-11.)<.2)colour+=ice*.123*pow(1.-angle,2.);
  }
  float floorBounce=smoothstep(.01,.95,p.y);
  float head=1.-smoothstep(1.42,3.8,under);
  float wash=.066+(.48+.48*lamps)*head*stripe(wing,.02,.751);
  if(abs(type-24.)<.1)wash+=.124;
  if(abs(type-9.)<.1&&side<.72)wash+=.158*head;
  float edgeDark=clamp(.268+abs(p.y)*.19,.23,.613);
  float sideGlow=.206*stripe(side-7.9,.05,1.04)*(.7+.5*lamps);
  float tint=.31+.23*lamps;
  float grime=1.-(.4+.26*shell)*(1.-floorBounce)*(1.-facing.y);
  float platformFill=mix(1.,.58,smoothstep(3.96,4.52,side));
  float edge=clamp(1.2-.81*max(.0,-p.y),.08,1.);
  colour=colour*mix(vec3(1.),lampTint,tint)*innerLight*grime*platformFill;
  colour+=diffuseColor.rgb*lampTint*(wash+sideGlow);
  colour*=.8+.2*edge;
  colour*=1.-coachShade*nearRail*edgeDark*smoothstep(4.03,4.48,side);
  if(abs(type-11.)<.2)colour+=vec3(.192,.091,.052)*pow(1.-angle,3.);
  // Alternating warm pools on the tunnel lining and a narrow reflection
  // on the running rails are periodic at the station-to-station seam.
  float dz=mod(uvZ+3.,6.)-3.;
  float dx=(p.x-sign(p.x)*5.64)-2.494;
  vec3 delta=vec3(dx,p.y-1.936,dz);
  float pool=1./(.21+.74*dot(delta,delta));
  vec3 tunnelTint=(ice*.124+warm*(.134+.68*pool))*(.89+.31*shell+.29*dust);
  vec3 dim=(diffuseColor.rgb+.009)*tunnelTint;
  if(abs(type-2.)<.25)dim+=ice*.016*stripe(dz,.2,1.87);
  outgoingLight=mix(dim,colour,inside);
  if(side>2.36)outgoingLight+=sweep(world)*(.167+diffuseColor.rgb);
  if(abs(type-3.)<.2 && inside<.1)outgoingLight=diffuseColor.rgb*2.1;
  else if(abs(type-3.)<.2){
    float flicker=.986+.014*sin(19.*metroLight.x+.261799388*p.z);
    outgoingLight=diffuseColor.rgb*mix(2.1,2.38,inside)*flicker;
  }else if(abs(type-8.)<.2) outgoingLight=diffuseColor.rgb*1.16+outgoingLight*.37;
  else if(abs(type-19.)<.2) outgoingLight=diffuseColor.rgb*3.5;
  else if(abs(type-20.)<.2) outgoingLight=diffuseColor.rgb*.61+outgoingLight*.34;
  #ifdef USE_MAP
    else if(abs(type-22.)<.2){
      vec2 face=(vMapUv-vec2(${(print.clock[0] + print.clock[2] * 0.5) / 4096},${1 - (print.clock[1] + print.clock[3] * 0.5) / 4096}))*${8192 / print.clock[2]};
      float hour=hand(face,civilHour*.523598776,.493,.045);
      float minute=hand(face,civilHour*6.283185307,.794,.026);
      outgoingLight=mix(diffuseColor.rgb*1.03,vec3(.017),max(hour,minute));
      outgoingLight=mix(vec3(.39,.024,.021),outgoingLight,smoothstep(.058,.081,length(face)));
    }
  #endif
`

export function stationStone() {
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    map: typeof document === 'undefined' ? null : printRoom(),
  })
  const lighting = { value: new T.Vector4() }
  const minerals = { value: mineral() }
  const clock = { value: 0 }
  const stop = { value: 0 }
  const coaches = { value: new T.Vector4(1000, 1000, 0, 0) }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.metroLight = lighting
    shader.uniforms.mineral = minerals
    shader.uniforms.civilHour = clock
    shader.uniforms.metroStop = stop
    shader.uniforms.metroStock = coaches
    shader.vertexShader =
      'attribute float finish; varying vec4 subwayPoint; varying float sectionOrigin; uniform vec4 metroLight;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      if(abs(finish-23.) < .1){
        float shift=fract(metroLight.x*1.579)*(abs(position.x)<.68?-1.:1.);
        transformed.z+=shift*${escalator.run};
        transformed.y=min(${escalator.total},transformed.y+shift*${escalator.rise});
      }
      vec4 site=vec4(transformed,1.);
      sectionOrigin=0.;
      #ifdef USE_INSTANCING
        site=instanceMatrix*site;
        sectionOrigin=modelMatrix[3].z+metroLight.z;
      #endif
      subwayPoint=vec4(site.xyz,finish);
    `
      )
    shader.fragmentShader =
      vary + shader.fragmentShader.replace('#include <opaque_fragment>', body + '\n#include <opaque_fragment>')
  }
  // Z is in the camera's moving frame, not relative to the station.
  function stock(index: number, z: number, open: number) {
    coaches.value.setComponent(index, z)
    coaches.value.setComponent(index + 2, open)
  }
  return {
    material,
    stock,
    update(index: number, time: number, travel: number, hour: number) {
      stop.value = index
      clock.value = hour
      lighting.value.set(time, linings[index].height, travel, [0.29, 0.81, 0.19, 0.52][index])
    },
  }
}
