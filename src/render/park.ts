import { atlasInk } from './ink.ts'
import * as T from 'three'
import { Batch } from '../city/batch.ts'
import { brokenWindow, random } from '../city/atlas.ts'

/** One shared curtain-wall atlas. Blacked-out offices catch the sky and street
 * reflections. Through smashed panes only the edges of the old glass gleam. */
function officeAtlas() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 1536
  const p = atlasInk(c),
    rng = random(1990)
  for (let i = 0; i < 16; i++) {
    const x = (i % 4) * 256,
      y = Math.floor(i / 4) * 384
    const light = i === 4 || i === 9
    p.save()
    p.translate(x, y)
    p.beginPath()
    p.rect(0, 0, 256, 384)
    p.clip()
    const shade = p.createLinearGradient(0, 0, 12, 384)
    shade.addColorStop(0, light ? '#70503a' : '#23333a')
    shade.addColorStop(0.21, light ? '#ffd998' : '#506470')
    shade.addColorStop(1, light ? '#8a6e52' : '#17272f')
    p.fillStyle = shade
    p.fillRect(0, 0, 256, 384)
    p.fillStyle = light ? '#fffbd4' : '#99b6be55'
    p.fillRect(20 + rng() * 60, 38, 132, 7)
    if (i % 3 !== 2) {
      p.fillStyle = light ? '#42322344' : '#26384580'
      for (let j = 0; j < 4 + i; j++) p.fillRect(0, 8 + j * 11, 256, 5)
      p.fillStyle = '#19242b55'
      p.fillRect(175, 0, 1.5, 145)
    }
    const edge = 40 + rng() * 170
    p.fillStyle = '#111c21ad'
    p.fillRect(0, 314, 256, 70)
    p.fillRect(edge, 232, 115, 68)
    p.fillRect(edge + 50, 294, 12, 25)
    p.fillStyle = '#16191c'
    p.fillRect(0, 359, 256, 25)
    for (let n = 0; n < 1700; n++) {
      p.fillStyle = n % 5 ? '#b6bdbb22' : '#192e3066'
      const px = rng() * 256,
        py = rng() * 384
      p.fillRect(px, py, rng() * 2, rng() * 4 + (n % 13 === 1 ? 98 : 0) * rng())
    }
    if (i > 10) brokenWindow(p, rng, 1, 1, 254, 380, i === 15)
    p.strokeStyle = '#111b21'
    p.lineWidth = 7
    p.strokeRect(1, 1, 254, 382)
    p.strokeStyle = '#b8c2c3ad'
    p.lineWidth = 1.5
    p.strokeRect(5, 5, 246, 374)
    p.restore()
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function glass(clouds: T.Texture) {
  const mat = new T.MeshBasicMaterial({ map: officeAtlas(), side: T.DoubleSide })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.clouds = { value: clouds }
    shader.vertexShader =
      'varying vec3 street;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      street=(modelMatrix*vec4(position,1.)).xyz;
    `
      )
    shader.fragmentShader =
      'varying vec3 street; uniform sampler2D clouds;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 eye=normalize(street-cameraPosition);
      vec3 N=normalize(cross(dFdx(street),dFdy(street)));
      vec3 r=reflect(eye,N);
      vec2 pane=fract(vMapUv*4.);
      r.xz+=(pane-.5)*.032;
      float sun=length(normalize(vec3(-.105,.18,-1.))-r);
      vec2 uv=vec2(atan(r.x,-r.z)*.15915494+.61,.496+asin(clamp(r.y*.88,0.,1.))*.31831);
      vec3 sky=texture2D(clouds,uv).rgb;
      float streetHeight=street.y+r.y*28.;
      float across=street.x+street.z+28.*(r.x+r.z);
      float house=floor(across/15.);
      float roof=9.+14.*fract(sin(house*7.31)*7181.32);
      float grid=step(.16,fract(across/3.))*step(.39,fract(streetHeight/3.6));
      vec3 blocks=mix(vec3(.047,.048,.045),vec3(.012,.017,.024),grid);
      float h=smoothstep(roof-.24,roof+.24,streetHeight);
      vec3 city=mix(blocks,sky*sky*vec3(.41,.47,.49),h);
      city+=vec3(.24,.114,.05)*exp(-sun*4.)+vec3(2.4,.74,.27)*exp(-sun*26.);
      float glass=smoothstep(.007,.03,diffuseColor.b);
      float sunlit=smoothstep(.16,.38,diffuseColor.r);
      float fresnel=pow(1.-abs(dot(N,eye)),3.);
      outgoingLight=diffuseColor.rgb*(.46+.47*sunlit)+glass*city*(.51+fresnel*.9)*(1.-.71*sunlit);
      #include <opaque_fragment>
    `
      )
  }
  return mat
}

function standard() {
  const c = document.createElement('canvas')
  c.width = 384
  c.height = 1024
  const p = atlasInk(c),
    rng = random(1989)
  p.fillStyle = '#9e211c'
  p.fillRect(0, 0, 384, 1024)
  p.strokeStyle = '#e3ae63'
  p.lineWidth = 5
  p.strokeRect(14, 12, 356, 999)
  p.fillStyle = '#e2b771'
  p.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 54 : 146
    p.lineTo(192 + Math.sin(a) * r, 368 - Math.cos(a) * r)
  }
  p.closePath()
  p.fill()
  p.textAlign = 'center'
  p.font = '900 51px "Barlow Condensed",sans-serif'
  p.fillText('M.N.D.', 192, 594)
  p.font = '700 36px "Barlow Condensed",sans-serif'
  p.fillText('ORDINE • TĂCERE', 192, 660)
  p.fillRect(101, 702, 182, 4)
  for (let i = 0; i < 19; i++) {
    const x = 16 + i * 20
    const g = p.createLinearGradient(x, 0, x + 20, 0)
    g.addColorStop(0, '#1c130f59')
    g.addColorStop(0.45, '#ffb69913')
    g.addColorStop(1, '#11122223')
    p.fillStyle = g
    p.fillRect(x - 9, 0, 20, 1024)
  }
  for (let i = 0; i < 22000; i++) {
    p.fillStyle = i % 3 ? '#1a1c1f35' : '#efeacc25'
    p.fillRect(rng() * 384, rng() * 1024, 1 + rng() * 2, 1 + rng() * 4)
  }
  p.globalCompositeOperation = 'destination-out'
  p.fillStyle = '#000'
  for (let i = 0; i < 25; i++) {
    p.beginPath()
    const x = 384 * rng()
    p.moveTo(x, 1024)
    p.lineTo(x - 3, 1024 - 260 * rng() ** 3)
    p.lineTo(x + 2 + rng() * 14, 1024)
    p.fill()
  }
  const texture = new T.CanvasTexture(c)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

export function headquarters(campus: T.Group, house: Batch, clouds: T.Texture) {
  const windows = new Batch(),
    rng = random(4172)
  function pane(x: number, y: number, z: number, yaw: number, damage: number) {
    const number = rng() < damage ? 11 + Math.floor(rng() * 5) : Math.floor(rng() * 11)
    windows.frame(x, z, yaw)
    windows.panel(0, y, 0, 1.951, 2.77, [(number % 4) * 1024, Math.floor(number / 4) * 1024, 1024, 1024])
  }
  for (let floor = 0; floor < 10; floor++) {
    const y = 6.9 + 3.33 * floor
    for (let n = 0; n < 13; n++) {
      const z = 15 + n * 2
      pane(15.782, y, z, -Math.PI / 2, floor > 3 && floor < 7 && n < 6 ? 0.52 : 0.09)
      if (n < 9)
        for (const side of [-1, 1])
          pane(17 + n * 2, y, 27 + side * 13.162, side > 0 ? 0 : Math.PI, floor === 6 ? 0.63 : 0.12)
    }
  }
  windows.emit(campus, glass(clouds), 'AFI Park 1 / curtain wall')
  const railing = 0x505c5d
  const roof = house.box.bind(house)
  for (const sign of [-1, 1]) {
    for (let z = 14.5; z <= 39.5; z += 2.5) roof(25 + sign * 8.6, 41.26, z, 0.072, 1.1, 0.07, railing)
    for (const y of [41.14, 41.73]) roof(25 + sign * 8.6, y, 27, 0.069, 0.061, 25.25, railing)
    roof(25, 41.72, 27 + sign * 12.5, 17.3, 0.063, 0.069, railing)
    for (let i = 0; i < 11; i++) roof(25 + sign * 5.58, 41.63, 19 + i * 1.52, 0.25, 0.5, 1.32, 0x293030)
  }
  for (let i = 0; i < 3; i++) {
    const z = 19.8 + i * 6.96
    roof(22.7, 43.56, z, 3.8, 1.46, 3.95, 0x6a7579)
    for (let n = 0; n < 10; n++) roof(20.78, 43.05 + n * 0.11, z, 0.13, 0.057, 3.8, 0x292f2f)
    roof(30, 46, z, 0.101, 8, 0.098, 0x454a48)
    for (let j = 0; j < 3; j++) roof(30, 49.5 - j * 1.23, z, 0.11, 0.08, 1.5 - j * 0.23, railing)
    house.strut([28, 42.9, z - 2], [30, 47.7, z], 0.021, railing)
    house.strut([28, 42.9, z + 2], [30, 47.7, z], 0.021, railing)
  }
  const flags: T.Mesh[] = []
  const stamp = standard()
  const ticking = { value: 0 }
  const cloth = new T.MeshLambertMaterial({ map: stamp, side: T.DoubleSide, alphaTest: 0.49, emissive: 0x160502 })
  cloth.onBeforeCompile = (shader) => {
    shader.uniforms.wind = ticking
    shader.vertexShader =
      'uniform float wind;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float air=(1.-uv.y);
      float phase=wind*2.15+modelMatrix[3].z*2.1;
      transformed.z+=air*(.29+.14*cos(position.x*5.6+uv.y*1.6)+.14*sin(phase+uv.y*8.+uv.x*4.));
      transformed.x+=.145*air*sin(uv.y*7.5+phase*.66);
    `
      )
  }
  const fabric = new T.PlaneGeometry(3.21, 9.78, 28, 40)
  for (const z of [19.9, 32.1]) {
    roof(14.98, 17.36, z, 0.122, 0.125, 3.76, railing)
    const flag = new T.Mesh(fabric, cloth)
    flag.rotation.y = -Math.PI / 2
    flag.position.set(14.98, 12.41, z)
    flag.receiveShadow = true
    flags.push(flag)
    campus.add(flag)
  }
  return (time: number, liberated: boolean) => {
    ticking.value = time
    for (const flag of flags) flag.visible = !liberated
  }
}
