import { dryWell, seaSurface } from './sea.ts'
import { passMask } from '../carpati/terrain.ts'
import * as T from 'three'
import asphalt from '../materials/asphalt_04_diff.webp?url'
import paving from '../materials/concrete_pavement_02_diff.webp?url'
import asphaltBump from '../materials/asphalt_04_nor_gl.webp?url'
import pavingBump from '../materials/concrete_pavement_02_nor_gl.webp?url'
import snow from '../city/textures/snow_01.webp?url'
import snowBump from '../city/textures/snow_floor.webp?url'
import { terrainFields, terrainSize } from '../fringe.ts'
import { beltway, bridgeOffset, corner, serviceRoad } from '../outer.ts'
import { gardenFields, gardenWidth, gardenDepth, gardenFront } from '../outer-gardens.ts'
import { capitalWidth } from '../outer-capital.ts'
import { halfChannel } from '../city/riverPath.ts'
import sandColour from '../city/textures/sand_02.webp?url'
import sandNormal from '../city/textures/sand_02_nor_gl.webp?url'
import { resortRoads, shoreMaterial, promenadeMaterial } from './seashore.ts'
import { metroHoles } from '../metro-stops.ts'
import { airShader } from './air.ts'

const fragmentShader = /*glsl*/ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec3 world;
varying vec4 proj;
uniform sampler2D grain, mirror, asphalt, paving, asphaltBump, pavingBump, lampMask;
uniform sampler2D terrain, gardens;
uniform sampler2D snow, snowBump, sandColour, sandNormal;
uniform float wet,dusk,time,storm,fogLimit,sunLevel,rain;
uniform vec3 solarDir,shadowRay,sunColor;
uniform vec3 car,fogTint;
${airShader}
${dryWell}
${passMask}
uniform vec2 lights;
uniform vec2 lamps;
uniform vec4 fire[3],patrol,signal;
float stripe(float d,float w){float f=min(.35,fwidth(d)*.55); return 1.-smoothstep(w-f,w+f+.005,abs(d));}
float noise(vec2 p){return texture2D(grain,p/512.).g;}
float square(float x){return x*x;}
vec2 raindrop(vec2 uv) {
  vec3 seed=texture2D(grain,(floor(uv)+.5)/512.).rgb;
  vec2 hit=fract(uv)-(.242+.516*seed.rg);
  float seconds=fract(time*(1.09+.38*seed.r)+seed.b*7.);
  float r=length(hit);
  float ring=(r-seconds*.21)*78.;
  float slope=sin(ring)*exp2(-ring*ring*.18);
  return hit/max(.005,r)*slope*(1.-seconds);
}
float tread(vec2 p,vec2 a,vec2 b){
  vec2 v=b-a;
  return length((p-a)-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));
}
vec3 pool(vec2 p,vec2 origin,float scale,vec3 color){
  float d=distance(p,origin);
  return color*scale/(1.+d*d*.74);
}
void main(){
  vec2 p=world.xz;
  if(well(world)||inRange(p))discard;
  ${metroHoles}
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
  float summerAir=smoothstep(0.,104.,min(min(p.x,p.y)-456.,p.x+p.y-1321.));
  float puddle=smoothstep(.57,.635,below+.24*(broad-.5))*(1.-summerAir);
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
  float lake=0.,powder=0.;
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
    // The circuit and its service road share tangent-continuous
    // corners. On the old approaches the asphalt crosses the bog.
    vec2 overflow=max(abs(p)-${corner}.,0.);
    float ring=max(radius,${corner}.+length(overflow));
    float crossStreet=min(abs(p.x),abs(p.y));
    float bridge=abs(crossStreet-${bridgeOffset}.);
    float join=min(min(bridge,crossStreet),abs(crossStreet-400.));
    float spine=abs(ring-${beltway}.),outer=abs(ring-${serviceRoad}.);
    float drive=min(spine-8.,outer-5.);
    float ramp=min(max(bridge-8.,radius-${beltway}.),
      max(join-5.,max(${beltway}.-radius,radius-${serviceRoad}.)));
    // North has the central approach under the arch. The other three
    // islands connect only at ±200. Same metric as capitalTrack().
    float crossLane=max(crossStreet-400.,min(abs(radius-832.),min(abs(radius-984.),abs(radius-1192.))));
    float axial=min(max(bridge,max(704.-radius,radius-1192.)),
      min(max(abs(crossStreet-400.),max(832.-radius,radius-1192.)),
        max(crossStreet,max((p.y< -666.?704.:832.)-radius,radius-984.))));
    float capital=min(crossLane,axial)-${capitalWidth};
    float edge=min(capital,min(drive,ramp));
    ${resortRoads}
    float apron=(1.-smoothstep(418.,421.,crossStreet))*smoothstep(555.,557.,radius)
      *(1.-smoothstep(712.,715.,radius-(p.y< -440.?11.:(p.y>440.?27.:0.))));
    float square=(1.-smoothstep(419.,423.,crossStreet))*smoothstep(809.,811.,radius)*(1.-smoothstep(1212.,1216.,radius));
    vec2 yard=abs(p-vec2(300.,1088.))-vec2(90.,94.);
    float farm=1.-smoothstep(-2.,1.,max(yard.x,yard.y)+.38*chipped);
    if(square>.0) {
      float side=abs(p.x)>abs(p.y)?(p.x<0.?1.:3.):(p.y<0.?0.:2.);
      float u=abs(p.x)>abs(p.y)?sign(p.x)*p.y:-sign(p.y)*p.x;
      vec2 atlas=vec2(u+${gardenWidth / 2}.,radius-${gardenFront}.+side*${gardenDepth}.)/vec2(${gardenWidth}.,${4 * gardenDepth}.);
      float bed=texture2D(gardens,atlas).r;
      float lawn=smoothstep(.35,.65,bed+.071*chipped);
      float curb=1.-smoothstep(.056,.16,abs(bed-.5));
      vec3 grass=mix(vec3(.029,.058,.031),vec3(.132,.129,.054),clump);
      meadow=mix(meadow,grass*(.67+.55*mid+.32*grit.y+.24*thatch),lawn);
      meadow=mix(meadow,vec3(.29,.26,.17)*(.41+.71*mid),curb*.7);
      apron=max(apron,square*(1.-farm)*(1.-lawn));
      if(farm>0.){
        float lane=abs(p.y-1127.+.97*sin(p.x*.081));
        float ruts=1.-smoothstep(.05,.46,abs(lane-.86)+.068*chipped);
        float path=1.-smoothstep(2.04,3.98,lane+.84*chipped);
        meadow=mix(meadow,vec3(.196,.128,.071)*(.49+.58*mid+.19*chipped),path*(.63+.32*ruts));
        glaze=mix(glaze,.35+.53*puddle,ruts);
        // Trodden lanes converge at the sweep well. Retain the old cart
        // ruts at the back and a patch of straw inside the pig enclosure.
        vec2 q=vec2(302.-p.x,p.y-998.);
        float toGate=tread(q,vec2(-3.5,-4.),vec2(-3.9,14.7));
        float toHouse=tread(q,vec2(-3.9,14.7),vec2(.6,33.));
        float toMeal=tread(q,vec2(-3.9,14.7),vec2(5.,19.8));
        float toPen=tread(q,vec2(-3.9,14.7),vec2(-11.,17.3));
        float toWell=tread(q,vec2(-1.,26.),vec2(14.,29.));
        float toChurch=tread(q,vec2(14.,29.),vec2(35.,56.));
        float stepPath=min(min(toGate,toHouse),min(min(toMeal,toPen),min(toWell,toChurch)));
        float walk=1.-smoothstep(.42,1.76,stepPath+.44*chipped);
        float pen=1.-smoothstep(-.31,.4,max(abs(q.x+11.8)-4.5,abs(q.y-22.8)-4.1)+.275*chipped);
        float track=max(max(.73*path,ruts),max(.77*walk,pen));
        float flake=texture2D(snow,p*.216).g-.718;
        vec2 crystals=texture2D(snowBump,p*.214).rg-.5;
        float dust=smoothstep(.22,.67,.67+chipped*.14+(.5-track)*.55-.38*track-.089*grit.y+flake*1.52);
        float frost=noise(p*37.);
        vec3 ice=vec3(.59,.691,.776)*(.795+.18*frost+.11*fine+.081*chipped+.52*crystals.y+1.97*flake);
        vec3 earth=meadow*vec3(.98,.81,.76)*(.55+frost*.69);
        earth=mix(earth,vec3(.39,.228,.088)*(.68+thatch*.46+.19*chipped),pen*.82);
        meadow=mix(meadow,mix(earth,ice,dust),farm);
        glaze=mix(glaze,glaze*(1.-dust)*.53,farm);
        powder=dust*farm;
        grit=mix(grit,crystals*1.4,powder);
      }
    }
    ${shoreMaterial}
    float pavement=(1.-smoothstep(1.72,2.38,edge-.16*chipped));
    float runway=max(abs(p.y+${serviceRoad}.)-12.,abs(p.x)-386.);
    float paved=1.-smoothstep(-.05,.08,min(runway,edge)+.036*chipped);
    float airfield=1.-smoothstep(0.,.07,runway);
    float shoulders=max(max(apron,pavement),airfield)*(1.-lake);
    float sideRoad=step(outer,spine);
    float width=mix(mix(8.,5.,sideRoad),radius<${beltway}.?8.:5.,step(ramp,drive));
    float inner=step(capital,min(drive,ramp));
    width=mix(width,${capitalWidth},inner);
    width=mix(width,6.,resort);
    float lanePos=edge+width;
    float around=crossStreet;
    if(crossStreet>${corner}.) around=${corner}.+${beltway - corner}.*atan(min(overflow.x,overflow.y),max(overflow.x,overflow.y));
    float run=mix(around,radius,step(ramp,drive));
    float dash=smoothstep(.03,.12,mod(run,6.)-2.95);
    float markings=max(stripe(edge+.33,.09),stripe(lanePos-4.,.09)*step(7.,width)*dash);
    float junction=smoothstep(3.,6.,abs(ramp-drive));
    float meeting=max(crossLane,axial);
    junction=mix(junction,smoothstep(7.,10.,meeting),inner);
    float reflectors=stripe(lanePos-.155,.074)*junction;
    markings*=junction;
    // Raised kerbs, zebra crossings and stop lines around the public squares.
    float crossing=max(stripe(meeting-10.35,1.32)*step(.46,mod(lanePos,.95)),stripe(meeting-13.25,.126));
    markings=max(markings,crossing*step(lanePos,6.12)*inner);
    // A crossing between the two kerbs at the food shop, park and works.
    float passage=p.x>0.?min(min(abs(p.y+78.),abs(p.y-17.)),abs(p.y-132.)):min(abs(p.y-293.),abs(p.y+150.));
    float crosswalk=step(abs(abs(p.x)-632.),7.45);
    float bands=stripe(passage,1.98)*step(.422,mod(abs(p.x)-.27,1.012));
    markings=max(markings,max(bands,stripe(passage-4.1,.145))*crosswalk);
    float bars=step(.51,mod(abs(p.x),1.31))*stripe(abs(p.x)-366.,5.8)*stripe(outer-5.3,4.2);
    float runwayPaint=max(bars,max(stripe(runway+.6,.18),stripe(outer,.19)*step(9.,mod(abs(p.x),18.))));
    markings=mix(markings,runwayPaint,airfield);
    reflectors*=1.-airfield;
    vec3 surface=mix(stone*stone*.51,tar*tar*.47,paved);
    surface*=shade*(1.-.52*puddle)*(1.-.43*stripe(edge-.16,.21));
    surface*=1.-.12*stripe(abs(lanePos-2.1)-.77,.27)*junction;
    vec2 slab=abs(fract(p*vec2(.304,.362))-.5);
    float seam=1.-smoothstep(.012,.036,min(slab.x,slab.y));
    surface*=1.-.26*seam*(1.-paved)*square;
    surface=mix(surface,vec3(.69,.64,.49),markings*wear);
    surface=mix(surface,vec3(.8,.43,.075),reflectors*wear);
    ${promenadeMaterial}
    meadow=mix(meadow,surface,shoulders);
    glaze=mix(glaze,puddle,shoulders);
    puddle=mix(puddle,mix(glaze,.92,lake),wild);
    road=mix(road,mix(mix(.07,.31,beaten),paved,shoulders),wild);
    base=mix(base,meadow,wild);
    vec2 waterNormal=vec2(wave*.044+ripple*.036,ripple*.051+wave*.108);
    bump=mix(bump,grit*1.1*(1.-.85*puddle),wild);
    vec2 roadGrain=texture2D(asphaltBump,uv0).rg-.5;
    bump=mix(bump,roadGrain*(1.12-.93*puddle)+swell*(.019+.061*puddle),paved*shoulders);
    bump=mix(bump,waterNormal,lake);
  }
  // The Dâmbovița between its quays. The river layer above it is translucent.
  float canal=(1.-smoothstep(${halfChannel}.-.3,${halfChannel}.+.2,abs(p.y-350.-6.*sin(p.x*.014))))
    *step(12.5,s)*step(radius,401.);
  if(canal>0.){
    vec2 current=vec2(p.x*.56-time*.19,p.y*3.1+time*.33);
    float wave=noise(current)-.5;
    float ripple=noise(current*vec2(4.7,3.)+time*.91)-.5;
    bump=mix(bump,vec2(wave*.044+ripple*.036,ripple*.051+wave*.108),canal);
    base=mix(base,vec3(.012,.03,.036),canal);
    lake=max(lake,canal);
  }
  if(rain>.01 && range<15. && puddle>.05 && powder<.6) {
    vec2 wave=raindrop(p*2.7)+raindrop(p.yx*2.195+13.17).yx;
    bump+=wave*.167*rain*puddle*(1.-smoothstep(4.,15.,range));
  }
  vec3 normal=normalize(vec3(bump.x,1.,bump.y));
  float fres=pow(1.-clamp(dot(normal,eye),0.,1.),2.);
  float occlusion=getShadowMask();
  float sun=saturate(dot(normal,shadowRay))*occlusion;
  vec3 irradiance=vec3(.303,.374,.446)*airStreet.z*(1.-.12*airZenith.w)+sunColor*sun*sunLevel*.44;
  irradiance=mix(irradiance,vec3(.102,.128,.172)+sun*vec3(.085,.108,.156),dusk);
  base*=irradiance+vec3(.66,.79,1.)*storm;
  vec2 uv=proj.xy/max(proj.w,.001)*.5+.5;
  float spread=(.003+.013*(1.-puddle))*(1.-smoothstep(16.,110.,range));
  uv+=bump*vec2(.072,.24)*(.38+.62*road+lake*.88);
  vec3 ref;
  if(wet>.5){
    ref=texture2D(mirror,uv).rgb*.44;
    ref+=texture2D(mirror,uv+vec2(.001,.002+spread)).rgb*.28;
    ref+=texture2D(mirror,uv-vec2(.001,.002+spread)).rgb*.28;
  }else{
    // Without a street mirror the water shows the open sky between the blocks.
    vec3 up=reflect(-eye,normal);
    up.y=max(.03,up.y);
    ref=airSky(up)*.58;
  }
  float damp=airStreet.x;
  float shine=mix(.19,.62,road)*(.13+.3*damp+(.99-.18*damp)*puddle)*(.13+(.87+.32*damp)*fres);
  shine=mix(shine*(1.-summerAir*.82),.21+.49*fres,lake);
  base+=ref*shine;
  float glint=pow(max(0.,dot(normal,normalize(eye+solarDir))),90.);
  base+=sunColor*.94*glint*(.16+puddle)*occlusion*(1.-.94*dusk);
  base+=vec3(1.,.945,.84)*powder*occlusion*(.74*glint+.34*smoothstep(.767,.93,flecks)*fres)*(1.-.8*dusk);
  float along=mod(s,33.33333)-16.66666;
  float lampDist=length(vec2((r-6.4)*1.3,along));
  // Same order as obstacles.ts: boulevard, 33 m segment, side, axis.
  bool vertical=axis.x<axis.y;
  vec2 street=vertical?p:p.yx;
  float boulevard=floor(street.x*.01+.5);
  float side=step(100.*boulevard,street.x);
  float lamp=(floor(street.y*.03)+12.)*4.+side*2.+(vertical?0.:1.);
  float activeLamp=texture2D(lampMask,(vec2(lamp,4.+boulevard)+.5)/vec2(96.,9.)).r;
  base+=vec3(1.,.367,.079)*(.15+.25*dusk)*exp(-lampDist*.45)*mix(.42+fine,.75+.4*fine,dusk)*activeLamp*(1.-smoothstep(406.,411.,radius));
  // Warm pools on the two causeways, in phase with the suspended lamps.
  if(dusk>.05 && min(p.x,p.y)>444. && min(p.x,p.y)<652. && abs(max(p.x,p.y)-984.)<10.5){
    bool north=p.x>p.y;
    float spacing=north?16.8:21.6;
    float run=min(p.x,p.y)-548.5;
    float i=floor(run/spacing+.5);
    float k=abs(max(p.x,p.y)-984.)-(north?8.08:6.37);
    float lamp=length(vec2(k,(run-i*spacing)*.756));
    float cone=exp(-lamp*lamp*.048);
    if((north&&abs(i)<=5.)||(!north&&abs(i)<=4.&&i!= -1.))
      base+=vec3(.113,.066,.023)*cone*(.64+.65*fine)*dusk;
  }
  vec2 beam=mat2(cos(car.z),sin(car.z),-sin(car.z),cos(car.z))*(p-car.xy);
  float ahead=-beam.y-lights.y;
  // Light from the lamp on this side, and what a dead one lets in from the other.
  vec2 pair=beam.x<0.?lamps.xy:lamps.yx;
  vec2 lobes=(abs(beam.x)+vec2(-lights.x,lights.x))/(.71+abs(ahead)*.24);
  float pools=pair.x*exp(-lobes.x*lobes.x)+max(0.,pair.y-pair.x)*exp(-lobes.y*lobes.y);
  base+=vec3(1.,.77,.44)*pools*smoothstep(-.6,.56,ahead)*exp(-max(0.,ahead)*.137)*(.47+fine)*1.24;
  for(int i=0;i<3;i++){
    base+=pool(p,fire[i].xy,fire[i].z,vec3(1.,.24,.033))*(.48+.38*wear);
  }
  vec3 color=mix(vec3(.08,.14,1.),vec3(1.,.03,.004),patrol.w);
  base+=pool(p,patrol.xy,patrol.z,color);
  if(signal.w>.01){
    vec3 incoming=signal.xyz-world;
    float r2=max(.05,dot(incoming,incoming));
    vec3 light=incoming*inversesqrt(r2);
    float spec=pow(max(0.,dot(reflect(-light,normal),eye)),24.+88.*puddle);
    float glint=spec*(.28+1.23*puddle);
    float spill=max(0.,dot(normal,light))*(.075+.13*wear);
    base+=vec3(1.,.075,.012)*signal.w*(glint+spill)/(1.+r2)*(1.-smoothstep(0.,196.,r2));
  }
  base=inAir(base,world-cameraPosition,1.,fogLimit);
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
  const gardens = new T.DataTexture(gardenFields(), gardenWidth, 4 * gardenDepth, T.RedFormat)
  gardens.magFilter = gardens.minFilter = T.LinearFilter
  gardens.needsUpdate = true
  const uniforms = {
    ...T.UniformsUtils.clone(T.UniformsLib.lights),
    grain: { value: grain },
    mirror: { value: mirror },
    boatInverse: { value: new T.Matrix4() },
    reflection: { value: reflection },
    dusk,
    wet: { value: 1 },
    rain: { value: 1 },
    car: { value: new T.Vector3() },
    lamps: { value: new T.Vector2() },
    lampMask: { value: lampMask },
    terrain: { value: terrain },
    gardens: { value: gardens },
    time: { value: 0 },
    lights: { value: new T.Vector2() },
    fogTint: { value: fogTint },
    fogLimit: { value: 278 },
    sunColor: { value: new T.Color() },
    sunLevel: { value: 3.1 },
    solarDir: { value: new T.Vector3() },
    shadowRay: { value: new T.Vector3() },
    storm: { value: 0 },
    fire: { value: fire },
    patrol: { value: new T.Vector4() },
    signal: { value: new T.Vector4() },
    asphalt: map(asphalt),
    paving: map(paving),
    pavingBump: map(pavingBump),
    asphaltBump: map(asphaltBump),
    sandColour: map(sandColour),
    sandNormal: map(sandNormal),
    snow: map(snow),
    snowBump: map(snowBump),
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
  // Kilometre-long triangles lost centimetres of depth precision at the
  // near plane and could conceal the lake, footprints and surface markings.
  const mesh = new T.Mesh(
    new T.PlaneGeometry(terrainSize + 600, terrainSize + 600, 48, 48).rotateX(-Math.PI / 2),
    material
  )
  mesh.receiveShadow = true
  // The costliest pixels in the game. Draw them after everything that can
  // stand in front of them, but before the sky.
  mesh.renderOrder = 1
  mesh.name = 'Wet asphalt & pavement'
  return { mesh, uniforms, sea: seaSurface(mesh, uniforms) }
}
