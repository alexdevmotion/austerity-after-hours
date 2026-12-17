import * as T from 'three'
import { mountainStops, villageWindows } from '../../../carpati/places.ts'
import { art } from './art.ts'
import { press, enamel, posters, type Press, cream, coal, ruby, gold } from './press.ts'
import { instruments } from './printing.ts'
import { smooth } from './line.ts'

function windows(q: Press) {
  const { p, label, line, circle, rect, tile, poly, rng, gradient } = q
  for (const lit of [false, true])
    tile(art.glass(lit), coal, (w, h) => {
      const glow = p.createRadialGradient(99, 98, 13, 121, 121, 178)
      glow.addColorStop(0, lit ? '#ffcd7d' : '#7c9a9e')
      glow.addColorStop(0.64, lit ? '#b55f2d' : '#345366')
      glow.addColorStop(1, '#213239')
      rect(glow, 0, 0, w, h)
      for (let i = 0; i < 16; i++) {
        const x = rng() * w
        rect('#1a2e3b79', x, 170 + rng() * 57, 2 + rng() * 35, 94)
      }
      for (const s of [-1, 1]) {
        const x = s > 0 ? 0 : w
        for (let j = 0; j < 7; j++) {
          const d = 9 + j * 10
          poly(
            j % 2 ? '#fae09c50' : '#45232b3c',
            x,
            0,
            x + s * d,
            0,
            x + s * d * 0.48,
            189,
            x + s * d * 0.71,
            h,
            x,
            h
          )
        }
      }
      poly('#c4d2cb33', 0, 17, 0, 96, 123, 142, 147, 118, w, 149, w, 0)
      for (let i = 0; i < 3; i++) line('#f8ebbb21', 22 - i * 7, 145 + i * 18, 0, 38 + i * 18, h)
      rect(gradient(0, h, '#201e2194', '#f3d9b011', '#382b2312', '#22171692'), 0, 0, w, h)
    })
  tile(art.curtain, '#c7af84', (w, h) => {
    for (let i = 0; i < 19; i++) {
      const x = i * 14
      poly(i % 2 ? '#85513670' : '#fff4d695', x, 0, x + 10, 0, x - 3, h, x - 11, h)
      line('#5438276b', 1.8, x + 4, 0, x - 4, h)
      for (let j = 0; j < 20; j++) circle(x - j * 0.52, 6 + 12 * j, 1.8, '#827555')
    }
    for (const y of [14, 19, 109, 114]) line('#982e1c', 2, 0, y, w, y)
  })
  tile(art.louvres, '#454e45', (w, h) => {
    for (let j = 0; j < 16; j++) rect(gradient(j * 6, 5, '#989486', '#444e50', '#323a39'), 0, j * 6, w, 5)
    for (let j = 0; j < 9; j++) rect(j % 2 ? '#1723286e' : '#fbe7c916', 15 + j * 28, 0, 4, h)
    rect('#e2d9bf85', 0, h - 4, w, 4)
  })
}

function surfaces(q: Press) {
  const { p, line, circle, rect, tile, poly, rng, gradient } = q
  tile(art.straw, '#a37d3b', (w, h) => {
    for (let j = 0; j < 3984; j++) {
      const x = rng() * (w + 36) - 18,
        y = rng() * (h + 64) - 64
      const tint = ['#97712b', '#b99051', '#cd9c51', '#e4c378', '#766039', '#ba8f42', '#98723e'][j % 7]
      line(tint, rng() * 1.9 + 0.3, x, y, x + 12 * rng() - 6, y + 11, x + 22 * rng() - 11, y + 17 + 36 * rng())
    }
  })
  tile(art.rock, '#52483c', (w, h) => {
    const colors = ['#746f63', '#958472', '#776354', '#a39886', '#857865', '#746e5f', '#978778', '#6c6860']
    for (let j = -1; j < 7; j++) {
      let x = -21 - rng() * 70
      while (x < w) {
        const y = j * 43 + rng() * 3,
          d = 34 + rng() * 61,
          h = 38 + rng() * 4
        const chips = [
          x + 5,
          y + 5,
          x + 13,
          y + 1,
          x + d - 8,
          y + 1,
          x + d - 2,
          y + 7,
          x + d - 3,
          y + h - 5,
          x + d - 13,
          y + h,
          x + 10,
          y + h,
          x + 2,
          y + h - 6,
        ]
        poly(colors[Math.floor(rng() * colors.length)], ...chips)
        line('#f8eaca55', 4, x + 4, y + h - 9, x + 5, y + 8, x + 14, y + 3, x + d - 11, y + 3)
        line('#3a29246a', 4, x + 8, y + h - 3, x + d - 15, y + h - 3, x + d - 6, y + h - 8, x + d - 5, y + 9)
        for (let i = 0; i < 20; i++)
          rect(i % 2 ? '#35282637' : '#ffecd733', x + rng() * d, y + rng() * h, 1 + rng() * 10, rng() * 3)
        x += d - 1
      }
    }
  })
  tile(art.roof, '#5b3324', (w, h) => {
    for (let j = -1; j < 9; j++)
      for (let i = -1; i < 12; i++) {
        const x = i * 24 + (j % 2) * 12,
          y = j * 31
        const color = gradient(
          y,
          36,
          '#673c30',
          ['#c56339', '#ab5738', '#c37850', '#a7583b'][Math.floor(rng() * 4)],
          '#a04d29',
          '#523021'
        )
        poly(color, x, y, x + 23, y, x + 23, y + 31, x + 19, y + 36, x + 6, y + 36, x, y + 31)
        line('#563a2eaa', 2.4, x + 22, y + 3, x + 22, y + 32, x + 19, y + 35)
        line('#e1a47d76', 1.6, x + 4, y + 2, x + 3, y + 31, x + 7, y + 35)
      }
  })
  tile(art.rug, '#5f282b', (w, h) => {
    function diamond(x: number, y: number, d: number, tint: string) {
      poly(tint, x, y - d, x + d, y, x, y + d, x - d, y)
    }
    for (const s of [6, 12, 22, 44, 51]) {
      p.strokeStyle = s === 12 ? '#233736' : s === 22 ? '#a24938' : '#ccb78e'
      p.lineWidth = s === 12 ? 6 : 3
      p.strokeRect(s, s, w - 2 * s, h - 2 * s)
    }
    for (let k = 0; k < 4; k++) {
      p.save()
      p.translate(128, 128)
      p.rotate((k * Math.PI) / 2)
      for (let i = 0; i < 9; i++) {
        const x = -92 + i * 23
        diamond(x, -95, 12, i % 2 ? cream : '#b14930')
        diamond(x, -95, 7, '#233c3c')
        diamond(x, -95, 3, gold)
      }
      p.restore()
    }
    for (const [j, c] of ['#ab4a30', cream, '#223d3d', '#cb8d50', cream, '#923426'].entries())
      diamond(128, 128, 73 - j * 11, c)
    for (const y of [73, 183])
      for (const x of [73, 183]) {
        diamond(x, y, 18, cream)
        diamond(x, y, 13, '#27403f')
        diamond(x, y, 6, ruby)
      }
  })
  tile(art.timber, '#492d20', (w, h) => {
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 12; i++) {
        const x = i * 24 + (j % 2) * 12 - 9,
          y = 3 + j * 21
        circle(x, y, 12, '#423023')
        circle(x, y, 10, '#bd8448')
        circle(x, y, 7, '#966035')
        circle(x, y, 5, '#c89e5f')
        circle(x, y, 1 + rng() * 3, '#74401c')
      }
  })
}

function gardens(q: Press) {
  const { p, line, circle, tile, poly, rng } = q
  tile(art.flowers, '', (w, h) => {
    for (let j = 0; j < 57; j++) {
      const x = 8 + rng() * (w - 16),
        y = 49 + rng() * (h - 70),
        v = x + 35 * rng() - 17
      line('#586039', 3, v, h, x, y)
      for (let k = 0; k < 5; k++)
        circle(
          x + 24 * rng() - 12,
          y + 7 + 15 * rng(),
          8 + 9 * rng(),
          ['#53622b', '#849149', '#345124', '#518245'][k % 4]
        )
      if (j % 3 === 0) continue
      for (let k = 0; k < 15; k++)
        circle(
          x + 29 * rng() - 14,
          y + 15 * rng() - 10,
          3 + 6 * rng(),
          ['#be3120', '#e65335', '#a02220', '#fa7354'][k % 4]
        )
      circle(x, y, 2.4, gold)
    }
  })
  tile(art.foliage, '', (w, h) => {
    for (let j = 0; j < 96; j++) {
      const x = 22 + rng() * (w - 44),
        y = h * (0.04 + rng() * 0.817),
        dx = x + (rng() - 0.5) * 48
      poly(['#56682c', '#848e33', '#798642', '#a5aa53', '#677734'][j % 5], x - 4, h, x + 4, h, dx, y)
      if (j % 9 === 1) line('#dbbc66', 4, dx, y, dx + (x - dx) * 0.146, y + 18)
      if (j % 11 === 2) circle(dx, y, 5.2, '#efe6ad')
    }
  })
}

export function printAtlas() {
  const q = press()
  enamel(q)
  posters(q)
  instruments(q)
  windows(q)
  surfaces(q)
  gardens(q)
  // Batch.blank is reserved for unprinted wood, stucco and metal.
  q.rect('#ffffff', 2005, 1344, 43, 192)
  q.tile(art.flask, '#ae3025', (w, h) => {
    for (const y of [5, 9, h - 9, h - 5]) q.line(gold, 1.4, 0, y, w, y)
    q.line('#e2a35a', 1.25, 8, 90, 22, 57, 14, 24)
    for (const [x, y] of [
      [15, 29],
      [25, 57],
      [9, 75],
    ]) {
      q.poly('#486358', x, y + 3, x + 13, y + 8, x + 4, y + 11)
      for (let i = 0; i < 6; i++)
        q.circle(x + 4 * Math.sin((i * Math.PI) / 3), y + 4 * Math.cos((i * Math.PI) / 3), 3.7, cream)
      q.circle(x, y, 3.6, gold)
    }
  })
  return q.page
}

export function alpinePaint(city?: T.MeshLambertMaterial) {
  const mat = city?.clone() ?? new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.map = null
  const desk = { value: new T.Vector4() }
  const hands = { value: new T.Vector4() }
  const time = { value: 0 }
  const doors = [...Object.values(mountainStops), ...Object.values(villageWindows).map((w) => w.customer)]
  // The closest counter gets the warm pool of a suspended lamp. Farther
  // rooms use their painted window lights and share the same single draw.
  mat.onBeforeCompile = function (shader, renderer) {
    city?.onBeforeCompile.call(this, shader, renderer)
    shader.uniforms.hutLamp = desk
    shader.uniforms.hutHands = hands
    shader.uniforms.hutTime = time
    shader.vertexShader =
      'varying vec3 hutLocal;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nhutLocal=position;')
    shader.fragmentShader =
      'varying vec3 hutLocal; uniform vec4 hutLamp; uniform vec4 hutHands; uniform float hutTime;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #ifdef USE_COLOR_ALPHA
        diffuseColor.rgb*=vColor.rgb;
      #else
        #include <color_fragment>
      #endif`
        )
        .replace(
          '#include <opaque_fragment>',
          `
      #ifdef USE_MAP
        #ifdef USE_COLOR_ALPHA
          outgoingLight += diffuseColor.rgb*vec3(1.,.597,.267)*vColor.a*(.058+1.26*hutLamp.w);
        #endif
        vec2 tilePx=vec2(vMapUv.x,1.-vMapUv.y)*vec2(2048.,1536.);
        if(tilePx.y<576.) {
          outgoingLight += sampledDiffuseColor.rgb * (.077+.48*hutLamp.w);
        } else if(tilePx.x>1792. && tilePx.y<832.) {
          vec2 lightUV=(tilePx-vec2(1920.,704.))*.0078125;
          float veil=max(0.,1.-dot(lightUV,lightUV)*.375);
          outgoingLight += sampledDiffuseColor.rgb * vec3(1.,.79,.52)*(.096+1.41*hutLamp.w)*veil;
        } else if(tilePx.x>1472. && tilePx.x<1632. && tilePx.y>1136. && tilePx.y<1296.) {
          vec2 face = (tilePx-vec2(1552.,1216.))/80.;
          vec2 minute=hutHands.xy*clamp(dot(face,hutHands.xy),-.035,.73);
          vec2 hour=hutHands.zw*clamp(dot(face,hutHands.zw),-.035,.46);
          float ink=min(length(face-minute),length(face-hour)*.69);
          outgoingLight=mix(vec3(.012,.017,.022),outgoingLight,smoothstep(.018,.034+fwidth(ink),ink));
        } else if(tilePx.x>2004. && tilePx.y>1344. && tilePx.y<1388.) {
          vec2 hearth=(tilePx-vec2(2027.,1366.))*.053;
          float drift=hearth.x+.13*sin(hearth.y*5.+hutTime*5.);
          float flame=hearth.y+.19-.72*abs(hearth.x)+.33*sin(drift*11.+hutTime*4.3)+.21*sin(drift*19.-hutTime*7.1);
          outgoingLight=vec3(.034,.009,.003)+vec3(1.23,.092,.008)*smoothstep(-.39,.31,flame)
             +vec3(1.49,.49,.038)*smoothstep(.07,.92,flame);
        }
        vec3 lampVector=(hutLocal-hutLamp.xyz)*vec3(.87,1.16,.85);
        float lampPool=1.-smoothstep(.0,6.45,length(lampVector));
        outgoingLight+=diffuseColor.rgb*vec3(1.,.71,.447)*lampPool*(.21+1.29*hutLamp.w);
      #endif
      #include <opaque_fragment>`
        )
  }
  function update(p: T.Vector3, hour: number, seconds: number) {
    time.value = seconds
    if (!mat.map && typeof document !== 'undefined') {
      mat.map = new T.CanvasTexture(printAtlas())
      mat.map.colorSpace = T.SRGBColorSpace
      mat.map.anisotropy = 4
      mat.alphaTest = 0.42
      mat.needsUpdate = true
    }
    if (city) mat.color.copy(city.color)
    const m = hour * Math.PI * 2,
      h = m / 12
    hands.value.set(Math.sin(m), -Math.cos(m), Math.sin(h), -Math.cos(h))
    const night = 1 - smooth(5.2, 8.15, hour) + smooth(17.65, 20.87, hour)
    let nearest = Infinity
    for (const point of doors) {
      const d = (p.x - point.x) ** 2 + (p.z - point.z) ** 2
      if (d < nearest) {
        nearest = d
        desk.value.set(point.x, 2.473, point.z, night)
      }
    }
    return night
  }
  return { material: mat, update }
}
