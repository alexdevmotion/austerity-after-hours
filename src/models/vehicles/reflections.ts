/** Select the depot with Three's existing fog variant. A car leaving
 * the garage for the street needs no additional material or render pass. */
export const reflections = /* glsl */ `
uniform vec4 weather; // clock, night, lightning, snow
#ifdef FOG_EXP2
vec3 surroundings(vec3 p, vec3 r) {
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
#else
uniform sampler2D cloudFront,streetProfile;
uniform vec2 streetOrigin;
uniform vec4 daylight; // three-dimensional solar direction and midday weight

vec3 skyLight(vec3 ray, float az) {
  float h = max(.001,ray.y);
  vec2 uv = vec2(az+.11+.000107*weather.x,.496+asin(clamp(h*.887,0.,1.))*.31831);
  float light = dot(texture2D(cloudFront,uv).rgb,vec3(.29,.57,.14));
  float glow = smoothstep(.55,.93,light);
  float solar = length(daylight.xyz-ray);
  float day = daylight.w;
  float clear = .14+.86*smoothstep(.449,.674,light);
  vec3 sky = mix(vec3(.055,.108,.174),vec3(.435,.625,.78),smoothstep(.31,.82,light));
  vec3 warm = mix(vec3(1.,.51,.167),vec3(1.,.86,.655),day);
  sky = mix(sky,mix(vec3(1.78,.87,.39),vec3(1.24,1.31,1.41),day)*light,glow*(1.-smoothstep(.18,.92,h)));
  sky += warm*(.55*exp(-solar*4.9)+3.21*exp(-solar*17.))*clear;
  sky += vec3(5.,3.4,1.72)*(1.-smoothstep(.018,.04,solar))*clear;
  vec3 late = vec3(.018,.051,.096)+vec3(.21,.149,.124)*glow+.086*light*light;
  if(weather.y>0.) {
    float moon = length(normalize(vec3(.36,.429,-1.))-ray);
    late += vec3(.76,.944,1.15)*(1.-smoothstep(.023,.037,moon))*clear;
    sky = mix(sky,late,weather.y);
  }
  float cold = weather.w*(1.-.82*weather.y);
  sky = mix(sky,vec3(.295,.391,.475)*(light+.369),cold*(.72-.53*weather.y));
  sky += weather.z*vec3(.86,1.15,1.44)*light;
  vec3 haze = mix(mix(vec3(.853,.521,.335),vec3(.391,.531,.638),day),vec3(.185,.156,.198),weather.y);
  return mix(mix(haze,vec3(.472,.559,.63),cold),sky,smoothstep(0.,.157,h));
}

float wallRange(vec4 wall, vec2 origin, vec2 direction) {
  return (wall.z-dot(wall.xy,origin))/max(dot(wall.xy,direction),.015);
}

vec3 facadeLight(vec3 p, vec3 ray, vec4 wall, float dist) {
  vec3 hit = p+ray*dist;
  float office = step(wall.w,0.);
  vec2 pane = vec2(dot(hit.xz,vec2(wall.y,-wall.x)),hit.y) / mix(vec2(2.64,3.2),vec2(2.63,3.64),office);
  vec2 q = abs(fract(pane)-.5);
  vec2 id = floor(pane);
  float lamp = fract(sin(dot(id,vec2(11.13,71.273)))*271.517);
  float cut = max(q.x,q.y);
  float window = 1.-smoothstep(.29+.151*office,.349+.131*office,cut);
  float beam = smoothstep(.37,.441,q.y)*(1.-office);
  float brick = fract(wall.z*.129+abs(wall.w)*.087);
  float sun = max(0.,-dot(wall.xy,daylight.xz));
  vec3 base = mix(vec3(.116,.139,.161),vec3(.407,.285,.178),brick*sun);
  base *= 1.-weather.y*.73+weather.z*.64;
  base *= 1.-beam*.39;
  vec3 paneTint = mix(vec3(.029,.058,.084),vec3(.145,.259,.356),lamp*office);
  paneTint *= 1.-weather.y*.65;
  paneTint += vec3(1.,.46,.167)*smoothstep(.78,.93,lamp)*(.41+weather.y*1.48);
  paneTint *= .68+.32*smoothstep(.012,.039,q.x);
  vec3 reflected = mix(base,paneTint,window);
  float shop = (1.-smoothstep(.149,.22,abs(hit.y-2.95)))*step(.427,brick);
  reflected += mix(vec3(.05,.42,.64),vec3(.83,.204,.052),step(.74,brick))*shop;
  return reflected;
}

vec3 surroundings(vec3 p, vec3 r) {
  float az = atan(r.x,-r.z)*.15915494+.5;
  float dusk = weather.y;
  vec3 pavement = mix(vec3(.058,.059,.059),vec3(.021,.029,.041),dusk)+.25*weather.w;
  vec3 light = mix(pavement,skyLight(r,az),smoothstep(-.16,.031,r.y));
  // The projection is local to the player. Fade back to distant sky and
  // tarmac for the rest of the traffic instead of reflecting through walls.
  vec2 offset = p.xz-streetOrigin;
  float nearby = 1.-smoothstep(7.,19.,length(offset));
  if(nearby>0. && r.y>-.23) {
    vec2 sampleRay = r.xz + offset*.04;
    float u = atan(sampleRay.x,-sampleRay.y)*.15915494+.5;
    vec4 wall = texture2D(streetProfile,vec2(u,.16667));
    float d = wallRange(wall,p.xz,r.xz);
    float h = p.y + d*r.y;
    if(h>abs(wall.w)) {
      wall = texture2D(streetProfile,vec2(u,.5));
      d = wallRange(wall,p.xz,r.xz);
      h = p.y + d*r.y;
    }
    float solid = smoothstep(0.,.85,abs(wall.w)-h)*smoothstep(-.15,.42,h);
    solid *= smoothstep(0.,1.2,d)*(1.-smoothstep(76.,119.,d));
    if(solid>0.) light = mix(light,facadeLight(p,r,wall,d),solid*nearby);

    vec4 object = texture2D(streetProfile,vec2(u,.83333));
    if(object.w>.5) {
      vec2 delta = object.xy-p.xz;
      float at = dot(delta,r.xz)/max(.001,dot(r.xz,r.xz));
      float side = length(r.xz*at-delta);
      float y = p.y+r.y*at;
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
        vec3 hue = object.w>2.5?vec3(1.,.487,.155):vec3(.93,.083,.012);
        light = mix(light,color,visible*trunk);
        light += hue*(.9+dusk)*visible*(2.19*exp(-dot(lens,lens)*12.)+.23*exp(-dot(lens,lens)*1.3));
      }
    }
  }
  return light;
}
#endif
`
