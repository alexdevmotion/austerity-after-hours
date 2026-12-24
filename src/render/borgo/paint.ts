import * as T from 'three'
import { gloss } from '../gloss.ts'
import { surface, type Natural } from '../natural.ts'

/** Every shader of the corner reads the city's own weather, clock, lamps and
 * noise. Photographs are laid by world position, so the verge of the road and
 * the forest floor beside it meet without a seam. */
export function palette(scene: T.Scene) {
  const ground = scene.getObjectByName('Wet asphalt & pavement') as
    T.Mesh<T.BufferGeometry, T.ShaderMaterial> | undefined
  const u = ground?.material.uniforms
  const common = {
    grain: u?.grain ?? { value: null },
    tarmac: u?.asphalt ?? { value: null },
    tarmacBump: u?.asphaltBump ?? { value: null },
    air: u?.fogTint ?? { value: new T.Color(0x9aa39c) },
    night: u?.dusk ?? { value: 0 },
    rain: u?.rain ?? { value: 0 },
    clock: u?.time ?? { value: 0 },
    sunDir: u?.solarDir ?? { value: new T.Vector3(0.2, 0.8, 0.5) },
    vehicle: u?.car ?? { value: new T.Vector3() },
    beams: u?.lights ?? { value: new T.Vector2() },
    lampOn: u?.lamps ?? { value: new T.Vector2() },
  }
  const photo = (name: Natural, ...maps: ('diff' | 'nor' | 'arh')[]) =>
    Object.fromEntries(maps.map((map) => [name + '_' + map, { value: surface(name)[map] }]))

  function paint(
    name: string,
    parts: { maps: Record<string, T.IUniform>; pars: string; vertex?: string; body: string; mirror: string },
    options: T.MeshLambertMaterialParameters = {}
  ) {
    const m = new T.MeshLambertMaterial(options)
    m.name = name
    m.customProgramCacheKey = () => 'borgo ' + name
    const samplers = Object.keys(parts.maps)
      .map((key) => `uniform sampler2D ${key};\n`)
      .join('')
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, common, parts.maps)
      const [declared = '', assigned = ''] = (parts.vertex ?? '|').split('|')
      shader.vertexShader =
        'varying vec3 vLand,vStone;\n' +
        declared +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
 vLand=position;vStone=normal;
 #ifdef USE_INSTANCING
  vLand=(instanceMatrix*vec4(position,1.)).xyz;vStone=normalize(mat3(instanceMatrix)*normal);
 #endif
 ` + assigned
        )
      shader.fragmentShader =
        'varying vec3 vLand,vStone;\n' +
        declared.replace(/attribute[^;]*;/g, '') +
        shared +
        samplers +
        parts.pars +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
 vec3 bump=vec3(0.);float film=0.,ripple=0.;vec3 glow=vec3(0.);
 vec3 toEye=cameraPosition-vLand;float range=length(toEye);toEye/=range;
${parts.body}`
          )
          .replace(
            '#include <normal_fragment_maps>',
            '#include <normal_fragment_maps>\n normal=normalize(normal+mat3(viewMatrix)*bump);'
          )
          .replace(
            '#include <opaque_fragment>',
            `vec3 lay=normalize(inverseTransformDirection(normal,viewMatrix));
 // Rain rings are too small to draw. A warped cross sea of short waves reads
 // the same and has no visible period; it dies out before it can shimmer.
 vec2 sea=vLand.xz*mat2(.83,.56,-.56,.83);sea+=.31*sin(sea.yx*2.3+vec2(clock*1.3,-clock*1.1));
 vec2 drizzle=sin(sea*13.7+vec2(clock*7.1,-clock*6.3))+sin(sea.yx*22.9-vec2(clock*8.7,clock*9.4));
 vec3 flat_=normalize(mix(lay,vec3(0.,1.,0.),film*.93)+ripple*.0085*exp(-range*.055)*vec3(drizzle.x,0.,drizzle.y));
 float facing=clamp(dot(toEye,flat_),0.,1.);
 float mirrored=film*mix(.07,1.,pow(1.-facing,3.4));
 vec3 heading=reflect(-toEye,flat_);
 outgoingLight=mix(outgoingLight,overhead(heading),mirrored*.8);
 outgoingLight+=headlamps(vLand,lay)*(diffuseColor.rgb+film*.05)+glow;
 #include <opaque_fragment>` + gloss(parts.mirror)
          )
    }
    return m
  }

  const vertex = 'attribute vec4 cover;varying vec4 vCover;\n|vCover=cover;'
  const land = paint('Codru', {
    maps: {
      ...photo('litter', 'diff', 'nor', 'arh'),
      ...photo('turf', 'diff', 'arh'),
      ...photo('moss', 'diff'),
      ...photo('crag', 'diff', 'nor', 'arh'),
      ...photo('rubble', 'diff', 'arh'),
    },
    pars: soil + rock + court,
    vertex,
    body: `
 vec3 up=normalize(vStone);vec4 lay4=vCover;
 float steep=1.-up.y;
 vec3 base;float damp;
 earth(vLand.xz,lay4,range,base,bump,damp);
 float ragged=.16*(blot(vLand.xz*.41+vLand.y*.3)-.5)+.14*(blot(vLand.xz*1.7+vLand.y)-.5);
 float cliff=smoothstep(.27,.4,steep+ragged+.1*lay4.y);
 if(cliff>.004){
  vec3 stone,edge;crags(vLand,up,range,lay4.y,stone,edge);
  base=mix(base,stone,cliff);bump=mix(bump,edge,cliff);damp=mix(damp,.3,cliff);
 }
 diffuseColor.rgb=base*(1.-.26*damp);
 film=damp*.1*(1.-smoothstep(20.,70.,range));
 // Only the rolled yards carry more than a full share of stone.
 float yard=smoothstep(1.,1.07,lay4.z)*(1.-cliff);
 if(yard>.004)forecourt(vLand.xz,yard,range,diffuseColor.rgb,bump,film);
 ripple=max(0.,film-.4)*(.25+rain*1.6);`,
    mirror: 'film*.5',
  })

  const road = paint('DN 17', {
    maps: {
      ...photo('litter', 'diff', 'nor', 'arh'),
      ...photo('turf', 'diff', 'arh'),
      ...photo('rubble', 'diff', 'nor', 'arh'),
    },
    pars: '#define PAVED\nuniform sampler2D tarmac,tarmacBump;\n' + soil + pavement + court,
    vertex: 'attribute vec4 cover;attribute vec4 lane;varying vec4 vCover,vLane;\n|vCover=cover;vLane=lane;',
    body: `
 vec3 base,verge,vergeBump;float damp,pool=0.;
 earth(vLand.xz,vCover,range,verge,vergeBump,damp);
 verge*=1.-.26*damp;
 float yard=smoothstep(1.,1.07,vCover.z);
 if(yard>.004)forecourt(vLand.xz,yard,range,verge,vergeBump,pool);
 carriageway(vLand.xz,vLane,range,base,bump,film);
 // The lane attribute carries metres across, metres along, the share of
 // asphalt and the half-width of the carriageway.
 float q=abs(vLane.x)-vLane.w;
 float fray=.52*(blot(vLand.xz*1.9)-.5)+.34*(blot(vLand.xz*.63)-.5);
 float off=smoothstep(.62,1.7,q+fray*1.7);
 diffuseColor.rgb=mix(base,verge,off);
 bump=mix(bump,vergeBump,off);film=mix(film,pool,off);ripple=film*(.25+rain*1.6);`,
    mirror: 'film',
  })

  const trim = paint(
    'Lemn, piatră și var',
    {
      maps: {
        ...photo('planks', 'diff', 'nor'),
        ...photo('masonry', 'diff', 'nor'),
        ...photo('slates', 'diff', 'nor'),
      },
      pars: joinery,
      vertex: 'attribute float finish;varying float vFinish;\n|vFinish=finish;',
      body: `
 vec3 up=normalize(vStone);
 craft(vLand,up,vFinish,range,diffuseColor.rgb,bump,glow);
 float cap=smoothstep(.6,.95,up.y);
 film=.12*cap*(1.-step(2.5,vFinish)*step(vFinish,3.5));`,
      mirror: 'film*.6',
    },
    { vertexColors: true, side: T.DoubleSide }
  )

  const boulder = paint('Stâncă', {
    maps: { ...photo('crag', 'diff', 'nor', 'arh'), ...photo('moss', 'diff') },
    pars: rock,
    body: `
 vec3 up=normalize(vStone);vec3 stone,edge;
 crags(vLand,up,range,.75,stone,edge);
 diffuseColor.rgb=stone;bump=edge;film=.12*up.y;`,
    mirror: 'film*.5',
  })
  return { land, road, trim, boulder, paint, common, photo }
}
export type Palette = ReturnType<typeof palette>

const shared = `
uniform sampler2D grain;
uniform vec3 air,sunDir,vehicle;
uniform vec2 beams,lampOn;
uniform float night,rain,clock;
float blot(vec2 p){return texture2D(grain,p/512.).g;}
vec2 spin(vec2 p){return vec2(p.x*.8-p.y*.6,p.x*.6+p.y*.8);}
// What a wet surface mirrors when nothing traces it: the dark wall of the
// forest, and the pale gap of sky above the road.
vec3 overhead(vec3 r){
 float gap=smoothstep(.02,.42,r.y+.05*sin(r.x*17.)+.04*sin(r.z*23.+1.));
 vec3 pale=air*mix(vec3(1.02),vec3(.72,.82,.98),smoothstep(.2,.9,r.y));
 vec3 trunks=air*vec3(.16,.17,.12);
 return mix(trunks,pale,gap);
}
vec3 headlamps(vec3 at,vec3 n){
 if(lampOn.x+lampOn.y<=0.)return vec3(0.);
 vec2 d=at.xz-vehicle.xy,ray=-vec2(sin(vehicle.z),cos(vehicle.z));
 float r=dot(d,ray),right=dot(d,vec2(-ray.y,ray.x)),side=abs(right),ahead=r-beams.y,depth=max(0.,ahead);
 float across=(side-beams.x)/(.43+depth*.219);
 float cone=exp(-across*across)*smoothstep(-.23,1.56,ahead)*exp(-depth*.062);
 float pool=smoothstep(0.,4.,ahead)*exp(-depth*.055)*exp(-side*side/(2.7+.054*depth*depth));
 return vec3(1.7,1.3,.82)*(cone*1.3*(right<0.?lampOn.x:lampOn.y)+pool*.4*(lampOn.x+lampOn.y));
}
`
const soil = `
// Two scales of each photograph, turned against each other, hide its repeat.
void earth(vec2 p,vec4 lay,float range,out vec3 c,out vec3 bump,out float damp){
 vec2 q=spin(p);
 float a=blot(p*.052),b=blot(q*.19+a*2.),f=blot(p*.83+b*3.);
 float close=1.-smoothstep(16.,90.,range);
 vec3 l1=texture2D(litter_diff,p/1.6).rgb,l2=texture2D(litter_diff,q/6.1+.37).rgb;
 vec3 leaves=mix(l1,l2,mix(.72,.28+.3*b,close));
 leaves*=mix(vec3(.74,.62,.5),vec3(1.12,.92,.66),smoothstep(.3,.7,a*.6+b*.4));
 vec3 g1=texture2D(turf_diff,p/2.).rgb,g2=texture2D(turf_diff,q/7.7+.61).rgb;
 vec3 grass=mix(g1,g2,mix(.7,.3,close));
 float dry=smoothstep(.34,.68,a*.55+f*.2+.25*b);
 grass*=mix(vec3(.45,.62,.27),vec3(.78,.68,.34),dry);
 vec3 stones=mix(texture2D(rubble_diff,q/2.).rgb,texture2D(rubble_diff,p/7.).rgb,.35)*vec3(.62,.6,.57);
 vec3 lh=texture2D(litter_arh,p/1.6).rgb;
 vec2 gh=texture2D(turf_arh,p/2.).rb,rh=texture2D(rubble_arh,q/2.).rb;
 float wood=lay.x+.34*(b-.5)+.24*(f-.5),stony=lay.z+.4*(f-.5)*step(.02,lay.z)+.2*(b-.5)*step(.02,lay.z);
 vec3 w=vec3(wood*1.1+.42*lh.b,(1.-wood)*.92+.4*gh.y,stony*1.5+.42*rh.y);
 float top=max(w.x,max(w.y,w.z));
 w=max(w-top+.24,0.);w/=w.x+w.y+w.z;
 float shade=dot(w,vec3(lh.r,gh.x,rh.x));
 c=(leaves*w.x+grass*w.y+stones*w.z)*mix(1.,shade,.75*close+.2);
 // Soaked black earth shows in the hollows near water.
 c=mix(c,c*vec3(.52,.5,.46),lay.y*smoothstep(.35,.7,f*.5+b*.5)*.8);
 c*=.8+.42*blot(p*.019+.5)*(.75+.5*b);
 c*=lay.w;
 vec2 t=(texture2D(litter_nor,p/1.6).rg-.5)*2.;
 bump=vec3(t.x,0.,t.y)*(w.x*.8+w.y*.34+w.z*.5)*close;
 damp=.42+.4*lay.y+.3*rain;
}
`
const rock = `
void crags(vec3 at,vec3 n,float range,float wet,out vec3 c,out vec3 bump){
 vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;
 vec2 px=at.zy/3.2,py=at.xz/3.2,pz=at.xy/3.2;
 float a=blot(at.xz*.09+at.y*.13),b=blot(vec2(at.x+at.z,at.y*2.1)*.37);
 vec3 d=texture2D(crag_diff,px).rgb*w.x+texture2D(crag_diff,py).rgb*w.y+texture2D(crag_diff,pz).rgb*w.z;
 vec3 far=texture2D(crag_diff,vec2(at.x*.7-at.z*.7,at.y*1.1)/13.).rgb;
 float grey=dot(d,vec3(.4,.4,.2)),big=dot(far,vec3(.4,.4,.2));
 // Andesite rather than sandstone: keep the fractures, lose the red.
 d=mix(vec3(grey),d,.3)*vec3(.86,.82,.75)*(.46+big*2.9);
 float seam=smoothstep(.5,.62,blot(vec2(at.x*.6+at.z*.5,at.y*3.7)*.52+a));
 d*=1.-.34*seam;
 vec3 m=texture2D(moss_diff,mix(at.xz,vec2(at.x+at.z,at.y),step(n.y,.6))/2.4).rgb;
 float green=smoothstep(.4,.66,n.y*.72+.3*a+.26*b+.1*wet-.14);
 c=mix(d,m*mix(vec3(.62,.72,.42),vec3(.9,.8,.6),b),green*.8);
 c*=mix(1.,texture2D(crag_arh,pz).r,.6);
 c*=.72+.5*b;
 vec2 tx=texture2D(crag_nor,px).rg-.5,tz=texture2D(crag_nor,pz).rg-.5,ty=texture2D(crag_nor,py).rg-.5;
 bump=(vec3(0.,tx.y,tx.x)*w.x+vec3(tz.x,tz.y,0.)*w.z+vec3(ty.x,0.,ty.y)*w.y)*2.3*(1.-smoothstep(40.,170.,range)*.7);
}
`
const court = `
// Rain stands where the lorries turn, and leaves blow into what is left.
void forecourt(vec2 p,float share,float range,inout vec3 c,inout vec3 bump,inout float film){
 float a=blot(p*.09+9.),b=blot(spin(p)*.43),f=blot(p*2.1);
 float close=1.-smoothstep(24.,110.,range);
 float puddle=smoothstep(.57,.605,a*.44+b*.4+.14*f+.05*rain)*share;
 float drift=smoothstep(.5,.7,blot(p*.17+vec2(b,f)*.8)*.62+b*.38);
 float leaf=smoothstep(0.,.1,texture2D(litter_arh,p/1.6).b-(1.02-drift*.6)+.22*(f-.5))*share*(1.-.75*puddle)*(.3+.7*close);
 c*=mix(1.,.62+.5*a,share);
 c=mix(c,texture2D(litter_diff,p/1.6).rgb*vec3(1.2,.9,.62),leaf*.9);
 c*=1.-.42*puddle;
 bump*=1.-puddle;
 film=max(film,max(puddle*.95,.17*share*(1.-leaf))*mix(.75,1.,close));
}
`
const pavement = `
float stripe(float t,float s){float w=max(.012,min(.4,fwidth(t)*.7));return 1.-smoothstep(s-w,s+w,abs(t));}
void carriageway(vec2 p,vec4 lane,float range,out vec3 c,out vec3 bump,out float film){
 float x=lane.x,q=abs(x),s=lane.y;
 float a=blot(p*.11),b=blot(spin(p)*.47),f=blot(p*2.3),wide=blot(p*.031);
 float close=1.-smoothstep(20.,120.,range);
 // Two wheel tracks in each lane of the highway, two altogether on the drive.
 float single=step(lane.w,3.6);
 float rut=mix(max(exp(-pow((q-1.33)*2.6,2.)),exp(-pow((q-2.77)*2.6,2.))),exp(-pow((q-.82)*2.1,2.)),single);
 // Asphalt, laid in 1971 and patched whenever somebody important came by.
 vec3 grit=texture2D(tarmac,p*.186).rgb;
 vec3 tar=(grit*.185+.008)*(.62+.42*a)*vec3(.92,.97,1.03);
 vec2 bay=vec2(x*.24+3.,s*.09);
 float cell=fract(sin(dot(floor(bay),vec2(12.99,78.23)))*43758.5);
 vec2 rim=abs(fract(bay)-.5);
 float patched=step(.74,cell)*step(max(rim.x*1.02+.03*(f-.5),rim.y+.012*(f-.5)),.47);
 tar=mix(tar,tar*.56,patched*close);
 vec2 seam=p+vec2(f,b)*.35+(blot(p*6.1)-.5)*.3;
 float crack=smoothstep(.022,.003,abs(blot(seam*2.6)-.5))*smoothstep(.52,.62,a)*smoothstep(.35,.6,wide+.1)*.7
  +smoothstep(.05,.012,abs(x+.16*(f-.5)+.05*(blot(p*7.)-.5)))*smoothstep(.45,.6,blot(vec2(s*.21,3.)));
 crack*=1.-smoothstep(9.,34.,range);
 tar*=1.-.5*min(1.,crack)*(1.-patched);
 tar*=1.-.17*rut;
 float worn=.35+.65*smoothstep(.3,.62,f*.45+b*.55);
 float paint=stripe(q-3.78,.06)+.8*stripe(x,.055)*step(fract(s/9.),.36);
 tar=mix(tar,vec3(.56,.55,.49),clamp(paint,0.,1.)*worn*(1.-smoothstep(90.,230.,range))*step(3.9,lane.w));
 // Rolled stone, dark with rain, with a mossy crown between the tracks.
 vec3 s1=texture2D(rubble_diff,p/2.).rgb,s2=texture2D(rubble_diff,spin(p)/5.3).rgb;
 vec3 rh=texture2D(rubble_arh,p/2.).rgb;
 vec3 metal=mix(s1,s2,mix(.62,.3,close))*vec3(.335,.33,.32)*mix(1.,rh.r,.7);
 metal*=(.74+.5*a)*(1.-.34*rut);
 float crown=mix(smoothstep(.62,.0,q),smoothstep(.4,.05,q),single)*.55+smoothstep(lane.w-.9,lane.w+.3,q)*.6;
 vec3 tuft=texture2D(turf_diff,p/2.).rgb*vec3(.4,.5,.24);
 metal=mix(metal,tuft,smoothstep(.62,.8,crown+.4*(f-.5)+.3*(b-.5)));
 float sealed=smoothstep(.4,.6,lane.z+.5*(b-.5)+.2*(f-.5));
 c=mix(metal,tar,sealed);
 // Leaves gather against both edges and drift across in windrows.
 vec3 lh=texture2D(litter_arh,p/1.6).rgb;
 float drift=smoothstep(.35,1.,q/lane.w)*.66+.42*smoothstep(.56,.72,blot(vec2(x*.4,s*.12)+b))-.32*rut*(1.-smoothstep(lane.w-1.,lane.w,q))+.12;
 float leaf=smoothstep(.0,.09,lh.b-(1.04-drift*.62)+.22*(f-.5))*(.3+.7*close);
 vec3 fallen=texture2D(litter_diff,p/1.6).rgb*vec3(1.2,.9,.62);
 // Standing water: ruts on the stone, broad shallow sheets on the asphalt.
 float hollow=mix(blot(vec2(x*1.5,s*.42)+7.)*.5+.3*b+.2*f+.17*rut,a*.42+b*.4+.1*rut+.12*wide,sealed)+.16*(wide-.5);
 float puddle=smoothstep(mix(.645,.56,sealed),mix(.69,.6,sealed),hollow+.05*rain)*(1.-smoothstep(lane.w+.1,lane.w+.9,q));
 leaf*=1.-.72*puddle;
 c=mix(c,fallen,leaf*.92);
 c*=mix(1.,.56,puddle);
 float skin=mix(.2+.16*rut,.42+.22*rut+.12*a,sealed);
 film=max(puddle*.95,skin*(1.-leaf*.8)*(1.-.55*crack));
 film*=mix(.75,1.,close);
 vec2 n=mix(texture2D(rubble_nor,p/2.).rg-.5,(texture2D(tarmacBump,p*.186).rg-.5)*.55,sealed);
 bump=vec3(n.x,0.,n.y)*1.25*(1.-puddle)*close;
}
`
const joinery = `
void craft(vec3 at,vec3 n,float kind,float range,inout vec3 c,out vec3 bump,out vec3 glow){
 vec3 w=abs(n);
 bool side=w.x>w.z;
 float along=side?at.z:at.x;
 vec2 wall=w.y>.7?at.xz:vec2(along,at.y);
 float a=blot(wall*.31+at.y*.07),b=blot(wall*2.9);
 float close=1.-smoothstep(30.,120.,range);
 bump=vec3(0.);glow=vec3(0.);
 vec2 n2=vec2(0.);
 if(abs(kind-9.)<.5||abs(kind-10.)<.5||abs(kind-11.)<.5){
  vec2 uv=(abs(kind-11.)<.5?wall.yx:wall)/1.8;
  vec3 d=texture2D(planks_diff,uv).rgb;n2=texture2D(planks_nor,uv).rg-.5;
  if(abs(kind-11.)<.5)n2=n2.yx;
  c*=d*vec3(7.4,7.7,8.1)*(.66+.5*a);
 }else if(abs(kind-1.)<.5){
  vec2 uv=wall/2.6;
  vec3 d=texture2D(masonry_diff,uv).rgb;n2=(texture2D(masonry_nor,uv).rg-.5)*1.5;
  float moss=smoothstep(.55,.75,a*.6+b*.2+.2*(1.-smoothstep(0.,2.,abs(fract(at.y*.13)-.5)*4.)));
  c*=d*vec3(2.5,2.7,3.)*(.6+.55*a);
  c=mix(c,c*vec3(.55,.75,.35),moss*.6);
 }else if(abs(kind-13.)<.5){
  vec2 uv=(w.y>.35?vec2(side?at.z:at.x,length(side?at.xy:at.zy)*1.):wall)/1.3;
  uv=vec2(side?at.z:at.x,at.y*1.35)/1.35;
  vec3 d=texture2D(slates_diff,uv).rgb;n2=(texture2D(slates_nor,uv).rg-.5)*1.4;
  c*=d*vec3(4.3,4.2,4.1)*(.6+.6*a)*mix(1.,.72+.5*b,close);
 }else if(abs(kind-5.)<.5){
  // Hay: long stalks that hang the way the rain ran.
  float stalk=blot(vec2((at.x-at.z)*21.,at.y*1.7))*.6+blot(vec2((at.x+at.z)*47.,at.y*4.))*.4;
  c*=(.42+.95*stalk)*(.8+.4*a);n2=vec2(stalk-.5,0.)*1.2;
 }else if(kind>2.5&&kind<3.5){
  glow=c*(.55+1.15*night)*(.8+.3*b);c*=.2;
 }else{
  // Lime, enamel and paint all weather the same way: rain streaks from the
  // top, splashed earth and algae from the ground.
  c*=.7+.3*a+.16*b;
  float streak=smoothstep(.52,.78,blot(vec2(along*3.1,at.y*.23)))*(1.-w.y);
  c=mix(c,c*vec3(.62,.6,.5),.5*streak+.3*smoothstep(.55,.75,b));
 }
 if(w.y>.7)bump=vec3(n2.x,0.,n2.y);
 else bump=side?vec3(0.,n2.y,n2.x):vec3(n2.x,n2.y,0.);
 bump*=1.5*close;
}
`
