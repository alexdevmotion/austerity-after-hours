import * as T from 'three'
import { clamp, distance, type Pose } from '../world.ts'
import type { Simulation } from '../simulation.ts'
import { Batch, type Vec } from '../city/batch.ts'

/** One instanced crop, under the counter until the first three horns.
 * Horizontal drag is continuous. Each new flight loses energy on the bounce. */
function oranges(scene: T.Scene) {
  const root = new T.Group()
  scene.add(root)
  const n = 176
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 7),
    new T.MeshStandardMaterial({ roughness: 0.52, emissive: 0x813000, emissiveIntensity: 0.71 }),
    n
  )
  const leaves = new T.InstancedMesh(
    new T.SphereGeometry(1, 5, 3),
    new T.MeshLambertMaterial({ color: 0x62922b }),
    n
  )
  const shade = new T.InstancedMesh(
    new T.CircleGeometry(1, 9).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x240c13, transparent: true, opacity: 0.43, depthWrite: false }),
    n
  )
  for (const instance of [mesh, leaves, shade]) {
    instance.frustumCulled = false
    instance.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(instance)
  }
  let seed = 1986
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const crop = Array.from({ length: n }, (_, i) => {
    mesh.setColorAt(i, new T.Color().setHSL(0.04 + rand() * 0.064, 0.97, 0.47 + rand() * 0.14))
    const r = 0.088 + rand() * 0.056
    const x = (rand() - 0.5) * 8.5,
      z = 2.3 - rand() * 12.6
    return {
      r,
      x: Math.abs(z) < 3.15 && Math.abs(x) < 1.17 ? (x < 0 ? -1.4 : 1.4) : x,
      z,
      vx: (rand() - 0.5) * 1.12,
      vz: (rand() - 0.5) * 1.76,
      delay: rand() * 1.63,
      h: 4.7 + rand() * 2.9,
      bounce: 0.46 + rand() * 0.18,
    }
  })
  const a = new T.Object3D(),
    b = new T.Object3D()
  return (age: number, origin: Pose) => {
    root.visible = age >= 0 && age < 11
    if (!root.visible) return
    root.position.set(origin.x, 0, origin.z)
    root.rotation.y = origin.yaw
    let j = 0
    for (const f of crop) {
      const t = age - f.delay
      if (t < 0) continue
      const r = f.r * (1 - T.MathUtils.smoothstep(t, 7.2, 9.3))
      if (r <= 0) continue
      const landing = Math.sqrt(f.h / 4.905)
      let y = f.h - 4.905 * t * t
      if (t >= landing) {
        let s = t - landing,
          arc = 2 * landing * f.bounce
        while (s > arc && arc > 0.052) {
          s -= arc
          arc *= f.bounce
        }
        y = arc > 0.052 ? 4.905 * s * (arc - s) : 0
      }
      const travelled = 1.44 * (1 - Math.exp(-0.89 * t))
      const x = f.x + f.vx * travelled,
        z = f.z + f.vz * travelled
      a.position.set(x, y + r + 0.017, z)
      a.rotation.set(f.z + 4.4 * travelled, 2 * f.x, f.vx * 8.15 * travelled)
      a.scale.set(r, 0.95 * r, r)
      a.updateMatrix()
      mesh.setMatrixAt(j, a.matrix)
      b.position.set(0.32, 1, 0)
      b.rotation.set(0, 0.27, 0.39)
      b.scale.set(0.51, 0.058, 0.22)
      b.updateMatrix()
      b.matrix.premultiply(a.matrix)
      leaves.setMatrixAt(j, b.matrix)
      const reach = (r * 1.14) / (1 + 3 * y)
      b.matrix.makeScale(reach, 1, reach * 0.74).setPosition(x, 0.047, z)
      shade.setMatrixAt(j, b.matrix)
      j++
    }
    for (const obj of [mesh, leaves, shade]) {
      obj.count = j
      obj.instanceMatrix.needsUpdate = true
    }
  }
}

function carpet() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 2048
  const p = c.getContext('2d')!
  p.fillStyle = '#b30f24'
  p.fillRect(0, 0, c.width, c.height)
  p.fillStyle = '#86081b'
  for (let i = 0; i < 32; i++) p.fillRect(0, 64 * i, 512, 31)
  for (const x of [8, 50, 454, 496]) {
    p.fillStyle = '#edbe59'
    p.fillRect(x, 0, 8, 2048)
    for (let i = 0; i < 32; i++) {
      p.save()
      p.translate(x < 256 ? 33 : 479, i * 64 + 32)
      p.rotate(Math.PI / 4)
      p.fillRect(-10, -10, 20, 20)
      p.restore()
    }
  }
  p.textAlign = 'center'
  for (const y of [265, 1024, 1764]) {
    p.save()
    p.translate(256, y)
    p.fillStyle = '#f9d775'
    p.beginPath()
    for (let j = 0; j < 10; j++) {
      const a = (j * Math.PI) / 5,
        r = j % 2 ? 34 : 88
      p.lineTo(r * Math.sin(a), -r * Math.cos(a))
    }
    p.fill()
    for (const s of [-1, 1])
      for (let i = 0; i < 12; i++) {
        const a = i * 0.194 + 0.058
        p.beginPath()
        p.ellipse(s * 117 * Math.sin(a), 114 * Math.cos(a), 8, 23, -a * s + 0.49 * s, 0, Math.PI * 2)
        p.fill()
      }
    p.scale(0.88, 1.52)
    p.font = '900 58px "Barlow Condensed",sans-serif'
    p.fillText('PROTOCOL', 0, 133)
    p.restore()
  }
  for (let j = 0; j < 1024; j++) {
    p.fillStyle = j % 3 ? '#12061724' : '#fff3b322'
    p.fillRect(0, j * 2, 512, 1)
  }
  const texture = new T.CanvasTexture(c)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function reception(scene: T.Scene) {
  const group = new T.Group()
  scene.add(group)
  const texture = carpet()
  const red = new T.Mesh(
    new T.PlaneGeometry(4.46, 21).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ map: texture, emissiveMap: texture, emissive: 0x97322f, roughness: 0.79 })
  )
  red.position.set(0, 0.081, -7.7)
  group.add(red)
  const roller = new T.Mesh(
    new T.CylinderGeometry(0.28, 0.28, 4.46, 24).rotateZ(Math.PI / 2),
    new T.MeshStandardMaterial({ color: 0xa0101d, roughness: 0.66 })
  )
  group.add(roller)
  const batch = new Batch()
  const tricolour = [0x2157bb, 0xffd437, 0xe63335]
  for (const z of [-3.6, -10, -16.4]) {
    const strand = (x: number, offset = 0): Vec => [x, 4.6 + 0.036 * x * x + offset, z]
    for (let j = -13; j < 13; j++) {
      const x = j * 0.55
      batch.quad(strand(x - 0.02), strand(x + 0.56), strand(x + 0.56, 0.032), strand(x - 0.02, 0.032), 0x474440)
      const end = strand(x + 0.28, -0.85)
      batch.quad(strand(x + 0.058), strand(x + 0.504), end, end, tricolour[(j + 18) % 3])
    }
  }
  // An impossible, instant state welcome. Keep everything above roof height
  // so even traffic that crosses the parade can pass under the pennants.
  const bunting = new T.ShaderMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      uniform float time;
      varying vec3 fabric;
      void main(){
        vec3 p=position;
        float offset=clamp(4.6+.036*p.x*p.x-p.y,0.,1.);
        float wave=sin(p.x*3.8+p.z*.7+time*5.);
        p.z+=offset*(wave*.25+.28);
        p.y+=offset*(.13+.095*wave);
        fabric=color*(.78+.22*wave);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 fabric;
      void main(){gl_FragColor=vec4(fabric,1.);}`,
  })
  const flags = batch.emit(group, bunting, 'Protocol / bunting')
  const scrap = new T.InstancedMesh(
    new T.PlaneGeometry(0.072, 0.16),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    194
  )
  scrap.frustumCulled = false
  const obj = new T.Object3D()
  const pieces = Array.from({ length: scrap.count }, (_, i) => {
    scrap.setColorAt(i, new T.Color([...tricolour, 0xffe6a1][i % 4]).multiplyScalar(1.7))
    return { x: Math.sin(i * 15.37) * 4.66, z: -7 + 9 * Math.sin(i * 8.22), phase: (i * 0.147) % 1 }
  })
  group.add(scrap)
  return (age: number, p: Pose) => {
    group.visible = age >= 0 && age < 13
    if (!group.visible) return
    group.position.set(p.x, 0, p.z)
    group.rotation.y = p.yaw
    const open = clamp(0.17 + age * 0.88, 0.17, 1) * (1 - T.MathUtils.smoothstep(age, 11.86, 13))
    red.scale.z = open
    red.position.z = 2.8 - 10.5 * open
    roller.position.set(0, 0.32, 2.8 - 21 * open)
    roller.rotation.x = open * 76
    roller.visible = open < 1
    flags.position.y = 5 * (1 - open)
    bunting.uniforms.time.value = age
    pieces.forEach(({ x, z, phase }, i) => {
      const s = (age * 0.319 + phase) % 1
      obj.position.set(x + Math.sin(21 * s + i) * 0.47, 6.8 * (1 - s), z + s * 2)
      obj.rotation.set(s * 14 + i, phase * 37 + s * 22, s * 19)
      obj.scale.setScalar(Math.min(1, (1 - s) * 4) * open)
      obj.updateMatrix()
      scrap.setMatrixAt(i, obj.matrix)
    })
    scrap.instanceMatrix.needsUpdate = true
  }
}

export function rumours(scene: T.Scene) {
  let fruit: ReturnType<typeof oranges> | undefined, parade: ReturnType<typeof reception> | undefined
  return (g: Simulation) => {
    const p = g.plan
    const a = distance(p.fruitOrigin, g.player) > 48 ? 20 : g.time - p.fruit
    const b = distance(p.bannerOrigin, g.player) > 62 ? 20 : g.time - p.banners
    if (a >= 0 && a < 11) fruit ??= oranges(scene)
    if (b >= 0 && b < 13) parade ??= reception(scene)
    fruit?.(a, p.fruitOrigin)
    parade?.(b, p.bannerOrigin)
  }
}
