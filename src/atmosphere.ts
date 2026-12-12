import * as T from 'three'

function noiseMap() {
  let n = 72
  const pixels = new Uint8Array(512 * 512 * 4)
  for (let i = 0; i < pixels.length; i++) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    pixels[i] = n >>> 24
  }
  const tex = new T.DataTexture(pixels, 512, 512)
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.generateMipmaps = true
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

const skyFragment = /*glsl*/ `
uniform sampler2D grain;
uniform float time, dusk;
varying vec3 dir;
float clouds(vec2 p){
  mat2 m=mat2(1.63,1.12,-1.12,1.63);
  float n=0.,amp=.54;
  for(int i=0;i<6;i++) {
    n+=amp*texture2D(grain,p/512.).g;
    p=m*p; amp*=.49;
  }
  return n;
}
void main() {
  vec3 ray=normalize(dir);
  float h=max(.0,ray.y);
  vec3 sun=normalize(vec3(-.055,.186-.193*dusk,-1.));
  float d=distance(sun,ray);
  vec3 sky=mix(vec3(1.,.254,.26),vec3(.62,.085,.244),smoothstep(.0,.36,h));
  sky=mix(sky,vec3(.049,.031,.17),smoothstep(.12,.7,h));
  sky+=vec3(.82,.36,.065)*exp(-d*3.7);
  vec2 p=ray.xz/(h+.043)*vec2(2.4,4.2)+vec2(time*.013,11.);
  float a=clouds(p);
  float b=clouds(p+vec2(.09,.24));
  vec3 col=mix(vec3(.82,.102,.127),vec3(.054,.017,.127),smoothstep(.04,.44,h)+.09);
  col+=max(0.,b-a)*vec3(3.9,1.56,1.)+vec3(.47,.092,.04)*exp(-d*4.);
  float density=smoothstep(.43,.64,a)*smoothstep(.02,.17,h);
  sky=mix(sky,col,density);
  sky+=vec3(1.,.38,.092)*exp(-d*9.);
  sky+=vec3(1.,.84,.49)*(1.-smoothstep(.041,.043,d))*(1.-density*.72);
  sky=mix(vec3(.84,.226,.277),sky,smoothstep(.0,.09,h));
  vec3 late=mix(vec3(.58,.095,.21),vec3(.012,.009,.093),smoothstep(.0,.32,h));
  late+=vec3(.16,.02,.12)*density+vec3(.43,.095,.04)*exp(-d*6.);
  sky=mix(sky,late,dusk);
  gl_FragColor=vec4(sky,1.);
  #include <colorspace_fragment>
}`

const roadFragment = /*glsl*/ `
varying vec3 world;
varying vec4 proj;
uniform sampler2D grain, mirror;
uniform float wet,dusk;
uniform vec3 car;
uniform float lamps;
float stripe(float d,float w){float f=min(.36,fwidth(d)*.54); return 1.-smoothstep(w-f,w+f+.005,abs(d));}
void main(){
  vec2 p=world.xz;
  vec2 axis=abs(mod(p+50.,100.)-50.);
  float r=min(axis.x,axis.y), s=max(axis.x,axis.y);
  float range=length(cameraPosition-world);
  vec2 n=texture2D(grain,p*.14).rg-.5;
  float fine=texture2D(grain,p*.037).g-.5;
  float mid=texture2D(grain,p*.005).b-.5;
  float puddle=texture2D(grain,p*.0016).r+mid*.28;
  float rough=n.x*.29+fine*.22+mid*.08;
  float road=stripe(r,8.);
  float sidewalk=(1.-road)*stripe(r,14.);
  vec3 base=mix(vec3(.055,.041,.087),vec3(.018,.014,.032),road);
  float joint=max(stripe(mod(p.x,.95),.016),stripe(mod(p.y,.62),.018));
  base+=sidewalk*vec3(.125,.108,.13)*(1.-joint*.55);
  base+=stripe(r-8.,.14)*vec3(.3,.245,.21);
  float lane=max(stripe(r-4.,.065)*step(2.9,mod(s,6.)),stripe(r-7.57,.076));
  float middle=stripe(r-.15,.058);
  float zebra=stripe(s-10.6,1.42)*step(.42,mod(r,.90))*step(r,7.6);
  float stop=stripe(s-13.35,.17)*step(r,7.6);
  float tracks=stripe(abs(abs(p.y-100.)-2.)-.716,.058);
  float paint=max(max(lane,middle)*smoothstep(12.,13.,s),max(stop,zebra));
  base=mix(base,vec3(.64,.53,.47),paint*clamp(.65+mid*.42+fine*.7+n.x,.02,.95));
  base=mix(base,vec3(.29,.215,.26),tracks);
  base*=max(.28,1.+rough*2.7+puddle*.25);
  base*=1.-.33*smoothstep(6.7,8.,r)*road;
  vec2 uv=proj.xy/proj.w*.5+.5;
  float pool=smoothstep(.23,.71,puddle);
  float spread=(.003+.026*(1.-pool))*(1.-smoothstep(16.,110.,range));
  uv+=vec2(.24*(mid+n.x),mid+fine+n.y)*spread;
  vec3 ref=texture2D(mirror,uv).rgb*.42;
  ref+=texture2D(mirror,uv+vec2(.001,.006+spread)).rgb*.29;
  ref+=texture2D(mirror,uv-vec2(.001,.006+spread)).rgb*.29;
  float fres=pow(1.-clamp(cameraPosition.y/range,0.,1.),2.);
  float shine=mix(.16,.88,road)*(.20+.65*pool+rough*.52)*(.18+.82*fres);
  base+=mix(vec3(.24,.105,.17),ref,wet)*shine;
  float along=mod(s,33.33333)-16.66666;
  float lampDist=length(vec2((r-6.4)*1.3,along));
  base+=vec3(1.,.384,.104)*.2*exp(-lampDist*.49)*(.86+rough);
  vec2 beam=mat2(cos(car.z),sin(car.z),-sin(car.z),cos(car.z))*(p-car.xy);
  base+=vec3(.64,.48,.26)*lamps*smoothstep(0.,2.,-beam.y)*exp(-abs(beam.y)*.161)*exp(-pow(abs(abs(beam.x)-.54)/(.54+abs(beam.y)*.24),2.));
  base*=mix(vec3(1.),vec3(.52,.63,1.),dusk);
  base=mix(base,mix(vec3(.84,.226,.277),vec3(.43,.063,.17),dusk),smoothstep(60.,328.,range));
  gl_FragColor=vec4(base,1.);
  #include <colorspace_fragment>
}`
function streetLights(scene: T.Scene) {
  const lamps: number[][] = []
  for (let a = -4; a <= 4; a++)
    for (let b = -12; b < 12; b++)
      for (const sign of [-1, 1]) {
        const x = a * 100 + sign * 7.94,
          z = ((b + 0.5) * 100) / 3
        lamps.push([x, z, -sign, 0], [z, x, 0, -sign])
      }
  const matrix = new T.Matrix4(),
    dummy = new T.Object3D()
  const geo = new T.BoxGeometry()
  function batch(color: number, lit: boolean, w: number, h: number, d: number, y: number, offset: number) {
    const m = new T.InstancedMesh(
      geo,
      lit ? new T.MeshBasicMaterial({ color }) : new T.MeshLambertMaterial({ color }),
      lamps.length
    )
    lamps.forEach(([x, z, dx, dz], i) => {
      dummy.position.set(x + dx * offset, y, z + dz * offset)
      dummy.scale.set(dx ? w : d, h, dx ? d : w)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    scene.add(m)
  }
  batch(0x302937, false, 0.106, 6.55, 0.106, 3.275, 0)
  batch(0x282331, false, 0.23, 0.93, 0.23, 0.47, 0)
  batch(0x302937, false, 2.4, 0.09, 0.11, 6.5, 1.17)
  batch(0x211c28, false, 1.22, 0.19, 0.44, 6.44, 2.22)
  batch(0xffedb5, true, 1.1, 0.07, 0.39, 6.32, 2.22)
  const halos = new T.InstancedMesh(
    new T.PlaneGeometry(5, 5),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `varying vec2 v; varying float intensity;
    void main(){v=uv-.5; vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    intensity=1.-smoothstep(20.,134.,-p.z);
    p.xy+=position.xy; p.z+=.28; gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 v; varying float intensity;
    void main(){float r=length(v);gl_FragColor=vec4(1.,.51,.19,intensity*(.67*exp(-r*13.)+.64*exp(-r*49.)));}`,
    }),
    lamps.length
  )
  lamps.forEach(([x, z, dx, dz], i) =>
    halos.setMatrixAt(i, matrix.makeTranslation(x + dx * 2.22, 6.31, z + dz * 2.22))
  )
  scene.add(halos)
}

export function createView(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.065, 550)
  const dusk = { value: 0 }
  const sky = new T.Mesh(
    new T.SphereGeometry(480, 40, 28),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { dusk, grain: { value: noiseMap() }, time: { value: 0 } },
      vertexShader: `varying vec3 dir; void main(){dir=position; gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
      fragmentShader: skyFragment,
    })
  )
  sky.frustumCulled = false
  sky.renderOrder = 10
  scene.fog = new T.Fog(0xec8290, 75, 345)
  const sun = new T.DirectionalLight(0xffb899, 2)
  sun.position.set(-0.28, 0.32, -1)
  scene.add(sky, new T.HemisphereLight(0xffe6ff, 0xa182bc, 1.65), sun)
  streetLights(scene)
  const sunset = new T.Color(0xec8290),
    twilight = new T.Color(0xb83f78)
  function light(amount: number) {
    dusk.value = amount
    scene.fog!.color.copy(sunset).lerp(twilight, amount)
    sun.intensity = 2 - amount * 1.14
  }
  const reflected = camera.clone(),
    mirror = new T.WebGLRenderTarget(640, 360)
  const matrix = new T.Matrix4()
  const mat = new T.ShaderMaterial({
    uniforms: {
      dusk,
      grain: sky.material.uniforms.grain,
      mirror: { value: mirror.texture },
      reflection: { value: matrix },
      wet: { value: 1 },
      car: { value: new T.Vector3() },
      lamps: { value: 0 },
    },
    vertexShader: `uniform mat4 reflection; varying vec3 world; varying vec4 proj;
    void main(){world=(modelMatrix*vec4(position,1.)).xyz;proj=reflection*vec4(world,1.); gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader: roadFragment,
  })
  const road = new T.Mesh(new T.PlaneGeometry(1080, 1080).rotateX(-Math.PI / 2), mat)
  scene.add(road)
  let mode = 1,
    frame = 0
  function resize(quality = mode) {
    mode = quality
    const w = innerWidth,
      h = innerHeight,
      scale = Math.min(devicePixelRatio, Math.sqrt([990000, 1900000, 3600000][mode] / (w * h)))
    renderer.setPixelRatio(scale)
    renderer.setSize(w, h, false)
    const mw = [16, 640, 1024][mode]
    mirror.setSize(mw, Math.ceil((mw * h) / w))
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    frame = 0
  }
  resize()
  window.addEventListener('resize', () => resize())
  function render(time: number, car: { x: number; z: number; yaw: number }, driving: boolean) {
    sky.material.uniforms.time.value = time
    mat.uniforms.car.value.set(car.x, car.z, car.yaw)
    mat.uniforms.lamps.value = driving ? 1 : 0
    mat.uniforms.wet.value = mode ? 1 : 0
    // Reproject the last reflection between updates on the balanced preset.
    if (mode && (mode === 2 || frame++ % 2 === 0)) {
      road.visible = false
      reflected.position.copy(camera.position)
      reflected.position.y *= -1
      reflected.quaternion.copy(camera.quaternion)
      reflected.quaternion.x *= -1
      reflected.quaternion.z *= -1
      reflected.projectionMatrix.copy(camera.projectionMatrix)
      reflected.updateMatrixWorld()
      matrix.multiplyMatrices(reflected.projectionMatrix, reflected.matrixWorldInverse)
      renderer.setRenderTarget(mirror)
      renderer.render(scene, reflected)
      renderer.setRenderTarget(null)
      road.visible = true
    }
    renderer.render(scene, camera)
  }
  return { scene, camera, renderer, render, resize, light }
}
