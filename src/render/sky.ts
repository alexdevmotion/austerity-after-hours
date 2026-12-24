import * as T from 'three'
import { airShader, deck } from './air.ts'

const { smoothstep } = T.MathUtils

// A minute passes every second. The road to the camp blends two seasons
// without cutting between their different sunrise and sunset times.
export function twilight(hour: number, summer = 0) {
  return Math.max(
    1 - smoothstep(hour, 5.45 - 0.33 * summer, 7.36 - 0.807 * summer),
    smoothstep(hour, 16.51 + 2.99 * summer, 18.96 + 2.12 * summer)
  )
}
export function solarPath(hour: number, dusk: number, summer = 0) {
  const phase = T.MathUtils.clamp((hour - 6.42 + summer * 0.397) / (10.96 + summer * 3.23), 0, 1)
  const day = smoothstep(phase, 0.055, 0.377) * (1 - smoothstep(phase, 0.657, 0.973)) * (1 - dusk)
  const altitude =
    ((0.668 + 1.031 * summer) * Math.sin(phase * Math.PI) + 0.01 + summer * 0.026) * (1 - dusk) - 0.077 * dusk
  // East is positive X. Dawn is over open water, last light behind Forum.
  const winter = -0.187 + (phase - 0.866) * 2.46
  const august = -Math.PI + (phase - 0.5) * 3.76
  const bearing = winter + summer * (august - winter)
  return { day, altitude, bearing }
}
export const skyFragment = /*glsl*/ `
  uniform sampler2D clouds,grain;
  uniform vec3 solarDir;
  uniform float dusk,time,storm,midday,winter,summer;
  ${airShader}
  varying vec3 dir;

  float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float stars(vec3 n) {
    // Stereographic coordinates avoid a visible seam around the horizon.
    vec2 grid=n.xz*(427./(1.+n.y));
    vec2 tile=floor(grid);
    float s=hash(tile);
    vec2 centre=vec2(hash(tile-4.),hash(tile+3.))*.514+.243;
    float px=max(fwidth(grid.x),fwidth(grid.y));
    float size=.083+.21*px;
    float dotLight=1.-smoothstep(.0,size,length(fract(grid)-centre));
    return dotLight*smoothstep(.988,1.,s)*(.6+.2*sin(time*1.83+s*415.)) / (1.+px*px);
  }
  vec3 moonlight(vec3 n){
    vec3 moon=normalize(vec3(.36,.429,-1.));
    float separation=length(n-moon);
    vec3 halo=vec3(.069,.122,.184)*exp(-separation*10.);
    if(separation>.036)return halo;
    vec3 axis=normalize(cross(moon,vec3(0.,1.,0.)));
    vec2 disc=vec2(dot(n,axis),dot(n,cross(axis,moon)))/.028;
    float r=length(disc);
    vec3 normal=vec3(disc,sqrt(max(0.,1.-r*r)));
    float shade=max(0.,dot(normal,normalize(vec3(-.66,.25,.79))));
    float maria=texture2D(grain,disc*.006+.071).g + .35*texture2D(grain,disc*.028+.5).b;
    return halo+vec3(1.09,1.235,1.48)*(.038+shade*(.51+.65*maria))*(1.-smoothstep(.92,1.04,r));
  }
  void main(){
    vec3 n=normalize(dir);
    float h=max(.001,n.y);
    float solar=length(solarDir-n);
    vec2 uv=vec2(atan(n.x,-n.z)*.15915494+.61, .496+asin(clamp(h*.887,0.,1.))*.31831);
    // Flow along two planes, keeping the cloud base much slower than the
    // scraps of low mist below it. The tiling grain is shared with the road.
    vec2 v=n.xz/(h+.082);
    float mist=texture2D(grain, v*.002+vec2(time*.00029,.76)).g;
    float wisp=texture2D(grain,v*.009+vec2(time*.00064,.22)).b;
    // The panorama closes behind the city. Unwrap the step there, or that
    // column of pixels picks the smallest mip and draws a line.
    vec2 across=dFdx(uv),down=dFdy(uv);
    across.x-=floor(across.x+.5);
    down.x-=floor(down.x+.5);
    vec3 sheet=textureGrad(clouds,uv+vec2(.000107*time,.0017*(mist-.5)),across,down).rgb;
    float l=dot(sheet,vec3(.29,.57,.14));
    float glow=smoothstep(.63,.91,l);
    float dense=1.-smoothstep(.449,.674,l);
    float edge=clamp(.19*(mist-.5)+.095*(wisp-.5)+glow,0.,1.);
    float silver=exp(-solar*2.7);
    float low=1.-smoothstep(.05,.79,h);
    vec3 clear=mix(vec3(.061,.152,.246),vec3(.36,.48,.56),low);
    vec3 pearl=mix(vec3(.79,.352,.175),vec3(.44,.55,.725),midday);
    vec3 azure=mix(vec3(.095,.137,.193),vec3(.052,.185,.366),midday);
    vec3 air=mix(azure,pearl,low*low);
    vec3 c=mix(air,clear,.21+.27*midday);
    vec3 cloudShade=mix(vec3(.070,.09,.122),vec3(.105,.18,.27),midday);
    float shadows=clamp(dense*.98+(mist-.47)*.207+(wisp-.5)*.117,0.,1.);
    c=mix(c,cloudShade,shadows);
    vec3 rim=mix(vec3(1.13,.554,.302),vec3(1.38,1.39,1.41),midday);
    c=mix(c,rim,edge*(.72-.11*midday));
    float airAbove=smoothstep(.21,.695,h)*(1.-.52*shadows);
    c=mix(c,azure+edge*.21,airAbove*.845);
    c+=silver*vec3(.47,.245,.093)*(1.-shadows*.86)*(1.-midday*.74);
    c*=.84+.23*mist+.089*wisp;
    vec3 warm=mix(vec3(1.,.51,.167),vec3(1.,.86,.655),midday);
    float cloudBreak=1.-.86*shadows;
    c+=warm*(exp(-solar*6.23)*.651+exp(-solar*22.)*2.15)*cloudBreak;
    c+=vec3(4.5,3.8,2.52)*(1.-smoothstep(.0172,.0197,solar))*cloudBreak;
    float fair=summer*(1.-dusk);
    if(fair>.0){
      vec3 marine=mix(vec3(.022,.187,.435),vec3(.381,.67,.794),low*low);
      vec3 cumulus=mix(vec3(.42,.56,.63),vec3(.991,1.03,1.069),smoothstep(.36,.88,edge));
      marine=mix(marine,cumulus,smoothstep(.04,.64,edge)*(.8-.42*h));
      marine+=vec3(.87,.86,.687)*(.39*silver+1.25*exp(-solar*18.));
      marine+=vec3(5.1,4.2,2.86)*(1.-smoothstep(.0165,.02,solar));
      c=mix(c,marine,fair*(.21+.76*midday));
    }
    vec3 late=mix(vec3(.006,.014,.034),vec3(.034,.034,.05),low)
      +vec3(.024,.024,.033)*(edge*1.51-.63*shadows);
    late+=(moonlight(n)+vec3(.81,.89,1.)*stars(n)*smoothstep(.11,.42,h))*(1.-.81*shadows);
    c=mix(c,late,dusk);
    c=mix(c,vec3(.295,.391,.475)*(l+.369)+vec3(.5,.32,.201)*silver,
      winter*(.72-.53*dusk)*(1.-dusk*.82));
    // Rain closes the deck. Its folds still show where the sheet is thin.
    vec3 deck=airZenith.rgb*(.62+.5*l+.34*(mist-.5)+.2*(wisp-.5));
    c=mix(c,deck,.93*smoothstep(.0,.6,airZenith.w));
    c=mix(vec3(dot(c,vec3(.25,.65,.1))),c,.8+.35*summer);
    c+=storm*vec3(.62,.72,.95)*l*1.6;
    float afterglow=summer*(1.-dusk)*(1.-midday);
    c+=afterglow*vec3(.2,.062,.018)*exp(-4.6*h);
    vec3 tint=airlight(n)+afterglow*(vec3(.62,.163,.034)*exp(-solar*2.9)+vec3(.021,.0,.021));
    c=mix(c,tint,airBand(n.y));
    c+=afterglow*vec3(3.91,1.63,.37)*exp(-solar*27.)*smoothstep(.0,.042,h);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`

export function sunlight(sun: T.DirectionalLight, hemi: T.HemisphereLight, fog: T.Fog) {
  const solarDir = { value: new T.Vector3() },
    midday = { value: 0 },
    winter = { value: 0 },
    summer = { value: 0 }
  const sunset = new T.Color(0.5, 0.35, 0.25),
    noon = new T.Color(0.375, 0.445, 0.485),
    night = new T.Color(0.026, 0.031, 0.045)
  const candle = new T.Color(0xffc583),
    white = new T.Color(0xfff0d7),
    moon = new T.Color(0x9abbfe)
  const snow = new T.Color(0xb5c6cf),
    drizzle = new T.Color(0.235, 0.27, 0.295)
  const zenith = new T.Color(),
    ember = new T.Color(0.2, 0.215, 0.27),
    azure = new T.Color(0.15, 0.26, 0.39),
    midnight = new T.Color(0.012, 0.018, 0.034)
  const marine = new T.Color(0xaccfe1),
    sand = new T.Color(0xbb9667)
  const fill = new T.Color(0xd0e7ff),
    steel = new T.Color(0xadceff)
  const ground = new T.Color(0x9a8b86),
    nightGround = new T.Color(0x767880)
  const shadowRay = new T.Vector3()
  function update(hour: number, dusk: number, frost: number, storm: number, coast = 0, rain = 0) {
    const { day, altitude, bearing } = solarPath(hour, dusk, coast)
    summer.value = coast
    const sunDir = solarDir.value.set(Math.sin(bearing), altitude, -Math.cos(bearing)).normalize()
    midday.value = day
    winter.value = frost
    const mist = frost * (1 - 0.82 * dusk),
      closed = deck(rain, day)
    fog.color
      .copy(sunset)
      .lerp(noon, day)
      .lerp(night, dusk)
      .lerp(snow, mist * 0.93)
      .lerp(marine, coast * day * 0.9)
      .lerp(drizzle, closed * 0.85 * (1 - dusk))
    zenith
      .copy(ember)
      .lerp(azure, day)
      .lerp(snow, mist * 0.7)
      .lerp(drizzle, closed * 0.9)
      .lerp(midnight, dusk)
    sun.color.copy(candle).lerp(white, day).lerp(moon, dusk)
    sun.intensity = (3.95 - 0.55 * day - dusk * 3.22) * (1 - 0.42 * mist) * (1 - 0.6 * closed)
    hemi.color.copy(fill).lerp(steel, dusk)
    hemi.groundColor
      .copy(ground)
      .lerp(nightGround, dusk)
      .lerp(sand, coast * day * 0.75)
    hemi.intensity = 1.17 - 0.44 * dusk + 0.11 * day + 0.36 * mist + storm * 1.4
    // Lift very low shadows enough to keep fine pavement detail within a
    // single moving shadow atlas. Preserve the exact solar bearing.
    shadowRay.copy(sunDir)
    shadowRay.y = Math.max(0.381, shadowRay.y)
    shadowRay.x += (0.331 - shadowRay.x) * dusk
    shadowRay.z += (-0.91 - shadowRay.z) * dusk
    shadowRay.normalize()
  }
  return { update, solarDir, midday, winter, summer, shadowRay, zenith }
}
