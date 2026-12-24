/** Window glass, drawn over the finished cabin. `density` is how much of the
 * light behind it the pane swallows. The rest is Fresnel: head on you look
 * inside, along the car it mirrors the street. Lamp glasses belong in the body
 * draw, where optics.ts builds the bowl behind them. */
export const panes = /* glsl */ `
float coat = surface.x;
float dent = surface.y;
vec3 local = panel;
float gap = length(vViewPosition);
vec3 eye = vViewPosition/gap;
float closeUp = 1.-smoothstep(7.,17.,gap);
float lid = smoothstep(.62,.9,abs(paneNormal.y));
vec2 coord = vec2(local.x+.79*local.z,local.y+.22*local.x);
vec3 wear = texture2D(oxide,mix(coord,local.xz,step(.5,lid))*.7).rgb;
vec3 n = normalize(normal+vec3(wear.r-.5,wear.g-.5,.5-wear.r)*(.0035+dent*.27));
vec3 reflected = vec3(0.), glint = vec3(0.);
float bead = 0., flow = 0.;
vec2 pane = vec2(abs(paneNormal.x)>.7 ? local.z+.91 : local.x*.68+.51,(local.y-.84)*1.91);
if(density<.01||axle.z>.5)pane = vec2(abs(paneNormal.x)>.7 ? local.z*.54+.309 : local.x*.54+.46, (local.y-1.22)*.86);
if(abs(paneNormal.x)>.7 && local.z>0.)pane = vec2(1.-pane.y,pane.x);
float fracture = texture2D(oxide,pane).a;
float cracked = smoothstep(.185,.67,dent)*min(.83,fracture*1.82);
vec2 hit = fract(pane)-vec2(.617,.471);
float bearing = atan(hit.y,hit.x);
float chip = length(hit)+.077*(wear.r-.5);
float missing = (.117+.028*sin(7.*bearing)+.024*cos(11.*bearing))*smoothstep(.72,.975,dent);
if(missing>0. && chip<missing)discard;
cracked = max(cracked,(1.-smoothstep(missing,missing+.013,chip))*step(.02,missing));
if(cabin>.5) {
  // Inside, the film mesh carries the drops swept by the actual blades.
  // Keep fractures in the glass and the skyline outside the cabin.
  outgoingLight = mix(vec3(.069,.103,.119),vec3(.39,.49,.5),cracked);
  diffuseColor.a = min(.91,density+cracked*.76+dent*.027);
} else {
  float swept = 1.;
  #ifndef FOG_EXP2
    float wet = (1.-weather.w*.84)*rainfall;
    if(local.z<0. && abs(paneNormal.z)>.42 && wet>.01 && length(worldPanel.xz-streetOrigin)<5.)
      swept = remainingWater(local);
    wet *= swept;
    if(closeUp>0. && wet>.01) {
      // Do not blend XZ and XY coordinates. On a raked windscreen the
      // coordinates can cancel, stretching a single drop across the glass.
      vec3 axis = abs(paneNormal);
      vec2 uv = axis.x>axis.z ? local.zy : local.xy;
      if(axis.y>max(axis.x,axis.z))uv = local.xz;
      vec3 drops = texture2D(beads,uv*1.397).rgb;
      wet *= closeUp;
      flow = texture2D(beads,vec2(uv.x*1.32+.51,uv.y*.76+weather.x*.071)).a*(1.-lid)*wet;
      vec2 tilt = (drops.xy-vec2(.502))*wet;
      n = normalize(n+vec3(tilt.x,tilt.y+flow*.39,.0)*.29);
      bead = drops.b*wet;
    }
  #endif
  float graze = 1.-abs(dot(n,eye));
  // Two faces of the pane mirror, hence twice the usual share head on.
  float fresnel = graze*graze;
  fresnel = .085+.9*fresnel*fresnel*graze;
  vec3 bounced = reflect(-eye,n);
  reflected = mirrored(worldPanel,bounced*mat3(viewMatrix),gap<60.);
  #if NUM_DIR_LIGHTS > 0
    float h = max(0.,dot(n,normalize(directLight.direction+eye)));
    float veil = exp((h-1.)*48.);
    glint = directLight.color*min(6.,40.*exp((h-1.)*1400.)+.16*veil*age);
  #endif
  // Dust and spray dry on the glass wherever the blades do not reach.
  float low = 1.-smoothstep(.82,1.12,local.y);
  float dust = (.035+.1*low+.09*wear.g*wear.g)*(.4+.6*age)*(1.+terrain.z);
  dust *= mix(1.,.35+.65*swept,step(local.z,0.));
  #ifndef FOG_EXP2
    dust *= 1.-.5*rainfall;
  #endif
  float frost = 0.;
  if(weather.w>.01)frost = weather.w*smoothstep(.5,.8,wear.r+.42*low-.06)*(.16+.3*low);
  // The wires of a heated rear window keep their share of a pixel at any
  // distance, so they fade instead of breaking into dashes.
  float wire = 0.;
  if(coat>.84) {
    float t = local.y*41., f = max(.045,fwidth(t));
    wire = (1.-smoothstep(0.,f,abs(fract(t)-.5)))*.045/f;
  }
  vec3 light = (reflectedLight.indirectDiffuse+reflectedLight.directDiffuse)/max(vec3(.02),diffuseColor.rgb);
  vec3 body = vec3(.42,.38,.32)*light*dust+vec3(.72,.8,.86)*light*frost;
  float drops = bead*.32+flow*.22;
  float swallow = density*.62;
  float alpha = 1.-(1.-swallow)*(1.-fresnel)*(1.-dust)*(1.-frost)*(1.-.5*drops);
  vec3 tint = vec3(.006,.013,.011);
  alpha = 1.-(1.-alpha)*(1.-.8*wire);
  body += vec3(.11,.055,.03)*light*wire;
  vec3 total = tint*swallow+reflected*(fresnel+drops*.5)+glint*(.09+fresnel)+body;
  total = mix(total,vec3(.55,.651,.663)*light*.7+reflected*.25,cracked);
  alpha = max(alpha,cracked*.91);
  diffuseColor.a = clamp(alpha,.06,1.);
  // The blend multiplies by alpha again.
  outgoingLight = total/diffuseColor.a;
}
`
