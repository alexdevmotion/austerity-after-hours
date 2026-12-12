import * as T from 'three'
import { lamps } from './obstacles.ts'
import { fitment } from './render/fitment.ts'
import type { Rearview } from './render/rearview.ts'
import { film } from './render/film.ts'
import { ground } from './render/ground.ts'
import { type Simulation } from './simulation.ts'
import { distance, sites } from './world.ts'
import skyUrl from './materials/cloudfront.webp?url'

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

function streetLights(scene: T.Scene) {
  const matrix = new T.Matrix4(),
    dummy = new T.Object3D()
  const geo = new T.BoxGeometry()
  const batches: { m: T.InstancedMesh; source: Float32Array }[] = []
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
    batches.push({ m, source: new Float32Array(m.instanceMatrix.array) })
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
  batches.push({ m: halos, source: new Float32Array(halos.instanceMatrix.array) })
  // Compact the static matrices only when the camera travels to a new area.
  // Lamp collision bodies stay in the simulation even beyond the fog.
  let lx = Infinity,
    lz = Infinity
  return (cam: T.PerspectiveCamera) => {
    const { x, z } = cam.position
    if (Math.hypot(x - lx, z - lz) < 11) return
    lx = x
    lz = z
    let count = 0
    for (let i = 0; i < lamps.length; i++) {
      const lamp = lamps[i]
      if ((lamp[0] - x) ** 2 + (lamp[1] - z) ** 2 > 247 ** 2) continue
      for (const { m, source } of batches) {
        m.instanceMatrix.array.set(source.subarray(16 * i, 16 * i + 16), count * 16)
      }
      count++
    }
    for (const { m } of batches) {
      m.count = count
      m.frustumCulled = false
      m.instanceMatrix.clearUpdateRanges()
      m.instanceMatrix.addUpdateRange(0, count * 16)
      m.instanceMatrix.needsUpdate = true
    }
  }
}

export type Fire = { x: number; z: number; size: number }
const skyFragment = /*glsl*/ `
  uniform sampler2D clouds,grain;
  uniform vec3 fogTint;
  uniform float dusk,time,storm;
  varying vec3 dir;
  void main(){
    vec3 n=normalize(dir);
    float h=max(.001,n.y);
    float solar=length(normalize(vec3(-.105,.18,-1.))-n);
    vec2 uv=vec2(atan(n.x,-n.z)*.15915494+.61, .496+asin(clamp(h*.88,0.,1.))*.31831);
    vec3 atmosphere=texture2D(clouds,uv).rgb;
    float brightness=dot(atmosphere,vec3(.29,.57,.14));
    vec2 v=n.xz/(h+.07);
    float mist=texture2D(grain, v*.002+vec2(time*.00029,.76)).g;
    float wisp=texture2D(grain,v*.009+vec2(time*.00064,.22)).b;
    vec3 c=mix(vec3(.021,.036,.054),vec3(.30,.39,.45),smoothstep(.31,.82,brightness));
    float glow=smoothstep(.55,.93,brightness);
    c=mix(c,vec3(1.7,.76,.32)*brightness,glow*(1.-smoothstep(.18,.92,h)));
    c+=vec3(.54,.235,.055)*exp(-solar*4.9);
    c*=.81+mist*.29+wisp*.12;
    c+=vec3(2.6,.98,.31)*exp(-solar*17.);
    c+=vec3(3.2,2.4,1.34)*(1.-smoothstep(.021,.023,solar));
    vec3 late=vec3(.013,.029,.052)+vec3(.23,.134,.093)*glow+.076*brightness*brightness;
    c=mix(c,late,dusk);
    c+=storm*vec3(.62,.72,.95)*brightness*1.6;
    c=mix(fogTint,c,smoothstep(.0,.13,h));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`

export function createView(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.065, 550)
  const pipeline = film(renderer)
  const dusk = { value: 0 },
    storm = { value: 0 },
    time = { value: 0 }
  const fog = (scene.fog = new T.Fog(0xd8ae8a, 18, 224))
  const cloud = new T.TextureLoader().load(skyUrl)
  cloud.wrapS = T.RepeatWrapping
  const grain = noiseMap()
  const sky = new T.Mesh(
    new T.SphereGeometry(480, 40, 28),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        dusk,
        time,
        storm,
        clouds: { value: cloud },
        grain: { value: grain },
        fogTint: { value: fog.color },
      },
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
      fragmentShader: skyFragment,
    })
  )
  sky.frustumCulled = false
  sky.renderOrder = 10
  const sun = new T.DirectionalLight(0xffcb92, 2.98)
  sun.castShadow = true
  sun.shadow.bias = -0.00029
  sun.shadow.normalBias = 0.048
  sun.shadow.radius = 1.65
  Object.assign(sun.shadow.camera, { left: -37, right: 37, top: 37, bottom: -37, near: 0.2, far: 245 })
  sun.shadow.camera.updateProjectionMatrix()
  const hemi = new T.HemisphereLight(0xdbecff, 0xa7a0a0, 1.66)
  const fireLights = Array.from({ length: 3 }, () => new T.PointLight(0xff751e, 0, 13, 1.87))
  const flash = new T.PointLight(0x55eaff, 0, 7)
  const patrol = new T.PointLight(0x4471ff, 0, 12, 1.72)
  scene.add(sky, hemi, sun, sun.target, flash, patrol, ...fireLights)
  const updateLamps = streetLights(scene)
  const sunset = new T.Color(0xd6ac87),
    twilight = new T.Color(0x715f63)
  const reflected = camera.clone(),
    mirror = new T.WebGLRenderTarget(640, 360)
  const matrix = new T.Matrix4()
  const road = ground(grain, mirror.texture, matrix, dusk, fog.color)
  scene.add(road.mesh)
  const u = road.uniforms
  function light(amount: number) {
    dusk.value = amount
    fog.color.copy(sunset).lerp(twilight, amount)
    sun.intensity = 3.1 - amount * 2.35
    hemi.intensity = 1.68 - amount * 0.56 + storm.value * 1.4
  }

  let mode = 1,
    frame = 0
  function resize(quality = mode) {
    mode = quality
    const w = innerWidth,
      h = innerHeight
    const scale = Math.min(devicePixelRatio, Math.sqrt([990000, 1900000, 3600000][mode] / (w * h)))
    renderer.setPixelRatio(scale)
    renderer.setSize(w, h, false)
    const mw = [16, 640, 1024][mode]
    mirror.setSize(mw, Math.ceil((mw * h) / w))
    pipeline.resize(renderer.domElement.width, renderer.domElement.height, mode)
    const shadowSize = [768, 1536, 2048][mode]
    if (shadowSize !== sun.shadow.mapSize.x) {
      sun.shadow.mapSize.set(shadowSize, shadowSize)
      sun.shadow.map?.dispose()
      sun.shadow.map = null
    }
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    frame = 0
  }
  resize()
  window.addEventListener('resize', () => resize())
  const fires: Fire[] = []
  const origin = new T.Vector3(),
    ahead = new T.Vector3()
  function render(g: Simulation, sources: Fire[], lightning: number, rear?: Rearview) {
    const { car, driving, upstairs } = g.state
    updateLamps(camera)
    const inside = upstairs || distance(g.player, sites.lift) < 9
    time.value = u.time.value = g.time
    storm.value = u.storm.value = inside ? 0 : lightning
    u.car.value.set(car.x, car.z, car.yaw)
    const v = fitment[g.state.style]
    u.lights.value.set(v.bulb, v.nose)
    u.lamps.value = driving ? 1 - g.state.damage.front * 0.81 : 0
    u.wet.value = mode ? 1 : 0
    const t = g.time
    fires.length = 0
    if (!inside) for (const f of sources) if (distance(f, g.player) < 39) fires.push(f)
    fires.sort((a, b) => distance(g.player, a) - distance(g.player, b))
    fireLights.forEach((lamp, i) => {
      const f = fires[i],
        v = u.fire.value[i]
      if (inside) {
        // Reuse the outside light budget. The red emergency supply gives way
        // to warm work lights and the cool spill from the server racks.
        const live = g.state.stage === 'free',
          pulse = 0.95 + 0.05 * Math.sin(t * 21.2)
        v.z = 0
        if (!upstairs) {
          lamp.position.set(-300 + [25.4, 22, 18.9][i], [3.3, 3.8, 2.4][i], 200 + [26, 20, 29][i])
          lamp.color.setHex([0xffc682, 0xff603a, 0x71b0dc][i])
          lamp.intensity = [32, 13, 16][i] * (i === 1 ? pulse : 1)
        } else {
          lamp.position.set(-300 + [27.4, 23.5, 23.7][i], 5.1 + [2.12, 3, 3.1][i], 200 + [26, 22.6, 29.4][i])
          lamp.color.setHex((live ? [0xffdd9b, 0x4dcffd, 0xff5d3b] : [0xff5420, 0x619ddd, 0xff7643])[i])
          lamp.intensity = live ? [14, 39, 33][i] : [12 * pulse, 12, 8][i]
        }
      } else if (g.air.active && i === 2 && !g.air.occluded) {
        v.z = 0
        lamp.color.setHex(0xa6cfee)
        lamp.position.set(g.air.focus.x, 4.4, g.air.focus.z)
        lamp.intensity = 69
      } else if (f) {
        lamp.color.setHex(0xff751e)
        const power = f.size * (0.97 + 0.1 * Math.sin(t * 21 + f.z) + 0.09 * Math.sin(t * 13.4 + f.x))
        lamp.position.set(f.x, f.size * 0.98, f.z)
        lamp.intensity = 21 * power
        v.set(f.x, f.z, power * 0.85, 0)
      } else {
        lamp.intensity = 0
        v.z = 0
      }
    })
    flash.position.set(g.hero.x, 1.47 + g.hero.lift + (upstairs ? 5.1 : 0), g.hero.z)
    flash.intensity = 145 * g.action.flash
    const van = g.traffic?.patrols.find((a) => a.motor && a.active && distance(g.player, a) < 24 && a.hp > 0)
    if (van) {
      const red = Math.floor(t * 8) % 2
      patrol.position.set(van.x, 2.55, van.z)
      patrol.color.setHex(red ? 0xff1a0e : 0x295bff)
      patrol.intensity = 34
      u.patrol.value.set(van.x, van.z, 2.5, red)
    } else {
      patrol.intensity = 0
      u.patrol.value.z = 0
    }
    // A compact moving shadow frustum maintains pavement detail. Reflections
    // and the main camera share the same directional map each frame.
    camera.getWorldDirection(ahead)
    origin.copy(camera.position).addScaledVector(ahead, 11)
    origin.y = upstairs ? 6 : 1
    const step = 74 / sun.shadow.mapSize.x
    origin.x = Math.round(origin.x / step) * step
    origin.z = Math.round(origin.z / step) * step
    sun.target.position.copy(origin)
    sun.position.set(-49, 59, -98).add(origin)
    renderer.shadowMap.needsUpdate = mode !== 0 || frame % 3 === 0
    if (mode && !inside && (mode === 2 || frame % 2 === 0)) {
      road.mesh.visible = false
      // Use the distant character mesh in the small puddle texture. The real
      // projection is copied below, zoom only influences the LOD selector.
      reflected.zoom = mode === 2 ? 0.62 : 0.42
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
      road.mesh.visible = true
    }
    if (rear) {
      u.wet.value = 0
      rear.render(g, renderer, scene, mode)
      u.wet.value = mode ? 1 : 0
    }
    renderer.setRenderTarget(pipeline.screen)
    renderer.render(scene, camera)
    pipeline.show(t, g.hero.hp, g.hero.reaction, inside, camera.near)
    frame++
  }
  return { scene, camera, renderer, render, resize, light, grain, cloud }
}
