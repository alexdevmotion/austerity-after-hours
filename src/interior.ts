import * as T from 'three'
import { Batch } from './city/batch'
import { random } from './city/atlas'

function flooring(parent: T.Group, upstairs: boolean) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 1536
  const p = c.getContext('2d')!,
    rng = random(211)
  p.fillStyle = '#241c2a'
  p.fillRect(0, 0, c.width, c.height)
  const h = upstairs ? 16 : 64
  for (let y = 0; y < 1536; y += h)
    for (let x = ((y / h) % 3) * 32 - 96; x < 1024; x += 96) {
      p.fillStyle = upstairs ? ['#735347', '#82604c', '#715646', '#694839'][Math.floor(rng() * 4)] : '#606061'
      p.fillRect(x, y, 95, h - 1)
      for (let i = 0; i < 30; i++) {
        p.fillStyle = rng() > 0.5 ? '#150d2210' : '#ecc0ad10'
        p.fillRect(x + rng() * 68, y + rng() * h, 28 * rng(), 1)
      }
    }
  for (const z of [225, 680, 1190]) {
    const light = p.createRadialGradient(512, z, 0, 512, z, 460)
    light.addColorStop(0, '#ffb26a24')
    light.addColorStop(1, '#08072485')
    p.fillStyle = light
    p.fillRect(0, z - 460, 1024, 920)
  }
  // Dirt catches on the joints between the granite tiles. Shadows under
  // fixed furniture stay in the texture rather than costing a shadow pass.
  for (let i = 0; i < 47000; i++) {
    p.fillStyle = i % 4 ? '#2212111c' : '#f7f0db29'
    p.fillRect(rng() * 1024, rng() * 1536, 1 + rng() * 2, rng() * 2)
  }
  const shade = (x: number, z: number, r: number, deep: number) => {
    p.save()
    p.translate((x - 17) * 64, (z - 15) * 64)
    p.scale(r * 64, deep * 64)
    const ao = p.createRadialGradient(0, 0, 0.24, 0, 0, 1.19)
    ao.addColorStop(0, '#000000da')
    ao.addColorStop(1, '#0a161600')
    p.fillStyle = ao
    p.fillRect(-1.25, -1.25, 2.5, 2.5)
    p.restore()
  }
  for (const s of [-1, 1]) {
    shade(upstairs ? 30 : 26, 26 + s * 4.85, 1.37, 1.41)
    if (upstairs) {
      shade(21, 26 + s * 5.09, 4, 1.86)
      shade(31.3, 26 + s * 3.82, 1.48, 1.16)
    } else {
      shade(22, 26 + s * 4.5, 1.04, 1.25)
      shade(27.5, 26 + s * 6.49, 1.03, 5.84)
    }
  }
  shade(28.1, 26, 2.1, 4.7)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const floor = new T.Mesh(
    new T.PlaneGeometry(16, 24).rotateX(-Math.PI / 2),
    new T.MeshPhongMaterial({ map, specular: upstairs ? 0x2a2119 : 0x5c5144, shininess: upstairs ? 24 : 40 })
  )
  floor.position.set(25, 0.016, 27)
  parent.add(floor)
  return floor
}

function partyGlow(office: T.Group) {
  const g = new T.PlaneGeometry(15.8, 23.8).rotateX(-Math.PI / 2)
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader:
      'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v; uniform float time;
    void main(){
      vec3 sum=vec3(0.);
      for(int i=0;i<7;i++){
        float k=float(i);
        vec2 center=vec2(.48+.35*sin(time*.8+k*3.1),.5+.25*cos(time*1.1+k*.8));
        float r=length((v-center)*vec2(.75,1.));
        vec3 hue=mix(vec3(.02,.41,.42),vec3(.82,.22,.06),step(2.5,k));
        sum+=hue*(.49*exp(-r*13.)+.087*exp(-abs(r-.083)*186.));
      }
      gl_FragColor=vec4(sum,.5);
    }`,
  })
  const mesh = new T.Mesh(g, mat)
  mesh.position.set(25, 0.052, 27)
  office.add(mesh)
  return mesh
}

export function detailInterior(campus: T.Group, office: T.Group, lobby: Batch, room: Batch, party: Batch) {
  flooring(campus, false)
  const floor = flooring(office, true)
  const glow = partyGlow(office)
  const rng = random(99212)
  const wood = 0xb87854,
    black = 0x1d192b,
    brass = 0xc19a77
  for (const side of [-1, 1]) {
    for (let i = 0; i < 25; i++) {
      const z = 26 + side * (3.25 + i * 0.27)
      lobby.box(27.5, 2.26, z, 0.22, 4.52, 0.184, i % 3 === 0 ? 0x88564a : wood)
      room.box(32.75, 2.32, z, 0.32, 4.64, 0.18, i % 5 === 0 ? brass : 0x995b47)
    }
    const z = 26 + side * 2.85
    lobby.box(27.26, 2.2, z, 0.17, 4.4, 0.066, 0xffd296)
    lobby.box(27.16, 1.36, 26 + side * 1.87, 0.07, 0.53, 0.23, black)
    lobby.box(27.108, 1.38, 26 + side * 1.87, 0.045, 0.112, 0.114, 0xfac37e)
    lobby.box(27.11, 1.73, 26 + 1.49 * side, 0.1, 3.46, 0.11, brass)
    for (let k = 0; k < 8; k++) lobby.box(27.195, 1.65, 26 + side * (0.14 + 0.16 * k), 0.03, 3.15, 0.016, 0xb0a7b3)
    for (const g of [lobby, room]) {
      const x = g === room ? 30 : 26,
        v = 26 + side * 4.85
      g.box(x, 0.45, v, 0.83, 0.9, 0.83, black)
      g.box(x, 0.85, v, 0.9, 0.09, 0.9, brass)
      for (let j = 0; j < 20; j++) {
        const a = rng() * Math.PI * 2
        const height = 1.1 + rng() * 1.16
        const u = Math.sin(a) * 0.69,
          w = Math.cos(a) * 0.69
        g.quad(
          [x, 0.88, v],
          [x + u * 0.36, height, v + w * 0.36],
          [x + u, height + 0.4, v + w],
          [x + u * 0.58, height - 0.34, v + w * 0.48],
          j % 2 ? 0x346156 : 0x68917a
        )
      }
    }
    // Side rooms behind the coworking floor's glass partitions.
    for (let i = 0; i < 8; i++) {
      const x = 18 + i * 1.93,
        edge = side === 1 ? 38.79 : 15.23
      room.box(x, 2.26, edge, 1.88, 4.37, 0.1, i % 3 ? 0x273652 : 0x523a57)
      room.box(x, 2.45, edge - side * 0.15, 0.084, 4.65, 0.17, black)
      party.box(x + 0.96, 3.92, edge - side * 0.08, 1.82, 0.047, 0.07, 0xf3bd86)
    }
    for (let j = 0; j < 3; j++) {
      const x = 21 + 3.42 * j
      const v = 26 + side * 3.86
      room.box(x, 4.03, v, 0.043, 1.52, 0.043, black)
      room.box(x, 3.36, v, 0.46, 0.39, 0.46, black, true)
      party.box(x, 3.14, v, 0.43, 0.09, 0.43, 0xffd489, true)
    }
    for (const x of [19, 22, 25, 28, 31]) {
      room.box(x, 4.51, 27, 0.091, 0.119, 23.5, 0x765060, true)
    }
    for (let i = 0; i < 5; i++) {
      const z = 26 + side * (2.5 + i * 0.185)
      room.box(27.15, 0.73, z, 0.05, 1.05, 0.14, wood)
    }
    // Racks with individually lit status LEDs flank the broadcasting desk.
    const v = 26 + side * 3.82
    room.box(31.3, 1.49, v, 0.89, 2.98, 1.16, black)
    for (let i = 0; i < 12; i++) {
      room.box(30.834, 0.18 + i * 0.235, v, 0.05, 0.18, 1, 0x485267)
      party.box(30.79, 0.18 + i * 0.235, v + 0.32, 0.05, 0.05, 0.12, i % 3 ? 0x33ffb9 : 0xeedf63)
    }
    for (let i = 0; i < 3; i++) {
      const x = 19 + i * 2
      room.box(x, 0.22, 26 + side * 5.09, 1.95, 0.44, 1.23, black)
      room.box(x, 0.57, 26 + side * 5.09, 1.91, 0.29, 1.13, 0x725072)
      room.box(x, 0.9, 26 + side * 5.65, 1.93, 1, 0.28, 0x573857)
    }
  }
  for (let i = 0; i < 5; i++) {
    lobby.box(27.06, 3.29 + i * 0.034, 26, 0.1, 0.036, 3.1, brass)
    room.box(27.16, 0.22 + i * 0.18, 26, 0.03, 0.046, 4.69, 0x745066)
  }
  for (let i = 0; i < 28; i++) {
    const x = 18 + rng() * 13,
      z = 16 + rng() * 20
    const a = 26 + (rng() - 0.5) * 8
    room.strut([x, 4.61, z], [x + 0.42, 4.43, a], 0.015, 0x735a59)
  }
  // The old tube fixtures and emergency lights remain visible with the breaker off.
  for (let i = 0; i < 4; i++) {
    const x = 18.45 + i * 4.25
    room.box(x, 4.38, 27, 0.3, 0.22, 20, 0x37283a, true)
    room.box(x, 4.255, 27, 0.15, 0.035, 19, 0x8c5455, true)
  }
  party.box(27.72, 1.6, 26, 0.04, 0.47, 0.86, 0x3affae)
  return (time: number, free: boolean) => {
    floor.material.color.set(free ? 0xffffff : 0xc0ad9d)
    glow.visible = free
    glow.material.uniforms.time.value = time
  }
}
