import type * as T from 'three'
import { smooth } from './fabrication.ts'

/** Drive the lamps behind `makeEnamel(...).turn`. `side` is -1 for left, 1 for
 * right, 0 for neither and 2 for the hazard lights of a wreck. The relay clicks
 * 1.5 times a second and the filaments need a moment to glow and to die. */
export function turnSignals(turn: T.Vector3, time: number, side: number, reversing = false) {
  const beat = (time * 1.5) % 1
  const glow = smooth(beat / 0.12) * (1 - smooth((beat - 0.5) / 0.18))
  turn.set(side === -1 || side === 2 ? glow : 0, side >= 1 ? glow : 0, reversing ? 1 : 0)
}

/** Lamps. A lens in the body draw cannot be looked through, so the shader
 * builds the bowl behind it: the eye ray is followed to the reflector and
 * leaves it again as a second ray, bent by the flutes of the glass.
 *
 * `ignition` is the light switch, `stopLight` the brake pedal, `turn` holds
 * left, right and reverse. `strike` above a third breaks the lens. */
export const optics = /* glsl */ `
if(lamp && coat<3.7) {
  float blackout = smoothstep(.32,.54,dent+sign(local.x)*.105+wear.r*.08);
  bool flank = abs(paneNormal.x)>.68;
  vec2 lens = vec2(flank ? local.z : local.x,local.y);
  float detail = 1.-smoothstep(.004,.023,length(fwidth(lens)));
  float lit = smoothstep(.13,1.,ignition);
  vec2 aim = local.z<0.?optics.xy:optics.zw;
  vec2 at = vec2(abs(local.x),local.y)-aim;
  // Right and up along the glass, in view space.
  vec3 upward = normalize(viewMatrix[1].xyz-normal*dot(viewMatrix[1].xyz,normal)+vec3(.0001));
  vec3 across = cross(upward,normal);
  vec2 tilt = vec2(dot(eye,across),dot(eye,upward));
  float gleam = .045+.9*fresnel;
  vec3 shell = reflected*gleam+glint*(.06+.4*fresnel);
  if(coat>2.7) {
    // Vertical flutes over a silvered bowl, a bulb in its focus.
    float flute = sin(lens.x*300.);
    vec2 deep = at-tilt*.055+vec2(flute*.006*detail,0.);
    vec3 bowl = normalize(normal*.62-across*deep.x*sign(local.x)*4.4-upward*deep.y*4.4+across*flute*.1*detail);
    vec3 silver = soft(reflect(-eye,bowl)*mat3(viewMatrix))*1.15;
    silver *= (.5+.5*smoothstep(-.09,.05,deep.y))*(.86+.14*flute*detail);
    float off = dot(deep,deep);
    silver = mix(silver,vec3(.12,.115,.1),.7*(1.-smoothstep(.0,.0007,off)));
    silver *= diffuseColor.rgb*gloom;
    // The bowl fills with light towards the filament, which burns out white.
    float halo = exp(-off*210.), core = exp(-off*1150.);
    silver += lit*(vec3(1.,.74,.4)*(.2+1.5*halo)*(.85+.3*flute*detail)+vec3(1.,.9,.7)*core*15.);
    outgoingLight = silver*(1.-gleam)+shell;
  } else {
    // Moulded plastic: rows of small prisms with a darker chamber behind.
    float pitch = 210.;
    vec2 cell = lens*pitch-tilt*2.2;
    float prism = cos(cell.x)*cos(cell.y);
    float facet = mix(.5,.5+.5*prism,detail);
    float depth = .3+.7*facet;
    float side = local.x<0.?turn.x:turn.y;
    vec2 focus = at*vec2(8.7,14.2);
    float hot = exp(-dot(focus,focus)*1.1);
    float power;
    if(coat>2.55)power = turn.z*3.4;
    else if(coat>2.15)power = .05*lit+side*3.6;
    else if(local.z<0.)power = .33*lit+side*2.6;
    else power = .5*lit+stopLight*3.1+side*step(.12,diffuseColor.g/max(.001,diffuseColor.r))*2.6;
    vec3 body = outgoingLight*depth*.85;
    body += diffuseColor.rgb*rimLight*.35*facet;
    vec3 filament = diffuseColor.rgb*power*(.25+.6*facet+1.5*hot);
    filament += mix(diffuseColor.rgb+vec3(.12,.012,.004),vec3(1.,.85,.6),step(2.55,coat))*power*hot*.5;
    outgoingLight = body*(1.-gleam)+shell+filament;
  }
  outgoingLight = mix(outgoingLight,vec3(.021,.016,.014)+wear.b*.079,blackout);
} else if(lamp) {
  // Moulded police light bar with two counter-rotating silver reflectors.
  float pulse = local.x<0.?warning.x:warning.y;
  vec2 uv = vec2((abs(local.x)-.362)*3.25,(local.y-2.479)*15.9);
  uv.x -= sign(local.x)*warning.z*.57;
  float beam = exp(-dot(uv,uv)*3.81)*pulse;
  float prism = cos(local.y*337.)*.14+cos(local.x*198.)*.21+.86;
  outgoingLight = diffuseColor.rgb*((.78+pulse*2.83)*prism+beam*3.18);
  outgoingLight += reflected*(.07+.6*fresnel)+beam*vec3(.76,.79,.92);
} else if(warning.x+warning.y>0.) {
  vec3 rack = mix(vec3(-.154,1.653,-.094),vec3(.362*sign(local.x),2.483,-1.117),axle.z);
  vec3 gap2 = rack-local;
  float flux = smoothstep(.027,.121,gap2.y)*(1.-smoothstep(.45,1.28,gap2.y));
  vec3 spill = vec3(1.,.017,.012)*warning.x+vec3(.021,.179,1.)*warning.y;
  outgoingLight += spill*(flux*.064/(dot(gap2,gap2)+.069));
}
`
