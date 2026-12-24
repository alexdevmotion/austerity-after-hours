import { alpineMirror } from './render/carpati/mirror.ts'
import { groundY } from './render/carpati/grade.ts'
import { valley } from './borgo.ts'
import { inPass } from './carpati.ts'
import { roadBlur } from './render/comfort.ts'
import * as T from 'three'
import { rainfall, tunnelCover } from './life/weather.ts'
import { localLights } from './render/life/lamps.ts'
import { lampsOf } from './models/vehicles/wreckage.ts'
import { streetLights } from './render/poles.ts'
import { fitment } from './render/fitment.ts'
import { grainPixels, grainSize } from './render/pavement.ts'
import type { Rearview } from './render/rearview.ts'
import { skyFragment, sunlight } from './render/sky.ts'
import { film, type FilmSettings } from './render/film.ts'
import { type AirState, atmosphericBlock, installAir, mist } from './render/air.ts'
import { installSunShadow, snapToLight, wideShadow } from './render/air-shadow.ts'
import { telecast, type Transmission } from './render/telecast.ts'
import { boatFrame } from './render/litoral/rowboat.ts'
import { ground } from './render/ground.ts'
import { type Simulation } from './simulation.ts'
import { distance, inLobby } from './world.ts'
import { fightPlaza, portGallery } from './outer.ts'
import { offices } from './plan/districts.ts'
import { updateVehicleLight, vehicleLight } from './models/vehicles/surroundings.ts'
import skyUrl from './materials/cloudfront.webp?url'

installAir()
installSunShadow()

function noiseMap() {
  const tex = new T.DataTexture(grainPixels, grainSize, grainSize)
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.generateMipmaps = true
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

const street = new T.Plane(),
  above = new T.Vector3(0, 1, 0),
  corner = new T.Vector4(),
  clip = new T.Vector4()
/** Slant a mirrored camera's near plane onto the street, as Three's Reflector does.
 * Otherwise a swimmer's legs pass in front of it and cover the reflection. */
function clipBelowGround(mirrored: T.PerspectiveCamera) {
  if (mirrored.position.y > -0.05) return
  const e = mirrored.projectionMatrix.elements
  const { normal, constant } = street.set(above, 0).applyMatrix4(mirrored.matrixWorldInverse)
  corner.set((Math.sign(normal.x) + e[8]) / e[0], (Math.sign(normal.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14])
  clip.set(normal.x, normal.y, normal.z, constant)
  clip.multiplyScalar(2 / clip.dot(corner))
  e[2] = clip.x
  e[6] = clip.y
  e[10] = clip.z + 1
  e[14] = clip.w
}

export type Fire = { x: number; z: number; size: number }

/** Hidden people, vehicles and districts keep their full skeletons in the
 * scene. Refresh only the branches this pass can draw. Both levels of a LOD
 * stay current, because the renderer chooses one after this walk. */
function refresh(node: T.Object3D, force = false) {
  const { children } = node
  if (!children.length || node instanceof T.SkinnedMesh) return node.updateMatrixWorld(force)
  if (node.matrixAutoUpdate) node.updateMatrix()
  if (node.matrixWorldNeedsUpdate || force) {
    if (node.parent) node.matrixWorld.multiplyMatrices(node.parent.matrixWorld, node.matrix)
    else node.matrixWorld.copy(node.matrix)
    node.matrixWorldNeedsUpdate = false
    force = true
  }
  const levels = node instanceof T.LOD
  for (const child of children) if (levels || child.visible) refresh(child, force)
}

export function createView(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.065, 550)
  // Called by the renderer at the start of every pass.
  scene.updateMatrixWorld = (force) => refresh(scene, force)
  const grain = noiseMap()
  const pipeline = film(renderer, grain)
  const air = atmosphericBlock()
  const lake = alpineMirror(scene)
  const dusk = { value: 0 },
    storm = { value: 0 },
    time = { value: 0 }
  const fog = (scene.fog = new T.Fog(0xc69d87, 21, 278))
  const cloud = new T.TextureLoader().load(skyUrl)
  cloud.wrapS = T.RepeatWrapping
  const hemi = new T.HemisphereLight(0xdbecff, 0xa7a0a0, 1.66)
  const sun = new T.DirectionalLight(0xffcb92, 2.98)
  const daylight = sunlight(sun, hemi, fog)
  const sky = new T.Mesh(
    new T.SphereGeometry(480, 40, 28),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        dusk,
        solarDir: daylight.solarDir,
        midday: daylight.midday,
        winter: daylight.winter,
        summer: daylight.summer,
        time,
        storm,
        clouds: { value: cloud },
        grain: { value: grain },
      },
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);gl_Position.z=gl_Position.w;}`,
      fragmentShader: skyFragment,
    })
  )
  sky.frustumCulled = false
  sky.renderOrder = 10
  sun.castShadow = true
  sun.shadow.bias = -0.00029
  sun.shadow.normalBias = 0.048
  sun.shadow.radius = 1.65
  Object.assign(sun.shadow.camera, { left: -37, right: 37, top: 37, bottom: -37, near: 0.2, far: 245 })
  sun.shadow.camera.updateProjectionMatrix()
  const fireLights = Array.from({ length: 3 }, () => new T.PointLight(0xff751e, 0, 13, 1.87))
  const flash = new T.PointLight(0x55eaff, 0, 7)
  const patrol = new T.PointLight(0x4471ff, 0, 12, 1.72)
  // Three numbers the lights in scene order. `sunShadow` expects the sun first.
  const wide = wideShadow()
  scene.add(sky, hemi, sun, sun.target, wide.light, flash, patrol, ...fireLights)
  const lightVenues = localLights()
  const { updateLamps, lampMask } = streetLights(scene)
  const reflected = camera.clone(),
    mirror = new T.WebGLRenderTarget(640, 360)
  const matrix = new T.Matrix4()
  const road = ground(grain, mirror.texture, matrix, dusk, fog.color, lampMask)
  scene.add(road.mesh)
  const u = road.uniforms
  u.solarDir.value = daylight.solarDir.value
  u.shadowRay.value = daylight.shadowRay
  u.sunColor.value = sun.color
  const shadowed = () => !!sun.shadow.map && !!wide.light.shadow.map
  function light(amount: number, hour = 16.29, frost = 0, summer = 0) {
    dusk.value = amount
    daylight.update(hour, amount, frost, storm.value, summer, climate.rain)
    const { fill, beam, cloud } = mist(camera.position, climate.haze)
    hemi.intensity *= fill
    // Performance has no moving clouds and takes their average.
    sun.intensity *= beam * (mode ? 1 : 1 - 0.4 * cloud)
    u.sunLevel.value = sun.intensity
  }

  let mode = 1,
    share = 1,
    frame = 0
  /** `part` is the share of the preset's pixels to draw. */
  function resize(quality = mode, part = share) {
    mode = quality
    share = part
    fog.far = u.fogLimit.value = [242, 278, 297][mode]
    const w = innerWidth,
      h = innerHeight
    const full = Math.min(devicePixelRatio, Math.sqrt([990000, 1900000, 3600000][mode] / (w * h)))
    const scale = full * Math.sqrt(share)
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
    wide.resize(mode)
    vehicleLight.terrain.value.w = mode
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    frame = 0
  }
  resize()
  window.addEventListener('resize', () => resize())
  const fires: Fire[] = []
  const origin = new T.Vector3(),
    ahead = new T.Vector3()
  const climate: AirState = {
    solarDir: daylight.solarDir.value,
    sun,
    tint: fog.color,
    zenith: daylight.zenith,
    dusk: 0,
    midday: 0,
    winter: 0,
    rain: 0,
    damp: 0,
    haze: mist({ x: 0, z: 0 }),
    corner: new T.Vector4(),
    shelter: 0,
    time: 0,
  }
  // Streets dry for a minute and a half after the last drop.
  let damp = 0,
    clock = -1
  let tv: ReturnType<typeof telecast> | undefined
  function render(
    g: Simulation,
    sources: Fire[],
    lightning: number,
    rear?: Rearview,
    broadcast?: Transmission,
    photo?: FilmSettings,
    actor?: { body: T.Object3D; arms: T.Object3D }
  ) {
    const { car, driving, upstairs } = g.state
    const upland = inPass(camera.position)
      ? Math.min(1, (-480 - Math.max(camera.position.x, camera.position.z)) / 185)
      : 0
    // The far rim of Pasul Bârgăului closes the view 700 m across the valley.
    const deep = valley(camera.position)
    const limit = 550 + 1950 * upland + 400 * deep
    if (camera.far !== limit) {
      camera.far = limit
      camera.updateProjectionMatrix()
    }
    fog.far =
      u.fogLimit.value + upland * ([1180, 1510, 1720][mode] - rainfall(g) * 530) + deep * [150, 230, 270][mode]

    updateLamps(camera, g)
    road.sea(camera)
    if (g.life.aquatics.boat) {
      const f = boatFrame(g)
      u.boatInverse.value.makeRotationFromEuler(f.rotation).setPosition(f.x, f.y, f.z).invert()
    } else u.boatInverse.value.elements[15] = 0
    const inside = upstairs || inLobby(g.player)
    time.value = u.time.value = g.time + g.life.holiday.time + g.life.legends.time
    const shelter = inside || g.life.indoors
    storm.value = u.storm.value = shelter ? 0 : lightning
    const rain = rainfall(g)
    u.rain.value = shelter ? 0 : rain
    // A new day or a loaded game starts with whatever its weather implies.
    const passed = g.time - clock
    clock = g.time
    damp = Math.max(rain, passed < 0 || passed > 5 ? 0 : damp - passed / 90)
    updateVehicleLight(
      g.space,
      g.player,
      cloud,
      g.time,
      dusk.value,
      storm.value,
      g.life.winter,
      driving ? g.state.style : -1,
      rain,
      daylight
    )
    const range = camera.far
    // Past the hall, the apartment has opaque walls and a frosted window.
    // Keep the full street visible from the vestibule and in photographs.
    const shortView =
      g.life.home.inside &&
      !photo &&
      camera.position.z > 1.34 &&
      camera.position.x > 590.3 &&
      camera.position.x < 601.62 &&
      camera.position.z < 15.15 &&
      camera.position.y > 0 &&
      camera.position.y < 3.25
    if (shortView) {
      camera.far = 31
      camera.updateProjectionMatrix()
    }
    if (g.life.home.flat) {
      hemi.intensity = g.life.home.blackout ? 0.238 : 1.324
      sun.intensity = 0
    }
    u.car.value.set(car.x, car.z, car.yaw)
    const v = fitment[g.state.style]
    u.lights.value.set(v.bulb, v.nose)
    const tunnelLight = tunnelCover(g.player)
    const ambient = (0.18 + 0.82 * daylight.midday.value) * (1 - dusk.value)
    const roadBeam = Math.max(tunnelLight, (1 - ambient) ** 2 + 0.066 * ambient)
    const [left, right] = lampsOf(g.car)
    u.lamps.value.set(left, right).multiplyScalar(driving ? roadBeam : 0)
    u.wet.value = mode && !shelter && upland < 0.77 && deep < 0.98 ? 1 : 0
    const t = g.time
    fires.length = 0
    if (!inside) for (const f of sources) if (distance(f, g.player) < 39) fires.push(f)
    fires.sort((a, b) => distance(g.player, a) - distance(g.player, b))
    const arena = distance(g.player, fightPlaza) < 28,
      quay = distance(g.player, portGallery) < 31
    const localCount = lightVenues(g.player, fireLights, t + g.life.panelTime, g.life)
    fireLights.forEach((lamp, i) => {
      const f = fires[i],
        v = u.fire.value[i]
      if (i < localCount) v.z = 0
      else if (inside) {
        // Reuse the outside light budget. The red emergency supply gives way
        // to warm work lights and the cool spill from the dispatch cabinets.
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
      } else if (arena || quay) {
        v.z = 0
        if (arena) {
          lamp.position.set(
            fightPlaza.x + [-4.6, 4.3, 0.8][i],
            [4, 3.7, 5.7][i],
            fightPlaza.z + [2.4, -3.7, 1.9][i]
          )
          lamp.color.setHex([0x66ceff, 0xff4631, 0xffe5b0][i])
          lamp.intensity = [59, 82, 73][i]
        } else {
          lamp.position.set(portGallery.x + [-4, 4, 0][i], [2.4, 3.7, 3.9][i], portGallery.z + [10, 10, 1.6][i])
          lamp.color.setHex([0x37edff, 0xff489b, 0x9878ff][i])
          lamp.intensity = [54, 58, 32][i] * (1 + 0.17 * Math.sin(t * 5.2 + i))
        }
      } else if (g.air.active && i === 2 && !g.air.occluded) {
        v.z = 0
        lamp.color.setHex(0xa6cfee)
        lamp.position.set(g.air.focus.x, 4.4, g.air.focus.z)
        lamp.intensity = 69
      } else if (i === 1 && g.plan.archive.done.has('power') && distance(g.player, offices.power) < 20) {
        v.z = 0
        lamp.color.setHex(0x79f7e6)
        lamp.position.set(offices.power.x + 0.9, 2.45, offices.power.z)
        lamp.intensity = 36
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
    flash.position.set(g.hero.x, 1.47 + g.hero.lift + (upstairs ? 5.1 : groundY(g.hero)), g.hero.z)
    flash.color.setHex(g.action.info.color)
    flash.distance = 7
    flash.intensity = 82 * g.action.flash
    // Reuse the muzzle light for the projectile's flight, then the burst.
    // Keep shader light counts constant even in an empty street.
    const round = g.action.launcher.shots.at(-1)
    u.signal.value.w = 0
    if (round && round.floor === Number(upstairs) && !(g.action.flash && !g.action.signal)) {
      const { x, y, z } = round.at
      const age = round.burst === undefined ? 0 : round.time - round.burst
      const burst = round.burst === undefined ? 0 : Math.exp(-age * 3.1)
      const intensity =
        (round.burst === undefined ? 21 : 110 * burst + 24 * Math.max(0, 1 - age * 0.74)) *
        (0.95 + 0.05 * Math.sin(t * 37))
      flash.position.set(x, groundY({ x, z }) + Math.max(0.5, y) + round.floor * 5.1, z)
      flash.color.setRGB(1, 0.058 + burst * 0.085, 0.011)
      flash.intensity = intensity
      flash.distance = 14
      if (!upstairs) u.signal.value.set(x, Math.max(y, 0.38), z, intensity)
    }
    let van = g.siren ? g.car : undefined
    for (const a of g.traffic?.patrols ?? []) {
      if (!a.motor || !a.active || !a.hp || (!g.onGrid && !g.traffic?.dispatch.units.includes(a))) continue
      if (distance(g.player, a) < (van ? distance(g.player, van) : 24)) van = a
    }
    if (van) {
      const red = van.kind === 'van' && Math.floor(t * 8) % 2
      patrol.position.set(van.x, groundY(van) + van.height + 0.24, van.z)
      patrol.color.setHex(red ? 0xff1a0e : 0x295bff)
      patrol.intensity = van.kind === 'van' ? 34 : 12 + Math.max(0, Math.sin(t * 12)) ** 3 * 44
      u.patrol.value.set(van.x, van.z, 2.5, +red)
    } else {
      patrol.intensity = 0
      u.patrol.value.z = 0
    }
    // A compact moving shadow frustum maintains pavement detail. Reflections
    // and the main camera share the same directional map each frame.
    camera.getWorldDirection(ahead)
    const tight = g.life.family.active || !!(g.life.panel && !g.life.moving) || !!g.life.shift
    const radius = tight ? 12 : driving ? 39 : 31
    const span = radius * 2,
      texel = span / sun.shadow.mapSize.x
    const shadow = sun.shadow
    // The filter reaches one and a half texels up a slope.
    shadow.normalBias = texel * 1.6
    if (shadow.camera.right !== radius) {
      Object.assign(shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius })
      shadow.camera.updateProjectionMatrix()
      shadow.bias = tight ? -0.000093 : -0.000217
    }
    origin.copy(camera.position).addScaledVector(ahead, tight ? 3.5 : driving ? 15 : 9)
    origin.y = upstairs ? 6 : groundY(origin) + 1
    const ray = daylight.shadowRay
    const { corner } = climate
    corner.z = span
    corner.w = mode
      ? climate.haze.cloud * (1 - dusk.value) * (1 - u.rain.value) * (0.4 + 0.6 * daylight.midday.value)
      : 0
    snapToLight(origin, ray, texel, corner)
    sun.target.position.copy(origin)
    sun.position.copy(origin).addScaledVector(ray, 133)
    renderer.shadowMap.needsUpdate = !shadowed() || (sun.intensity > 0 && (mode !== 0 || frame % 3 === 0))
    wide.aim(camera.position, ahead, groundY(camera.position), ray, renderer.shadowMap.needsUpdate && !shelter)
    climate.dusk = dusk.value
    climate.midday = daylight.midday.value
    climate.winter = g.life.winter
    climate.rain = u.rain.value
    climate.damp = damp
    climate.shelter = +shelter
    climate.time = time.value
    air.outdoors(camera.position, climate)
    air.bind(renderer)
    if (mode && !shelter && upland < 0.77 && deep < 0.98 && (mode === 2 || frame % 2 === 0)) {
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
      clipBelowGround(reflected)
      renderer.setRenderTarget(mirror)
      // The pavement sees Ilie's full silhouette. Foreground hands only
      // belong in the projection made from his eyes.
      const raised = actor?.arms.visible
      if (actor) {
        actor.body.visible = true
        actor.arms.visible = false
      }
      renderer.render(scene, reflected)
      if (actor) {
        actor.body.visible = false
        actor.arms.visible = !!raised
      }
      road.mesh.visible = true
    }
    // Both passes below hold the shadow maps back. After a change of preset
    // that would leave the depth samplers without a depth texture, and WebGL
    // drops every draw call that has one. Let the main view draw them first.
    if (shadowed()) lake(renderer, camera, mode, road.mesh, actor?.arms)
    if (rear && shadowed()) {
      u.wet.value = 0
      rear.render(g, renderer, scene, mode)
      u.wet.value = mode && !shelter && upland < 0.77 && deep < 0.98 ? 1 : 0
    }
    renderer.setRenderTarget(pipeline.screen)
    renderer.render(scene, camera)
    if (broadcast) {
      tv ??= telecast(renderer, pipeline.screen.texture, grain, g.state.supply === 'block')
      tv.show(broadcast)
    } else {
      if (tv) {
        tv.dispose()
        tv = undefined
      }
      const scuff = 1 - T.MathUtils.smoothstep(t - g.plan.videoHit, 0, 0.46)
      const strength = (1 - dusk.value) * (1 - 0.8 * rain) * (1 - 0.5 * g.life.winter)
      if (mode && !shelter) pipeline.lamps.update(g, camera, mode, dusk.value, rain)
      else pipeline.lamps.beams.value = 0
      pipeline.shutter.update(
        roadBlur.enabled && driving && !shelter && !g.transfer && !photo && !g.life.busy ? g.car : undefined,
        camera,
        mode,
        groundY(g.car)
      )
      pipeline.show(
        t,
        g.hero.hp,
        g.hero.reaction,
        shelter,
        camera,
        shelter ? undefined : { near: sun, wide: wide.light, strength },
        g.plan.vhs ? 1 : scuff,
        photo
      )
    }
    if (shortView) {
      camera.far = range
      camera.updateProjectionMatrix()
    }
    frame++
  }
  function interior(room: T.Scene, time: number, hp: number, photo?: FilmSettings) {
    pipeline.shutter.update(undefined, camera, mode)
    pipeline.lamps.beams.value = 0
    air.indoors()
    air.bind(renderer)
    renderer.setRenderTarget(pipeline.screen)
    renderer.render(room, camera)
    pipeline.show(time, hp, 0, true, camera, undefined, 0, photo)
  }
  /** Compile the shaders of everything already built, seen or not. Without
   * this each one stops the game at first sight. The target decides how a
   * shader writes its colour, so it has to be the one the street uses. */
  function warm() {
    const target = renderer.getRenderTarget()
    renderer.setRenderTarget(pipeline.screen)
    renderer.compile(scene, camera)
    renderer.setRenderTarget(target)
  }
  return { scene, camera, renderer, render, resize, warm, light, grain, cloud, interior }
}
