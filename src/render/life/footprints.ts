import { sandy } from '../../litoral.ts'
import * as T from 'three'
import { Footfalls } from '../../audio/footfalls.ts'
import { footPhase, type Footwork } from '../../models/footwork.ts'
import type { Simulation } from '../../simulation.ts'
import { clamp } from '../../world.ts'
import { puddle, wheelGround } from '../pavement.ts'
import { snowCover } from '../../life/weather.ts'

export type Walker = { root: T.Object3D; gait: Pick<Footwork, 'run' | 'cycle'> }

const contactVertex = /*glsl*/ `
  attribute vec4 stamp;
  uniform float seconds;
  varying vec2 uv0;
  varying vec4 plant;
  void main() {
    float age=seconds-stamp.x;
    bool print=stamp.z>0.;
    uv0=(uv-.5)*vec2(stamp.y,1.);
    plant=vec4(age,abs(stamp.z),stamp.z,stamp.w);
    vec3 p=position;
    p.xz*=print?vec2(.21,.376):vec2(1.16);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
    if(age<0. || age>(print?58.:.85)) gl_Position=vec4(0.,0.,2.,1.);
  }`

const contactFragment = /*glsl*/ `
  varying vec2 uv0;
  varying vec4 plant;
  float ring(float d,float r,float w) {
    return 1.-smoothstep(w*.27,w,abs(d-r));
  }
  float crystal(vec2 p) {
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  void main() {
    float age=plant.x;
    float force=plant.y;
    if(plant.z>0.) {
      vec2 p=uv0*2.;
      // An asymmetric instep, flat heel, double welt and broken chevrons.
      p.x+=.121*p.y;
      float inside=smoothstep(.04,.64,p.x);
      float arch=exp(-19.*(p.y+.165)*(p.y+.165));
      float a=abs(p.x)*(.99+inside*arch*.51-.092*p.y);
      float grit=crystal(floor(p*vec2(23.,39.))+plant.z*17.);
      float ripple=sin(p.x*19.+p.y*31.+10.*plant.z)*.056;
      float foot=a*a*a+a*a*.2+pow(abs(p.y),4.)+ripple+.27*(grit-.5);
      float edge=1.-smoothstep(.31,.96,foot);
      float ridge=smoothstep(.53,.87,foot)*(1.-smoothstep(.87,1.14,foot));
      float ribs=abs(fract(p.y*5.8+abs(p.x)*.81+.14*(grit-.5))-.5);
      float detail=1.-smoothstep(.057,.16,fwidth(p.y));
      float lug=mix(.41,smoothstep(.09,.34,ribs)*smoothstep(.026,.15,abs(p.x)),detail);
      vec3 base=mix(vec3(.089,.12,.166),vec3(.23,.282,.346),lug);
      base*=.78+.22*force+.21*p.x+.16*grit;
      float glint=ridge*(.12-.081*p.x)*(.42+.64*grit);
      if(plant.w<0.){
        base=mix(vec3(.145,.064,.029),vec3(.331,.227,.128),lug);
        base*=.91+.29*p.x+.135*grit;
      }
      float decay=1.-smoothstep(20.,58.,age);
      gl_FragColor=vec4(mix(base,plant.w<0.?vec3(.87,.75,.49):vec3(.56,.64,.76),ridge),decay*(edge*(.68-.17*grit)+glint)*(.54+.39*abs(plant.w)));
    } else {
      vec2 p=uv0*1.16;
      float r=length(p);
      float phase=(.038+.48*age)*(.84+.26*force);
      float wave=ring(r,phase,.025);
      float dark=ring(r,phase+.015,.026);
      float back=ring(r,phase*.684,.014);
      float crest=wave+.52*back;
      float fade=force*(1.-smoothstep(.04,.85,age));
      gl_FragColor=vec4(mix(vec3(.04,.047,.061),vec3(.77,.85,.96),crest),
        fade*(.44*crest+.19*dark));
    }
  }`

const count = 96
/** A step lands where the bones actually plant. The same half-cycle
 * boundary triggers the boot sample, the ripple and the displaced drops. */
export function footImpressions(scene: T.Scene, walker: Walker) {
  const feet = ['Left', 'Right'].map((side) => ({
    ankle: walker.root.getObjectByName(side + 'Foot')!,
    toe: walker.root.getObjectByName(side + 'ToeBase')!,
  }))
  const now = { value: 0 }
  const matrix = new T.Matrix4(),
    heel = new T.Vector3(),
    toe = new T.Vector3()
  const geo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const stamps = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('stamp', stamps)
  const mesh = new T.InstancedMesh(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { seconds: now },
      vertexShader: contactVertex,
      fragmentShader: contactFragment,
    }),
    count
  )
  mesh.count = 0
  mesh.visible = mesh.frustumCulled = false
  mesh.name = 'Pași · urme și cercuri'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  const scatter = shoeSpray(scene, now)
  const steps = new Footfalls()
  let cursor = 0,
    lastX = Infinity,
    lastZ = Infinity,
    until = 0,
    last: Simulation | undefined,
    air = false
  function plant(index: number, g: Simulation, landing: boolean) {
    const foot = feet[index]
    foot.ankle.getWorldPosition(heel)
    foot.toe.getWorldPosition(toe)
    const yaw = Math.atan2(heel.x - toe.x, heel.z - toe.z)
    heel.lerp(toe, 0.42)
    const x = heel.x,
      z = heel.z
    const winter = snowCover(x, z) > 0.56
    const sand = sandy(x, z)
    const imprint = winter || sand
    const water = imprint ? 0 : puddle(x, z)
    if (!imprint && water < 0.079) return
    if (!imprint && wheelGround(x, z) > 0.14) return
    const drive = landing ? 1 : clamp(0.22 + g.hero.speed * 0.117, 0.25, 1)
    const power = imprint ? drive : (drive * 0.7 + 0.3) * water
    matrix.makeRotationY(yaw).setPosition(x, 0.0135, z)
    mesh.setMatrixAt(cursor, matrix)
    stamps.setXYZW(
      cursor,
      g.time,
      index ? 1 : -1,
      imprint ? power : -power,
      (sand ? -1 : 1) * (1 - (0.34 * g.life.hour) / 24)
    )
    cursor = (cursor + 1) % count
    mesh.count = Math.min(mesh.count + 1, count)
    mesh.instanceMatrix.needsUpdate = stamps.needsUpdate = true
    until = Math.max(until, g.time + (imprint ? 58 : 0.85))
    if (landing || power > 0.38) scatter.kick(x, z, drive * (imprint ? 1 : water), imprint, sand)
  }
  return (g: Simulation, outdoors: boolean) => {
    if (g !== last || g.time < now.value) {
      mesh.count = cursor = 0
      lastX = Infinity
      until = 0
      air = false
      last = g
      scatter.clear()
    }
    const h = g.hero
    const elapsed = g.time - now.value
    now.value = g.time
    const ground =
      outdoors &&
      !g.state.driving &&
      !g.transfer &&
      !g.life.family.active &&
      !g.life.holiday?.active &&
      !g.life.aquatics?.active &&
      !g.life.moving &&
      !h.down &&
      !h.fall &&
      h.active &&
      !h.immersion
    const clear = ground && !g.action.airborne && h.lift < 0.1
    const near = (h.x - lastX) ** 2 + (h.z - lastZ) ** 2 < 6.25 && elapsed < 0.31
    const foot = steps.sample(clear && near && h.speed >= 0.38, footPhase(walker.gait), 0)
    if (clear && near) {
      if (air) {
        plant(0, g, true)
        plant(1, g, true)
      } else if (foot) plant(foot > 0 ? 1 : 0, g, false)
    }
    air = ground && g.action.airborne
    lastX = ground ? h.x : Infinity
    lastZ = h.z
    mesh.visible = outdoors && g.time < until
    scatter.draw(outdoors)
  }
}

/** Twelve ballistic flecks per new contact. Expired contacts leave no
 * active object or timer. All live droplets share one draw call. */
function shoeSpray(scene: T.Scene, seconds: { value: number }) {
  const n = 96
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { seconds },
      vertexShader: `
      uniform float seconds;
      attribute vec4 heel;
      varying vec3 flake;
      varying vec2 xy;
      void main(){
        float age=seconds-heel.z;
        float id=float(gl_InstanceID);
        float a=id*2.39996+heel.z;
        float force=abs(heel.w)-(heel.w>1.?2.:0.);
        float speed=.75+fract(id*.13519+heel.z)*1.02;
        vec2 dir=vec2(cos(a),sin(a));
        vec3 p=vec3(heel.x,.036,heel.y);
        p.xz+=dir*(.054+(.45+force*.84)*speed*age);
        p.y+=age*(speed*(.64+.73*force)-4.905*age);
        vec4 v=viewMatrix*vec4(p,1.);
        float size=heel.w>0.?.024:.017;
        v.xy+=position.xy*vec2(size,size*(1.9-age*1.73))*speed;
        gl_Position=projectionMatrix*v;
        xy=position.xy*2.;
        flake=vec3(heel.w,force*smoothstep(.0,.07,p.y),speed);
        if(age<0. || age>.55 || p.y<0.)gl_Position=vec4(0.,0.,2.,1.);
      }`,
      fragmentShader: `
      varying vec2 xy;
      varying vec3 flake;
      void main(){
        vec3 c=flake.x>1.?vec3(.674,.477,.22):flake.x>0.?vec3(.759,.842,.933):vec3(.47,.68,.82);
        gl_FragColor=vec4(c*(.6+.21*flake.z),flake.y*(1.-smoothstep(.16,1.,dot(xy,xy))));
      }`,
    }),
    n
  )
  mesh.name = 'Zăpadă de pe bocanci'
  const field = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage)
  mesh.geometry.setAttribute('heel', field)
  mesh.visible = mesh.frustumCulled = false
  mesh.count = 0
  scene.add(mesh)
  let cursor = 0,
    until = 0
  return {
    clear() {
      cursor = mesh.count = until = 0
    },
    draw(visible: boolean) {
      mesh.visible = visible && until > seconds.value
    },
    kick(x: number, z: number, strength: number, imprint: boolean, sand: boolean) {
      for (let i = 0; i < 12; i++) {
        field.setXYZW(cursor, x, z, seconds.value, sand ? strength + 2 : strength * (imprint ? 1 : -1))
        cursor = (cursor + 1) % n
      }
      field.needsUpdate = true
      mesh.count = Math.min(mesh.count + 12, n)
      until = seconds.value + 0.55
    },
  }
}
