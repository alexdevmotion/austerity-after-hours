import * as T from 'three'
import { makeProjector } from '../models/projector.ts'
import { booth, coda, projector } from '../plan/districts.ts'
import { still } from '../plan/workbench.ts'
import type { Simulation } from '../simulation.ts'
import { distance, local } from '../world.ts'

const w = 42,
  h = (w * 9) / 16,
  top = 34.55,
  z = -421.1
const lens = local(projector, 0, -0.53)
const bulb = new T.Vector3(lens.x, 1.53, lens.z)
const centre = new T.Vector3(0, top - h / 2, z)
const smooth = T.MathUtils.smoothstep

/** Every view looks at the same hanging screen, even from a passing car.
 * The cloth deploys from the cornice. Projection stays in wall coordinates. */
function curtain() {
  return new T.ShaderMaterial({
    uniforms: {
      image: { value: null as T.Texture | null },
      time: { value: 0 },
      edge: { value: 0 },
      error: { value: 0 },
      light: { value: 0 },
      coda: { value: false },
      elapsed: { value: 0 },
    },
    vertexShader: `
      uniform float time,edge;
      varying vec2 at;
      varying float shade;
      void main(){
        at=vec2(uv.x,1.-(1.-uv.y)*edge);
        float s=position.x,depth=sin(uv.y*3.14159);
        float wave=sin(s*1.4+sin(.48*time+at.y*1.78)*.64);
        float billow=sin(s*.56+time*1.32+uv.y);
        vec3 p=position;
        p.y-=.13*depth*(1.-s*s*.002);
        p.z+=depth*(.12*wave+.19*billow);
        shade=.94+.091*wave+.04*billow;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D image;
      uniform float time,elapsed,light,error;
      uniform bool coda;
      varying vec2 at;
      varying float shade;
      float hash(vec2 p){return fract(sin(dot(p,vec2(11.237,91.919)))*4321.678);}
      void main(){
        vec2 a=at;
        float row=floor(at.y*385.);
        float t=floor(time*24.);
        float snow=hash(floor(at*vec2(644.,385.))+t);
        float jitter=hash(vec2(row,t));
        float wobble=sin(time*8.4+a.y*16.)*.002;
        float strip=1.-smoothstep(0.,.04,abs(a.y-fract(.34*time)));
        a.x+=abs(error)*((jitter-.5)*.032+strip*.11+wobble);
        float ghost=error*.056;
        vec3 ink=texture2D(image,a).rgb;
        if(abs(error)>.01){
          ink.r=texture2D(image,a+vec2(ghost,0.)).r;
          ink.b=texture2D(image,a-vec2(ghost,0.)).b;
          ink+=abs(error)*(.075*snow+.064*strip);
        }
        if(coda){
          // The recorded clap is followed by different flats responding.
          // Only the amber lamps change. The night sky and masonry stay put.
          vec2 unit=floor(vec2(a.x*12.,a.y*7.2+.22));
          float rise=8.54+2.34*hash(unit);
          float lamp=smoothstep(.015,.178,ink.r-ink.b);
          float live=smoothstep(rise,rise+.07,elapsed);
          ink=mix(ink,ink*.026+vec3(.002,.006,.009),lamp*(1.-live));
          ink+=.24*ink*lamp*exp(-7.*abs(elapsed-rise));
        }
        float flicker=.973+.035*hash(vec2(t,34.));
        float line=.969+.032*sin(3.14*row+.66);
        float vignette=1.09-dot(at-.5,at-.5)*.59;
        vec3 lit=ink*vec3(1.48,1.46,1.43)*vignette*line*flicker;
        lit+=vec3(.008,.015,.022)+snow*.009;
        vec2 hem=min(at,1.-at);
        float seam=step(.994,fract(at.x*8.));
        vec3 col=mix(vec3(.08,.082,.086),lit,light)*shade*(1.-seam*.17);
        if(hem.x<.006||hem.y<.011)col=vec3(.025,.022,.021);
        gl_FragColor=vec4(col,1.);
      }
    `,
  })
}

/** Intersect the view ray with each of five half spaces of the truncated
 * projection volume. Only one face is shaded, regardless of viewing angle. */
function haze() {
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([x, y]) => new T.Vector3((w * x) / 2, top - h / 2 + (h * y) / 2, z))
  const positions: number[] = []
  const planes: T.Vector4[] = []
  for (let i = 0; i < 4; i++) {
    const a = corners[i],
      b = corners[(i + 1) % 4]
    const normal = new T.Vector3().crossVectors(a.clone().sub(bulb), b.clone().sub(bulb)).normalize()
    planes.push(new T.Vector4(normal.x, normal.y, normal.z, -normal.dot(bulb)))
    positions.push(...bulb.toArray(), ...a.toArray(), ...b.toArray())
  }
  for (const i of [0, 2, 1, 0, 3, 2]) positions.push(...corners[i].toArray())
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  const mat = new T.ShaderMaterial({
    uniforms: { lens: { value: bulb }, edges: { value: planes }, clock: { value: 0 }, light: { value: 0 } },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.FrontSide,
    vertexShader: `
      varying vec3 world;
      void main(){world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
    `,
    fragmentShader: `
      varying vec3 world;
      uniform vec3 lens;
      uniform vec4 edges[4];
      uniform float clock,light;
      void main(){
        vec3 d=normalize(world-cameraPosition);
        float lo=0.,hi=95.;
        for(int i=0;i<5;i++){
          vec4 n=vec4(0.,0.,1.,421.1);
          if(i<4)n=-edges[i];
          float den=dot(n.xyz,d);
          float v=dot(n.xyz,cameraPosition)+n.w;
          if(abs(den)<.00001){if(v<0.)discard;}
          else if(den>0.)lo=max(lo,-v/den);
          else hi=min(hi,-v/den);
        }
        float volume=max(0.,hi-lo);
        vec3 middle=cameraPosition+(.5*(lo+hi))*d-lens;
        float streak=sin(31.*middle.x/max(.15,-middle.z)+sin(clock*.18)*.04);
        float falloff=volume/(1.+dot(middle,middle)*.19);
        gl_FragColor=vec4(vec3(.63,.78,1.)*light*(.97+.1*streak),min(.18,falloff*.059));
      }
    `,
  })
  return new T.Mesh(geo, mat)
}

function dust() {
  const seed = new Float32Array(408 * 3)
  for (let i = 0; i < seed.length; i++) seed[i] = Math.abs(Math.sin(i * 53.9314) * 27341.521) % 1
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(seed, 3))
  const m = new T.ShaderMaterial({
    uniforms: { lens: { value: bulb }, screen: { value: centre }, clock: { value: 0 }, light: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform vec3 lens,screen;
      uniform float clock;
      varying float bright;
      void main(){
        float s=.03+.89*position.z*position.z;
        vec2 xy=fract(position.xy+clock*vec2(.021,-.077)*(.53+position.z))-.5;
        vec3 p=mix(lens,screen+vec3(xy*vec2(41.,22.),0.),s);
        vec4 mv=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(22./-mv.z,1.,3.2);
        bright=(1.-s)*(.58+.34*sin(11.*clock+position.y*72.))*(1.-smoothstep(.31,.5,max(abs(xy.x),abs(xy.y))));
      }
    `,
    fragmentShader: `
      uniform float light;
      varying float bright;
      void main(){gl_FragColor=vec4(.71,.83,1.,bright*light*(1.-smoothstep(.13,.5,length(gl_PointCoord-.5))));}
    `,
  })
  const mesh = new T.Points(geometry, m)
  mesh.frustumCulled = false
  return mesh
}

export function cinema(scene: T.Scene) {
  let kit: ReturnType<typeof makeProjector> | undefined
  const root = new T.Group()
  root.name = 'Cinema Popular / Programul II'
  root.visible = false
  const guide = new T.Mesh(
    new T.RingGeometry(1.52, 1.581, 64).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xffc15b, transparent: true, opacity: 0.85, depthWrite: false })
  )
  guide.position.set(projector.x, 0.158, projector.z)
  guide.visible = false
  scene.add(root, guide)
  let screen: ReturnType<typeof rig> | undefined
  function rig() {
    const sheet = curtain(),
      v = sheet.uniforms
    const picture = new T.Mesh(new T.PlaneGeometry(w, h, 54, 10), sheet)
    const rail = new T.Mesh(
      new T.CylinderGeometry(0.166, 0.166, w + 0.5, 8).rotateZ(Math.PI / 2),
      new T.MeshStandardMaterial({ color: 0x746e62 })
    )
    const frame = rail.clone()
    frame.position.set(0, top, z)
    const beam = haze(),
      flecks = dust()
    root.add(picture, rail, frame, beam, flecks)
    const loader = new T.TextureLoader()
    let lastImage = 0
    return (g: Simulation, n: number, running: boolean) => {
      const show = g.plan.cinema
      if (lastImage !== n) {
        lastImage = n
        v.image.value?.dispose()
        const image = loader.load(still(n))
        image.colorSpace = T.SRGBColorSpace
        v.image.value = image
      }
      const deployed = Math.max(0.001, smooth(show.age, 0.025, 1.33))
      const light = smooth(show.age, 1.03, 1.49)
      v.edge.value = deployed
      v.time.value = g.time
      v.light.value = light
      v.elapsed.value = show.progress
      v.error.value = show.offset / 6
      v.coda.value = n === coda.n
      picture.position.set(0, top - (h * deployed) / 2, z)
      picture.scale.y = deployed
      rail.position.set(0, top - h * deployed, z)
      // The screening can finish if a passing car knocks the trolley away.
      // The light shaft and dust, however, originate at its upright lens.
      beam.visible = flecks.visible = running
      for (const m of [beam.material, flecks.material]) {
        m.uniforms.clock.value = g.time
        m.uniforms.light.value = light
      }
    }
  }
  return (g: Simulation) => {
    const s = g.plan.cinema
    const close = Math.abs(projector.x - g.player.x) < 120 && Math.abs(projector.z - g.player.z) < 120
    if (close) kit ??= makeProjector(scene, projector.x, projector.z)
    const running = !!s.active && !g.space.scenery.broken.has('projector')
    kit?.update(g.time, close, running)
    guide.visible = close && !s.active && !g.state.driving && distance(g.player, booth) < 20
    root.visible = close && !!s.active
    if (root.visible) {
      screen ??= rig()
      screen(g, s.active!.n, running)
    }
  }
}

export function screeningShot(g: Simulation, cam: T.PerspectiveCamera) {
  const show = g.plan.cinema
  if (!show.watching) return
  const aim = smooth(show.age, 0, 1.64)
  const frame = smooth(show.progress, 0, 10.4)
  cam.position.set(
    -2.87 + 1.57 * aim + 1.02 * frame,
    1.42 + 0.39 * aim + 1.014 * frame,
    -385.48 - 0.76 * aim - 3.08 * frame
  )
  cam.lookAt(-1.32 + 1.32 * aim, 10 + 8.3 * aim + 2.9 * frame, z)
  cam.fov = 65 - 9 * aim - 5 * frame + Math.max(0, 1.5 - cam.aspect) * 35
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}
