import { airShader } from '../../render/air.ts'

/** What bodywork and shop windows mirror. Select the depot with Three's
 * existing fog variant. A car leaving the garage for the street needs no
 * additional material or render pass.
 *
 * `surroundings` is the sharp picture for lacquer, chrome and glass, with the
 * facades, trees and lamps of `StreetProfile` and the wooded ridges of
 * `Skyline`. `dimly` is what remains of it on rough surfaces and far away, and
 * `mirrored` picks one of the two. PLAIN leaves out the ridges, trees and lamp posts.
 * Sky and haze are Film's, so a car never mirrors weather that is not there. */
export const reflections = /* glsl */ `
uniform vec4 weather; // clock, night, lightning, snow
uniform vec4 terrain; // road level, share of forest, mud on the road, preset
#ifdef FOG_EXP2
vec3 crisp(vec3 p, vec3 r) {
  // Paired fluorescent tubes hang 5.73 metres up, above the inspection bays.
  vec2 roof = p.xz + r.xz * ((5.73-p.y)/max(r.y,.04));
  float bay = abs(mod(roof.x+3.415,6.83)-3.415);
  float row = abs(mod(roof.y+.88,4.24)-2.12);
  float strip = abs(row-.147);
  float above = smoothstep(.16,.36,r.y)*(1.-smoothstep(6.6,7.8,abs(roof.y)));
  float tube = (1.-smoothstep(.032,.086,strip))*(1.-smoothstep(1.59,1.71,bay));
  float holder = (1.-smoothstep(.29,.34,row))*(1.-smoothstep(1.67,1.78,bay));
  vec3 ceiling = mix(vec3(.104,.122,.128),vec3(.023,.026,.027),holder);
  ceiling += vec3(1.,.844,.666)*(tube*4.8+.51*exp(-bay*bay*.27-row*row*3.1));

  // The door frames, warm inspection lamps and upper bank of wired glass.
  vec2 wall = p.xy + r.xy*((6.15-p.z)/max(.04,abs(r.z)));
  float x = abs(mod(wall.x+5.1,10.2)-5.1);
  float opening = 1.-smoothstep(2.74,2.85,x);
  float sill = 1.-smoothstep(.72,.86,abs(wall.y-6.47));
  float panes = smoothstep(.012,.065,abs(mod(x+.23,.46)-.23))*smoothstep(.02,.07,abs(wall.y-6.44));
  float lamp = (1.-smoothstep(1.21,1.34,abs(wall.y-3.23)));
  float band = abs(x-3.13);
  vec3 gate = mix(vec3(.098,.090,.072),vec3(.029,.044,.055),opening);
  gate += vec3(.79,1.,1.16)*opening*panes*sill*1.72;
  gate += vec3(1.,.55,.25)*lamp*(4.4*(1.-smoothstep(.027,.084,band))+.59*exp(-band*band*9.));
  // Cool side daylight and amber spill from the two work lamps.
  vec2 side = p.zy + r.zy*((6.-sign(r.x)*p.x)/max(.04,abs(r.x)));
  vec3 tint = r.x<0.?vec3(.49,.819,1.):vec3(1.,.60,.31);
  vec2 q = abs(side-vec2(0.,2.82));
  float high = (1.-smoothstep(.62,.85,q.y))*(1.-smoothstep(4.5,4.68,q.x));
  float mullion = smoothstep(.026,.106,abs(mod(q.x+.86,1.72)-.86));
  vec3 daylight = tint*(.089+high*(.21+1.51*mullion)+.32*exp(-q.y*q.y*.46));
  vec3 light = mix(gate,daylight,smoothstep(.86,1.06,abs(r.x)-abs(r.z)+.75));
  light = mix(light,ceiling,above);
  vec3 spill = p-vec3(sign(r.x)*3.81,2.26,4.86);
  light += tint*4.2*pow(max(0.,dot(-normalize(spill),r)),85.);
  return mix(vec3(.029,.034,.039),light,smoothstep(-.32,.08,r.y));
}
const vec3 rimLight = vec3(.14);
vec3 soft(vec3 r) {
  return mix(vec3(.03,.034,.038),vec3(.21,.215,.21)+vec3(.06,.03,0.)*r.x,smoothstep(-.5,.6,r.y));
}
float streetDamp() {return 0.;}
vec3 surroundings(vec3 p, vec3 r) {return crisp(p,r);}
vec3 dimly(vec3 p, vec3 r) {return soft(r);}
vec3 mirrored(vec3 p, vec3 r, bool sharp) {return sharp ? crisp(p,r) : soft(r);}
#else
#if defined(USE_FOG)
#define OPEN_AIR
${airShader}
#endif
uniform sampler2D cloudFront,streetProfile,skyline;
uniform vec2 streetOrigin;
uniform vec4 daylight; // three-dimensional solar direction and midday weight

vec3 horizonLight(vec3 ray) {
  #ifdef OPEN_AIR
    if(airTint.w>.5)return airlight(normalize(vec3(ray.x,max(0.,ray.y)*.3,ray.z)));
  #endif
  return mix(mix(vec3(.5,.4,.32),vec3(.391,.471,.538),daylight.w),vec3(.035,.04,.055),weather.y);
}
vec3 overhead() {
  #ifdef OPEN_AIR
    if(airTint.w>.5)return airZenith.rgb;
  #endif
  return mix(vec3(.2,.24,.29),vec3(.012,.018,.034),weather.y);
}
float streetDamp() {
  #ifdef OPEN_AIR
    return airStreet.x;
  #else
    return 0.;
  #endif
}
float overcast() {
  #ifdef OPEN_AIR
    return airZenith.w;
  #else
    return .5;
  #endif
}
// Haze over a short way, where the height of the ray hardly matters.
float hazeAlong(float metres) {
  #ifdef OPEN_AIR
    float x = (airLayers.x+airLayers.z)*max(0.,metres-airSun.w);
  #else
    float x = .004*metres;
  #endif
  return 1.-1./(1.+x*(1.+.5*x));
}

// Light of the low sky along the ray in hand. Every part of the picture needs
// it, so it is looked up once for each ray.
vec3 rimLight = vec3(0.);

/** The same cloud sheet as sky.ts, without its stars and small wisps. */
vec3 skyLight(vec3 ray, float az) {
  float h = max(.001,ray.y);
  vec2 uv = vec2(az+.11+.000107*weather.x,.496+h*(.2823+h*h*(.037+.0227*h*h)));
  float light = dot(textureLod(cloudFront,uv,1.5).rgb,vec3(.29,.57,.14));
  float glow = smoothstep(.6,.92,light);
  float dense = 1.-smoothstep(.449,.674,light);
  float day = daylight.w, solar = length(daylight.xyz-ray);
  vec3 zenith = overhead();
  vec3 sky = mix(zenith*1.15,mix(vec3(.07,.09,.122),vec3(.105,.18,.27),day),dense*.7);
  sky = mix(sky,mix(vec3(1.13,.554,.302),vec3(1.38,1.39,1.41),day),glow*.62);
  vec3 warm = mix(vec3(1.,.51,.167),vec3(1.,.86,.655),day);
  float halo = exp(-solar*7.);
  sky += warm*halo*(.65+2.15*halo*halo)*(1.-.86*dense);
  if(weather.y>0.) {
    vec3 late = vec3(.012,.018,.036)+vec3(.024,.024,.033)*(glow*1.5-.6*dense);
    float moon = length(normalize(vec3(.36,.429,-1.))-ray);
    late += vec3(.76,.944,1.15)*(1.-smoothstep(.03,.05,moon))*(1.-.8*dense);
    sky = mix(sky,max(late,0.),weather.y);
  }
  sky = mix(sky,vec3(.295,.391,.475)*(light+.369),weather.w*(.72-.53*weather.y)*(1.-.82*weather.y));
  sky = mix(sky,zenith*(.62+.7*light),.93*smoothstep(0.,.6,overcast()));
  sky += weather.z*vec3(.62,.72,.95)*light;
  #ifdef OPEN_AIR
    if(airTint.w>.5)return mix(sky,rimLight,airBand(ray.y));
  #endif
  return mix(rimLight,sky,smoothstep(0.,.3,h));
}

/** Tarmac or track under the horizon. The car stands in its own shade, and
 * the wet road far away carries the sky on to the panels. */
vec3 roadLight(vec3 p, vec3 r) {
  float down = max(.02,-r.y);
  float metres = max(0.,p.y-terrain.x)/down;
  vec3 dome = mix(overhead()+rimLight*.55,vec3(.10,.128,.172)*.5,weather.y);
  vec3 earth = mix(vec3(.052,.052,.054),vec3(.066,.055,.038),terrain.y);
  earth = mix(earth,vec3(.55,.6,.66),weather.w*.8);
  vec3 light = earth*dome*2.1;
  float skim = 1.-min(1.,down), sheen = skim*skim;
  sheen *= sheen*skim*(.05+.5*streetDamp());
  light = mix(light,rimLight,min(.8,sheen+hazeAlong(metres)));
  return light*(1.-.72/(1.+metres*(.9+.6*metres)));
}

float wallRange(vec4 wall, vec2 origin, vec2 direction) {
  return (wall.z-dot(wall.xy,origin))/max(dot(wall.xy,direction),.015);
}

vec3 facadeLight(vec3 p, vec3 ray, vec4 wall, float dist) {
  vec3 hit = p+ray*dist;
  hit.y -= terrain.x;
  float office = step(wall.w,0.);
  vec2 pane = vec2(dot(hit.xz,vec2(wall.y,-wall.x)),hit.y) / mix(vec2(2.64,3.2),vec2(2.63,3.64),office);
  vec2 q = abs(fract(pane)-.5);
  vec2 id = floor(pane);
  float lamp = fract(sin(dot(id,vec2(11.13,71.273)))*271.517);
  float cut = max(q.x,q.y);
  float window = 1.-smoothstep(.29+.151*office,.349+.131*office,cut);
  float beam = smoothstep(.37,.441,q.y)*(1.-office);
  float brick = fract(wall.z*.129+abs(wall.w)*.087);
  float sun = max(0.,-dot(wall.xy,daylight.xz))*(1.-.8*overcast())*(1.-weather.y);
  vec3 dome = mix(overhead()+rimLight*.6,vec3(.05,.06,.085),weather.y);
  vec3 base = mix(vec3(.21,.215,.22),vec3(.34,.275,.21),brick)*(dome+mix(vec3(1.5,.86,.42),vec3(1.25,1.12,.95),daylight.w)*sun*.8);
  base *= 1.+weather.z*.64;
  base *= 1.-beam*.39;
  vec3 paneTint = mix(vec3(.029,.058,.084),vec3(.145,.259,.356),lamp*office);
  paneTint *= 1.-weather.y*.65;
  paneTint += vec3(1.,.46,.167)*smoothstep(.78,.93,lamp)*(.18+weather.y*1.5);
  paneTint *= .68+.32*smoothstep(.012,.039,q.x);
  vec3 reflected = mix(base,paneTint,window);
  float shop = (1.-smoothstep(.149,.22,abs(hit.y-2.95)))*step(.427,brick);
  reflected += mix(vec3(.05,.42,.64),vec3(.83,.204,.052),step(.74,brick))*shop*(.35+.65*weather.y);
  return mix(reflected,rimLight,hazeAlong(dist));
}

/** Rock and forest along the horizon. Red is the slope up to the edge, green
 * its distance, blue the share of trees on it. */
vec3 ridge(vec3 r, float az, vec3 light) {
  vec4 rim = texture2D(skyline,vec2(az,.5));
  if(rim.r<.002)return light;
  float slope = r.y/max(.05,length(r.xz));
  vec2 wild = texture2D(oxide,vec2(az*21.,slope*2.2)).rg;
  float leaf = wild.x, tone = wild.y;
  float edge = rim.r*(1.+(leaf-.5)*(.16+.5*rim.b));
  float solid = smoothstep(edge+.02,edge-.04,slope);
  vec3 wood = mix(vec3(.022,.034,.014),vec3(.15,.078,.022),smoothstep(.5,.72,tone))*(.35+1.4*leaf);
  vec3 stone = vec3(.105,.105,.098)*(.5+leaf);
  vec3 dome = mix(overhead()*1.6+rimLight*.8,vec3(.05,.06,.085),weather.y);
  vec3 near = mix(stone,wood,rim.b)*dome;
  #ifdef OPEN_AIR
    near = mix(near,rimLight,1.-exp(-airMass(r.y,rim.g)));
  #endif
  return mix(light,near,solid*step(-.02,r.y));
}

vec3 soft(vec3 r) {
  float up = smoothstep(-.35,.5,r.y);
  vec3 low = mix(vec3(.05,.05,.052),vec3(.4,.44,.48),weather.w*.8)*(overhead()+rimLight*.6);
  vec3 high = mix(rimLight,overhead()*1.1,smoothstep(0.,.8,r.y))*(1.-.55*terrain.y);
  return mix(low,high,up);
}

vec3 crisp(vec3 p, vec3 r) {
  float az = atan(r.x,-r.z)*.15915494+.5;
  float dusk = weather.y;
  vec3 light = r.y<.012 ? roadLight(p,r) : vec3(0.);
  if(r.y>-.012) {
    vec3 high = skyLight(r,az);
    #ifndef PLAIN
      if(terrain.y>0.)high = ridge(r,az,high);
    #endif
    light = mix(light,high,smoothstep(-.012,.012,r.y));
  }
  // The projection is local to the player. Fade back to distant sky and
  // tarmac for the rest of the traffic instead of reflecting through walls.
  vec2 offset = p.xz-streetOrigin;
  float nearby = 1.-smoothstep(7.,19.,length(offset));
  if(nearby>0. && r.y>-.23) {
    vec2 sampleRay = r.xz + offset*.04;
    float u = atan(sampleRay.x,-sampleRay.y)*.15915494+.5;
    vec4 wall = texture2D(streetProfile,vec2(u,.16667));
    float d = wallRange(wall,p.xz,r.xz);
    float level = p.y-terrain.x;
    float h = level + d*r.y;
    if(h>abs(wall.w)) {
      wall = texture2D(streetProfile,vec2(u,.5));
      d = wallRange(wall,p.xz,r.xz);
      h = level + d*r.y;
    }
    float solid = smoothstep(0.,.85,abs(wall.w)-h)*smoothstep(-.15,.42,h);
    solid *= smoothstep(0.,1.2,d)*(1.-smoothstep(76.,119.,d));
    if(solid>0.) light = mix(light,facadeLight(p,r,wall,d),solid*nearby);

    #ifndef PLAIN
    vec4 object = texture2D(streetProfile,vec2(u,.83333));
    if(object.w>.5) {
      vec2 delta = object.xy-p.xz;
      float at = dot(delta,r.xz)/max(.001,dot(r.xz,r.xz));
      float side = length(r.xz*at-delta);
      float y = level+r.y*at;
      float trunk = (1.-smoothstep(.072,.18,side))*(1.-smoothstep(object.z-.14,object.z,y));
      float visible = nearby*smoothstep(0.,.25,y)*smoothstep(0.,.73,at);
      vec3 color = vec3(.028,.026,.025);
      if(object.w<1.5) {
        vec2 leaf = vec2(side,y-object.z*.767)*vec2(1.16,.99)/object.z;
        float twigs = texture2D(oxide,vec2(side,y)*.86).r;
        float crown = 1.-smoothstep(.306,.387,length(leaf)+.186*(twigs-.5));
        crown *= smoothstep(.19,.42,twigs)*(1.-.7*weather.w);
        color += vec3(.23,.105,.034)*crown*twigs*(1.-dusk*.68);
        light = mix(light,color,visible*max(crown,trunk));
      }else{
        vec2 lens = vec2(side,y-object.z);
        float halo = 1./(1.+2.4*dot(lens,lens));
        halo *= halo;
        vec3 hue = object.w>2.5?vec3(1.,.487,.155):vec3(.93,.083,.012);
        light = mix(light,color,visible*trunk);
        light += hue*(.25+1.65*dusk)*visible*(.23+2.*halo*halo)*halo;
      }
    }
    #endif
  }
  return light;
}
vec3 surroundings(vec3 p, vec3 r) {
  rimLight = horizonLight(r);
  return crisp(p,r);
}
vec3 dimly(vec3 p, vec3 r) {
  rimLight = horizonLight(r);
  return soft(r);
}
vec3 mirrored(vec3 p, vec3 r, bool sharp) {
  rimLight = horizonLight(r);
  return sharp ? crisp(p,r) : soft(r);
}
#endif
`
