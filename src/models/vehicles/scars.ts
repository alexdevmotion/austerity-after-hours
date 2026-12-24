/** Scraped paint, per pixel, between `surfacing` and the lights. The rig marks
 * how hard each spot was rubbed in the second component of `strike`. Rubbing
 * follows the road, so the scratches run along the panel: first the gloss
 * goes, then the primer shows, then bare steel. */
export const scars = /* glsl */ `
if(rubbed>.01 && !lamp) {
  float along = abs(paneNormal.x)>.62 ? local.z : local.x;
  vec2 streak = vec2(along*.052+local.y*.11,local.y*2.9+along*.05);
  float line = texture2D(oxide,streak).r*.64+texture2D(oxide,streak*vec2(3.1,2.7)+.37).r*.36;
  float fine = texture2D(oxide,vec2(along*.09+.61,local.y*11.)).r-.5;
  // Metal gives a little everywhere, so even the worst scrape leaves islands
  // of paint between its scratches.
  float cut = rubbed*.86-.33+(line-.5)*2.1+fine*.7+(texture2D(oxide,vec2(along,local.y)*.83).r-.5)*1.1;
  float scraped = smoothstep(.4,.47,cut);
  float bare = smoothstep(.55,.72,cut);
  float dull = smoothstep(.1,.7,rubbed+(line-.5)*.6);
  vec3 primer = lacquered ? vec3(.21,.125,.095) : diffuseColor.rgb*.5;
  vec3 raw = mix(primer,vec3(.33,.332,.338)*clamp(.42+line+fine*1.3,.2,1.3),bare)*hidden*gloom;
  diffuseColor.rgb = mix(diffuseColor.rgb*(1.-.24*dull),raw,scraped);
  look.x *= (1.-.55*dull)*(1.-scraped);
  look.y = mix(look.y,.4,max(scraped,.6*dull));
  look.z = mix(look.z,.45*bare,scraped);
}
`
