import { causewayHalf, resortRoadHalf } from '../litoral.ts'

// Kept inline with the ground material. Only fragments in the SE corner
// enter this branch and the sand textures are shared by all court views.
export const resortRoads = /*glsl*/ `
    float resort=0.;
    float promenade=0.;
    float onBridge=0.;
    if(min(p.x,p.y)>400.) {
      float laneX=min(max(max(690.-p.y,p.y-1118.),min(abs(p.x-696.),abs(p.x-824.))),
        max(abs(p.x-984.),p.y-1118.));
      float laneZ=min(max(max(696.-p.x,p.x-984.),min(abs(p.y-690.),min(abs(p.y-838.),abs(p.y-1118.)))),
        max(abs(p.y-984.),p.x-984.));
      float stretch=min(laneX,laneZ);
      if(stretch-${resortRoadHalf}.<=edge) {
        crossLane=laneX; axial=laneZ;
        edge=capital=stretch-${resortRoadHalf}.;
        resort=1.;
      }
      onBridge=step(crossStreet,669.)*step(abs(radius-984.),${causewayHalf});
      float strip=max(abs(p.x-1016.5)-26.5,abs(p.y-888.)-235.);
      float plaza=max(abs(p.x-1038.)-40.,abs(p.y-936.)-4.2);
      promenade=(1.-smoothstep(-.06,.04,min(strip,plaza)+.034*chipped))*(1.-lake);
    }
`
export const shoreMaterial = /*glsl*/ `
    float beach=0.;
    if(p.x>525. && p.y>525. && p.x+p.y>1338.) {
      float lengthwise=smoothstep(1038.,1046.,p.x+chipped*.76);
      float rim=smoothstep(-10.,-5.,depth+.636*chipped);
      beach=max(lengthwise,rim)*(1.-max(promenade,onBridge));
      // The garden is interrupted by packed paths at the edge of the
      // lagoon. Give the tiny shoreline band a different mineral colour.
      float pathAtLake=1.-smoothstep(.85,2.4,abs(depth+7.)+chipped*.31);
      float walkway=pathAtLake*step(837.,p.x)*step(p.x,972.)*step(842.,p.y)*step(p.y,975.);
      meadow=mix(meadow,gravel*(1.+thatch*.46),walkway);
      if(beach>0.){
        vec2 st=p*.386;
        vec3 granules=texture2D(sandColour,st).rgb;
        vec2 ripples=texture2D(sandNormal,st).xy-.5;
        float slope=mix(noise(p*.137),noise(p*.916),.4)-.5;
        vec3 dunes=granules*granules*vec3(3.43,3.54,3.79)*(.973+slope*.39+.063*chipped);
        // Darker compressed sand and wind ridges. Repeated foot traffic
        // breaks the ripples in a narrow strip under the volleyball net.
        vec2 box=abs(p-vec2(1069.,885.))-vec2(4.5,9.);
        float packed=1.-smoothstep(-.4,.51,max(box.x,box.y)+chipped*.52);
        float tideLine=sin(p.x*3.217+p.y*.47+noise(p*.41)*3.76+slope*.74);
        float washboard=.063*tideLine+.052*(noise(p*.743)-.5)+.25*slope;
        float scatter=noise(p*.744)*.32+noise(p*1.74)*.68;
        dunes*=1.+washboard*(1.-packed)-packed*(.14-.22*(scatter-.5));
        dunes*=vec3(1.,.959,.913);
        float fringe=smoothstep(-5.4,-1.7,depth+.71*chipped);
        float lap=sin(p.x*.62+time*1.72+p.y*.052)+.49*sin(time*1.12+p.y*.196);
        float wetEdge=depth+.78*lap+.25*chipped;
        float edgeWater=smoothstep(-.54,.02,wetEdge);
        // Dark wet sand and the edge of the receding wave share a
        // waterline with the physics. Foam is strongest on the swash.
        float wash=1.-smoothstep(.027,.42,abs(wetEdge+.21));
        vec3 foam=vec3(.69,.85,.82)*(.39+.35*fine+.42*verge);
        vec3 shallow=mix(vec3(.091,.34,.294),vec3(.022,.174,.198),smoothstep(.3,5.,depth));
        vec3 brine=mix(shallow,vec3(.015,.083,.135),smoothstep(5.,33.,depth));
        brine*=.89+wave*.47+mid*.119;
        vec3 strand=mix(dunes*(1.-.56*fringe),brine,edgeWater);
        strand=mix(strand,foam,wash*(.24+.74*wear));
        meadow=mix(meadow,strand,beach);
        lake=mix(lake,edgeWater,beach);
        grit=mix(grit,ripples*(.71-.38*fringe),beach);
        glaze=mix(glaze,.06+.69*fringe,beach);
      }
    }
    apron=max(apron,max(promenade,onBridge));
`
export const promenadeMaterial = /*glsl*/ `
    if(promenade>.0) {
      // Red mosaic strip, honey-coloured cement panels and the white
      // string course along the holiday camp's paved sea wall.
      vec2 k=abs(fract(p*1.32)-.5);
      float f=1.-smoothstep(.009,.027,.5-max(k.x,k.y));
      float strip=stripe(abs(p.x-1035.)-2.612,.63);
      vec3 flags=stone*stone*vec3(1.59,1.399,1.09)*shade;
      flags=mix(flags,vec3(.41,.146,.069)*(.76+.41*fine),strip);
      flags=mix(flags,vec3(.57,.48,.357),stripe(abs(p.x-1035.)-3.13,.061));
      flags*=1.-f*(1.-smoothstep(8.,45.,range))*.31;
      surface=mix(surface,flags,promenade*(1.-paved));
    }
`
