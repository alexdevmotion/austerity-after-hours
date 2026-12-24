import * as T from 'three'
import { hall } from '../../../legends/nadia/places.ts'
import { glazing, windowLight, type Hall } from './light.ts'

/** One long pane behind the sashes. Rippled 1960s glass, thick with dust:
 * from inside it is pure light, from the street a dull mirror. */
export function glassWall(u: Hall) {
  const g = new T.PlaneGeometry(hall.w, glazing.head - glazing.sill + 0.2)
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    fog: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), ...u },
    vertexShader: `
      varying vec3 vPlace;
      #include <fog_pars_vertex>
      void main(){
        vPlace=(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=viewMatrix*vec4(vPlace,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:
      windowLight +
      `
      varying vec3 vPlace;
      #include <common>
      #include <fog_pars_fragment>
      float hash(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*43.7);}
      float soft(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
      void main(){
        vec3 ray=normalize(vPlace-cameraPosition);
        float x=mod(vPlace.x-GX,6.)-3.;
        vec2 pane=floor(vec2((x+HALF)/PANE,(vPlace.y-SILL)/ROW));
        float odd=hash(pane+floor(vPlace.x/6.)*17.);
        vec3 c;
        if(ray.z<0.){
          // Inside, looking out: sky, a pale roofline, and the glow around the sun.
          vec3 r=ray+vec3((soft(vPlace.xy*5.)-.5)*.05,(soft(vPlace.xy*4.+9.)-.5)*.05,0.);
          float up=r.y/max(.08,-r.z);
          float skyline=smoothstep(-.03,.05,up-.075-.09*step(.45,hash(vec2(floor(r.x/-r.z*7.),3.)))-.05*hash(vec2(floor(r.x/-r.z*19.),8.)));
          float hot=max(0.,dot(normalize(r),uSun));
          vec3 day=mix(uGlass*vec3(.72,.62,.52),uGlass*.98,smoothstep(-.05,.9,up));
          day=mix(day*vec3(.62,.58,.56),day,skyline);
          day+=uGold*(.3*pow(hot,5.)+1.1*pow(hot,40.)+3.*pow(hot,300.));
          float dirt=.8+.2*soft(vPlace.xy*2.3)-.16*smoothstep(.9,.0,vPlace.y-SILL)+.12*(odd-.5);
          vec3 night=mix(vec3(.012,.02,.042),vec3(.05,.05,.062),smoothstep(.3,.0,up))*(.6+.4*skyline);
          night+=vec3(.5,.3,.11)*step(.972,hash(floor(vec2(r.x/-r.z*46.,up*60.))))*(1.-skyline)*.7;
          c=mix(night,day*dirt,uDay);
          c+=haze(cameraPosition,vPlace);
        }else{
          // From the street: the sky lies on it, and the hall glows behind.
          vec3 r=reflect(ray,vec3((odd-.5)*.03,(hash(pane+5.)-.5)*.03,-1.));
          float f=.1+.75*pow(1.-abs(ray.z),3.);
          vec3 sky=mix(vec3(.74,.62,.52),vec3(.42,.5,.62),smoothstep(0.,.6,r.y))*mix(.09,1.,uDay);
          vec3 room=mix(vec3(1.05,.66,.33)*(.55+.35*smoothstep(1.,6.,vPlace.y)),vec3(.1,.085,.07),uDay)*(.7+.5*odd);
          c=mix(room,sky,f);
        }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  m.name = 'Sala de gimnastică · geam'
  const mesh = new T.Mesh(g, m)
  mesh.position.set(hall.x, (glazing.head + glazing.sill) / 2, glazing.z - 0.02)
  mesh.name = m.name
  return mesh
}

/** Chalk in the light. Every mote keeps to a lazy loop and only shows
 * where a shaft crosses it. */
export function dust(u: Hall, count: number) {
  const g = new T.BufferGeometry()
  const p = new Float32Array(count * 3),
    seed = new Float32Array(count)
  let s = 1989
  const rand = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < count; i++) {
    p[i * 3] = 1082 + rand() * 30
    p[i * 3 + 1] = 0.3 + rand() ** 1.2 * 6
    p[i * 3 + 2] = -316 + rand() * 24
    seed[i] = rand()
  }
  g.setAttribute('position', new T.BufferAttribute(p, 3))
  g.setAttribute('seed', new T.BufferAttribute(seed, 1))
  g.boundingSphere = new T.Sphere(new T.Vector3(1097, 3, -304), 22)
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: u,
    vertexShader:
      windowLight +
      `
      attribute float seed; varying float vLight;
      void main(){
        vec3 p=position;
        float t=uClock*(.05+.06*seed)+seed*40.;
        p+=vec3(sin(t+seed*9.)*.9+uClock*.012,sin(t*.73+seed*21.)*.5,cos(t*.61)*.8);
        vec4 mv=viewMatrix*vec4(p,1.);
        float d=-mv.z;
        float toward=max(0.,dot(normalize(p-cameraPosition),uSun));
        vLight=sunPatch(p)*(.12+.88*pow(toward,2.5))*smoothstep(.5,2.,d)*smoothstep(17.,7.,d)*(.4+.6*fract(seed*7.))*uDay*uHaze;
        gl_Position=vLight>.004?projectionMatrix*mv:vec4(0.,0.,-9.,1.);
        gl_PointSize=min(7.,(1.1+2.4*fract(seed*13.))*projectionMatrix[1][1]*3.4/d+1.);
      }`,
    fragmentShader: `
      uniform vec3 uGold; varying float vLight;
      void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(uGold*vLight*exp(-r*r*3.)*(1.-smoothstep(.8,1.,r)),0.);}`,
  })
  // Leave the mirror mask in the target's alpha alone.
  m.blending = T.CustomBlending
  m.blendSrc = m.blendDst = T.OneFactor
  m.blendSrcAlpha = T.ZeroFactor
  m.blendDstAlpha = T.OneFactor
  m.name = 'Sala de gimnastică · cretă în aer'
  const points = new T.Points(g, m)
  points.name = m.name
  return points
}

/** What the sun sees of the building. Never drawn, only cast. */
export function shade(boxes: readonly (readonly [number, number, number, number, number, number])[]) {
  const parts = boxes.map(([x, y, z, w, h, d]) => new T.BoxGeometry(w, h, d).translate(x, y, z))
  const g = new T.BufferGeometry()
  const xyz: number[] = [],
    index: number[] = []
  for (const part of parts) {
    const base = xyz.length / 3
    xyz.push(...part.attributes.position.array)
    for (const i of part.index!.array) index.push(base + i)
    part.dispose()
  }
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setIndex(index)
  const m = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide })
  const mesh = new T.Mesh(g, m)
  mesh.castShadow = true
  mesh.name = 'Sala de gimnastică · umbră'
  return mesh
}
