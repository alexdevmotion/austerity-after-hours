import * as T from 'three'

/** Lacquer on top, roughness, share of the colour that is a metal's own
 * reflection, and how readily dirt sticks, for each coat of coats.ts.
 * `outside` starts at finish 5 in steps of 1/8, `inside` at 1 in steps of 1/25. */
const row = (...n: [number, number, number, number]) => new T.Vector4(...n)
export const outside = {
  tyre: row(0.55, 0.72, 0, 1),
  black: row(0.6, 0.48, 0, 0.9),
  rubber: row(0.55, 0.55, 0, 0.6),
  steel: row(0, 0.36, 1, 0.8),
  rim: row(0.7, 0.24, 0.45, 0.9),
  reflector: row(0, 0.1, 1, 0),
  under: row(0.1, 0.8, 0, 1),
  engine: row(0.3, 0.45, 0.3, 0.4),
  plate: row(0.8, 0.22, 0, 0.6),
  enamel: row(1, 0.08, 0, 0.2),
  aluminium: row(0, 0.24, 1, 0.4),
  spare: row(0, 0.5, 0, 0.5),
  paint: row(1, 0.1, 0, 1),
  paint2: row(1, 0.1, 0, 1),
}
export const inside = {
  cloth: row(0, 0.95, 0, 0),
  vinyl: row(0.4, 0.45, 0, 0),
  dash: row(0.35, 0.5, 0, 0),
  carpet: row(0, 1, 0, 0),
  wood: row(0.8, 0.22, 0, 0),
  canvas: row(0.12, 0.8, 0, 0.5),
}

/** Runs once per vertex, since a material never changes within a triangle. */
export const looks = /* glsl */ `
uniform vec4 outside[14], inside[6];
vec4 lookOf(float coat) {
  if(coat>4.9)return outside[clamp(int((coat-5.)*8.+.5),0,13)];
  if(coat>.97&&coat<1.26)return inside[clamp(int((coat-1.)*25.+.5),0,5)];
  // Bodies built in code grade their gloss along a scale.
  if(coat<.126)return vec4(coat*2.4,.62,.0,.5);
  float satin = smoothstep(.12,.27,coat);
  if(coat<.46)return vec4(satin,mix(.5,.1,satin),.0,1.);
  return vec4(.0,mix(.34,.1,smoothstep(.46,.55,coat)),1.,.7);
}
`

/** The bodywork shader in two halves. `surfacing` runs before the lights and
 * decides what the metal is covered with: paint, dust, rust, water, snow.
 * `lustre` runs after them and adds what a surface mirrors. Dirt therefore
 * takes the sun and the shadows like everything else in the street. */
export const surfacing = /* glsl */ `
// Constant edges fold into one multiplication and one addition.
#define ramp(a,b,x) clamp(((x)-(a))*(1./((b)-(a))),0.,1.)
float coat = surface.x;
bool spokes = coat>7.5;
if(spokes)coat-=8.;
bool lamp = coat>1.3&&coat<4.9;
bool lacquered = coat>6.4||(coat>.26&&coat<.31);
float dent = surface.y;
vec3 local = panel;
float gap = length(vViewPosition);
vec3 eye = vViewPosition/gap;
float skyward = dot(normal,viewMatrix[1].xyz);
float closeUp = 1.-ramp(7.,17.,gap);
float wheel = running.w;
vec4 look = coating;
// The inner side of the bodywork stays dry and clean.
if(wheel<.5 && (faceDirection<0. || (cabin>.5 && dot(paneNormal,vec3(local.x,local.y-.6,local.z*.4))<0.)))look.w = 0.;
float hidden = 1., gloom = 1.;
if(coat>6.4) {
  // The vertices hold occlusion alone, the car brings its own colour.
  hidden = diffuseColor.g;
  diffuseColor.rgb *= coat>6.56?paint2:paint;
}
float lid = ramp(.5,.78,abs(paneNormal.y));
vec2 coord = lid>.5 ? local.xz : vec2(local.x+.79*local.z,local.y+.22*local.x);
vec3 wear = texture2D(oxide,coord*.7).rgb;
#ifdef PLAIN
  vec3 fine = wear.grb;
#else
  vec3 fine = texture2D(oxide,coord*vec2(2.7,2.4)).rgb;
#endif
float film = 0., rust = 0., snow = 0., damp = 0.;
#ifndef FOG_EXP2
  damp = rainfall*look.w;
#endif
if(look.w>0.) {
  // Heights and distances in radii of the wheel.
  float perRadius = 1./hub.y;
  float rise = wheel>.5?1.+running.y:local.y*perRadius;
  vec2 back = wheel>.5?vec2(9.):(local.z-hub.zw)*perRadius;
  float side = (1.-lid)*(1.-wheel), uneven = wear.r-.5;
  float arch = length(vec2(min(abs(back.x),abs(back.y)),rise-1.));
  arch = (1.-ramp(1.15,1.7,arch))*side;
  float road = 1.-ramp(.6,2.3,rise-1.3*uneven);
  // Every wheel throws a fan of spray on to the panel behind it.
  vec2 fan = ramp(.7,1.5,back)/(1.+back*back*.09);
  float spray = max(fan.x,fan.y)*(1.-ramp(.8,2.9,rise-2.*uneven))*side;
  float soil = (.5+.75*age+.9*terrain.z)*look.w;
  film = (.46*road+.85*spray+.2*arch)*(.25+.9*wear.g+.6*fine.g)+.1*lid*age*fine.g;
  film = min((film+.12*wheel)*soil,.88);
  // Old cars rot from the lips of the arches and the sills, not all over.
  if(age>.15 && look.z<.4 && wheel<.5) {
    float sill = 1.-ramp(.9,1.6,rise);
    float bite = age*(.62*arch+.6*sill*side+.16*age);
    float blister = wear.r*.56+fine.r*.34+fine.b*.17+bite*.62;
    float bare = step(.2,look.x);
    rust = ramp(.975,1.04,blister)*bare;
    diffuseColor.rgb *= 1.-vec3(.17,.38,.52)*(ramp(.84,1.02,blister)*bite*bare);
    diffuseColor.rgb = mix(diffuseColor.rgb,mix(vec3(.085,.034,.015),vec3(.31,.115,.036),fine.r),rust);
    // Sun and frost chalk the enamel on the roof and the bonnet.
    if(lacquered) {
      float chalk = age*lid*(.18+.5*wear.r)*step(.6,local.y);
      float grey = dot(diffuseColor.rgb,vec3(.25,.65,.1));
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(grey*1.12+.018),.3*chalk);
      look.x *= 1.-.55*chalk*(1.-damp);
      look.y += .16*chalk*(1.-damp);
    }
  } else if(look.z>.4) {
    rust = age*ramp(.5,.95,fine.b*.75+wear.r*.35)*(.26+.5*road);
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.11,.045,.018),rust);
  }
  vec3 mudColor = mix(vec3(.135,.112,.085),vec3(.105,.073,.044),terrain.z)*(.72+.56*fine.g);
  mudColor *= hidden*(1.-.5*max(damp,streetDamp()*.6*road));
  diffuseColor.rgb = mix(diffuseColor.rgb,mudColor,film);
  float covered = max(film,rust);
  look.xz *= 1.-vec2(.9,1.)*covered;
  // Rain fills the pores of cloth, rubber and dirt.
  float porous = clamp(1.-look.x-look.z,0.,1.);
  diffuseColor.rgb *= 1.-.32*damp*porous;
  look.x = mix(look.x,1.,.55*damp);
  look.y = mix(look.y,min(look.y,.22),damp*.8);
  if(weather.w>.01 && wheel<.5 && (lacquered||coat>4.9||coat>1.18)) {
    snow = weather.w*ramp(.58,.8,skyward+.42*uneven+.2*(fine.g-.5))*ramp(.55,.72,local.y);
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.74,.79,.85)*(.88+.2*fine.r)*hidden,snow);
    look *= 1.-snow;
  }
  if(dent>.05) {
    float scars = smoothstep(.31,.7,wear.r*.53+fine.r*.36+wear.b*.27)*ramp(.05,.89,dent)*.84;
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.05,.045,.042)+.12*fine.g,scars);
    look.x *= 1.-.8*scars;
  }
}
if(wheel>.5) {
  // Brake dust gathers towards the hub, and the arch keeps the top dark.
  float inner = 1.-ramp(.12,.62,running.z);
  if(coat!=5.)diffuseColor.rgb *= 1.-(.34*inner+.2*fine.g)*(.4+.6*age);
  gloom = 1.-.72*ramp(-.1,.95,running.y)*(1.-ramp(-.05,.05,running.x));
} else if(!lamp) {
  // Nothing under the sills sees the sky, and the road there lies in shade.
  float under = 1.-ramp(.1,.52,local.y);
  gloom = 1.-under*(.3+.62*ramp(.1,.75,-skyward));
}
// The back of a painted panel looks into the cabin or a hollow sill.
if(coat>6.4 && !gl_FrontFacing)gloom *= .42;
diffuseColor.rgb *= gloom;
`

export const lustre = /* glsl */ `
vec3 n = normal;
float bead = 0., flow = 0., relief = 1.;
bool shiny = look.x+look.z>.12 && gloom*hidden>.06;
#if !defined(FOG_EXP2) && !defined(PLAIN)
  if(closeUp>0. && shiny && wheel<.5 && rainfall>.01 && look.w>.0 && !lamp) {
    // Do not blend XZ and XY coordinates. On a raked panel the coordinates
    // can cancel, stretching a single drop across the metal.
    vec3 axis = abs(paneNormal);
    vec2 uv = axis.x>axis.z ? local.zy : local.xy;
    if(axis.y>max(axis.x,axis.z))uv = local.xz;
    float wet = closeUp*(1.-weather.w*.84)*rainfall*(1.-snow)*look.x;
    vec3 drops = texture2D(beads,uv*1.397).rgb;
    flow = texture2D(beads,vec2(uv.x*1.32+.51,uv.y*.76+weather.x*.071)).a*(1.-lid)*wet;
    vec2 tilt = (drops.xy-vec2(.502))*wet;
    n += vec3(tilt.x,tilt.y+flow*.39,.0)*.16;
    bead = drops.b*wet;
    // A drop is a lens: dark above, the bright sky upside down below.
    relief = 1.-1.15*tilt.y-.3*flow;
  }
#endif
// Sprayed lacquer is never quite flat. Too fine to see beyond a few metres.
#ifndef PLAIN
  if(lacquered)n += vec3(fine.r-.5,fine.g-.5,fine.r-fine.g)*((.012+.02*age)*closeUp);
#endif
n = normalize(n+vec3(wear.r-.5,.5-wear.g,wear.g-wear.r)*(.006+dent*.24));
float facingEye = clamp(dot(n,eye),0.,1.);
float graze = 1.-facingEye;
float fresnel = graze*graze;
fresnel *= fresnel*graze;
// Folds narrower than a pixel mirror a whole range of directions at once.
vec3 bend = fwidth(normal);
float fold = min(.5,1.2*dot(bend,bend));
look.y = sqrt(min(1.,look.y*look.y+fold));
float crease = 1.-.7*ramp(.03,.3,fold);
// A strip of trim about to fall between the pixels must not flash like a mirror.
if(look.z>.5)look.y = max(look.y,.42*ramp(.003,.01,fwidth(local.y)+fwidth(local.z)));
vec3 reflected = vec3(0.), glint = vec3(0.);
if(shiny||lamp) {
  vec3 bounced = reflect(-eye,n);
  reflected = mirrored(worldPanel,bounced*mat3(viewMatrix),look.y<.3 && gap<60.);
  #if NUM_DIR_LIGHTS > 0
    float slope = dot(n,directLight.direction);
    if(slope>0.) {
      // A tight core and the wide veil that orange peel and dust put round it.
      float h = max(0.,dot(n,normalize(directLight.direction+eye)));
      float rough = look.y*look.y+.0022;
      float power = min(1500.,2./(rough*rough));
      float core = (power+8.)*.04*exp((h-1.)*power);
      float veil = h*h;
      veil *= veil;
      veil *= veil*veil;
      veil *= 1.6*veil*veil;
      glint = directLight.color*slope*min(9.,core+veil*(.4+age*.6));
    }
  #endif
  #if NUM_POINT_LIGHTS > 0 && !defined(PLAIN)
    if(closeUp>0.) {
      // The beacon, burning barricades and shop lights share the scene's
      // physical sources. Only nearby lacquer needs the sharp lobe.
      for(int i=0;i<NUM_POINT_LIGHTS;i++) {
        vec3 source = pointLights[i].position+vViewPosition;
        float dst = dot(source,source);
        if(dst<168.)
          glint += pointLights[i].color*(exp(58.*(dot(bounced,source)*inversesqrt(dst)-1.))*closeUp*6./(1.3+dst));
      }
    }
  #endif
}
#ifndef FOG_EXP2
  reflected += vec3(.79,.907,1.)*(bead*.75+flow*.3)*(.15+1.36*rimLight.g);
#endif
if(!lamp) {
  vec3 metal = diffuseColor.rgb;
  // Bright metal of the bodies built in code is painted a middling grey.
  if(coat>.46&&coat<.8)metal = mix(metal,vec3(.62,.63,.63),.35*look.z);
  outgoingLight *= relief;
  if(flake>0. && lacquered) {
    // Aluminium flakes face the light at the centre and hide at the edges.
    outgoingLight *= mix(1.,.5+.95*facingEye*facingEye,flake);
    outgoingLight += metal*glint*flake*(.05+.5*closeUp*fine.b);
  }
  float edge = max(1.-look.y,.05)-.045;
  float mirror = look.x*(.045+edge*fresnel);
  float visible = gloom*crease*ramp(.12,.8,hidden);
  // Metal: the reflection takes the colour of the metal itself.
  vec3 tinted = metal+(1.-metal)*fresnel*.8;
  outgoingLight = mix(outgoingLight,(reflected+glint*.5)*tinted*visible+outgoingLight*.12,look.z);
  outgoingLight = outgoingLight*(1.-mirror)+(reflected*mirror+glint*look.x*(.05+.5*fresnel))*visible;
}
if(spokes) {
  // At speed a pixel integrates the alloy and darker rotor behind it.
  // Suppress only the angular detail, preserving the radial bevels.
  float r = length(local.yz);
  float spin = rotor.w*smoothstep(.058,.093,r);
  float coverage = .753-.342*smoothstep(.077,.191,r)+.019*cos(369.*r);
  vec3 incoming = (reflectedLight.indirectDiffuse+reflectedLight.directDiffuse)/max(vec3(.001),diffuseColor.rgb);
  vec3 mean = mix(vec3(.038,.041,.045),rotor.rgb,coverage)*gloom;
  float height = (worldPanel.y-hub.y)/max(.049,r);
  float sheen = 1.-smoothstep(.0,.54,abs(height-.39));
  mean *= mix(vec3(.865-.534*weather.y),incoming,.5)*(.746+.226*sheen);
  outgoingLight = mix(outgoingLight,mean,spin*.965);
}
`
