import * as T from 'three'
import { type Craft, type Update } from './craft.ts'
import type { Simulation } from '../../simulation.ts'
import { programme } from '../../life/home.ts'

type Ink = CanvasRenderingContext2D
const paper = '#e3e3e3',
  dark = '#202020',
  half = '#878787'
const tau = 2 * Math.PI
function ellipse(c: Ink, x: number, y: number, w: number, h: number, fill?: string) {
  c.beginPath()
  c.ellipse(x, y, Math.abs(w), Math.abs(h), 0, 0, tau)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  } else c.stroke()
}
function rule(c: Ink, x: number, y: number, w: number, h: number, fill = paper) {
  c.fillStyle = fill
  c.fillRect(x, y, w, h)
}
function type(c: Ink, text: string, x: number, y: number, size: number, width = 512, ink = paper, bold = true) {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = ink
  c.font = (bold ? '800 ' : '500 ') + size + 'px Arial, sans-serif'
  c.fillText(text, x, y, width)
}
function triangle(c: Ink, x: number, y: number, w: number, h: number, fill: string) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(x + w, y)
  c.lineTo(x + w, y - h)
  c.closePath()
  c.fillStyle = fill
  c.fill()
}

function news(c: Ink, time: number) {
  c.strokeStyle = paper
  c.lineWidth = 3.1
  c.save()
  c.translate(320, 196)
  c.rotate(-0.329)
  for (let j = 0; j < 7; j++) {
    const t = -0.77 + 0.259 * j
    const radius = 144 * Math.sqrt(1 - t * t)
    ellipse(c, 0, 144 * t, radius, 13 * (1 - Math.abs(t)))
  }
  for (let i = 0; i < 7; i++) ellipse(c, 0, 0, 144 * Math.sin((i * Math.PI) / 7 + time * 0.27), 144)
  c.lineWidth = 6
  ellipse(c, 0, 0, 144, 144)
  c.restore()
  rule(c, 29, 206, 582, 78, dark)
  rule(c, 29, 211, 582, 3)
  rule(c, 29, 278, 582, 3)
  type(c, 'TELEJURNAL', 320, 246, 61, 526)
  type(c, 'B U C U R E Ș T I', 320, 378, 23)
}

function works(c: Ink, time: number, night: boolean, shifts: number) {
  const offset = night ? 172 : 0
  for (let j = 0; j < 3; j++) {
    const x = 111 + 48 * j + offset
    const y = 83 + 24 * (j % 2)
    rule(c, x, y, 25, 218, half)
    for (let i = 0; i < 5; i++) rule(c, x, y + 34 * i, 25, 15, paper)
    for (let i = 0; i < 18; i++) {
      const a = (i / 18 + time * 0.083) % 1
      ellipse(
        c,
        x + 12 + 142 * a,
        y - 11 - 55 * a + 5 * Math.sin(10 * a),
        7 + 25 * a,
        9 + 16 * a,
        'rgba(200,200,200,' + (0.17 - 0.17 * a) + ')'
      )
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = i * 82 - 11
    triangle(c, x, 222, 82, 47, '#9b9b9b')
    rule(c, x, 221, 81, 99, '#757575')
    for (let j = 0; j < 4; j++) rule(c, x + 7 + 17 * j, 241, 13, 48, (i + j) % 3 ? '#ececec' : '#373737')
  }
  rule(c, 0, 318, 640, 8)
  for (let i = 0; i < 4; i++) {
    const x = ((i * 181 + time * 49) % 862) - 197
    rule(c, x, 293, 151, 35, dark)
    rule(c, x, 290, 151, 5, paper)
    for (const n of [24, 119]) {
      ellipse(c, x + n, 328, 14, 14, dark)
      ellipse(c, x + n, 328, 6, 6, half)
    }
  }
  type(c, night ? 'SCHIMBUL DE NOAPTE' : 'UZINA 23 AUGUST', 320, 378, 36)
  type(
    c,
    night ? 'Reportaj de pe platformă' : shifts ? 'Schimburi încheiate   •   ' + shifts : 'Planul lunii decembrie',
    320,
    418,
    23,
    460,
    paper,
    false
  )
}
function power(c: Ink, time: number) {
  for (let j = 0; j < 3; j++) {
    const x = 68 + 172 * j,
      y = 137 - (j % 2) * 77
    rule(c, x, y, 155, 211 + (j % 2) * 77, '#757575')
    rule(c, x - 4, y - 8, 161, 10, paper)
    for (let k = 0; k < 6 + (j % 2) * 3; k++)
      for (let m = 0; m < 4; m++) {
        const off = (m * 13 + 3 * k + 6 * j + Math.floor(time * 0.8)) % 7
        rule(c, x + 14 + 35 * m, y + 15 + 31 * k, 19, 17, off > 2 ? dark : paper)
        rule(c, x + 19 + 35 * m, y + 15 + 31 * k, 2, 17, '#414141')
      }
  }
  rule(c, 39, 349, 562, 4)
  type(c, 'ECONOMII DE ENERGIE', 320, 390, 37)
  type(c, 'Din cartierele Capitalei', 320, 425, 20, 338, paper, false)
}
function forecast(c: Ink, time: number) {
  c.save()
  c.translate(87, 87)
  c.beginPath()
  for (const [x, y] of [
    [11, 144],
    [52, 88],
    [66, 51],
    [97, 22],
    [131, 30],
    [153, 16],
    [200, 31],
    [228, 24],
    [243, 34],
    [288, 14],
    [308, 5],
    [346, 46],
    [355, 76],
    [385, 107],
    [395, 169],
    [437, 156],
    [460, 174],
    [427, 200],
    [413, 249],
    [382, 243],
    [352, 231],
    [317, 253],
    [283, 254],
    [262, 271],
    [195, 255],
    [151, 263],
    [121, 249],
    [132, 222],
    [110, 197],
    [85, 209],
    [60, 180],
    [41, 189],
    [28, 156],
  ])
    c.lineTo(x, y)
  c.closePath()
  c.fillStyle = half
  c.fill()
  c.lineWidth = 3
  c.strokeStyle = paper
  c.stroke()
  for (const [x, y, t] of [
    [81, 133, -1],
    [177, 81, -3],
    [298, 55, -4],
    [275, 153, -2],
    [317, 210, 1],
    [402, 204, 3],
  ]) {
    ellipse(c, x, y - 13, 17, 9, paper)
    ellipse(c, x + 8, y - 18, 11, 11, paper)
    for (let j = 0; j < 3; j++) ellipse(c, x + (j - 1) * 11, y + ((time * 18 + j * 3) % 11) - 3, 2, 2, paper)
    type(c, t + '°', x, y + 21, 23, 53, dark)
  }
  c.restore()
  type(c, 'BULETIN METEO', 320, 49, 34)
  type(c, 'Ninsori slabe în sudul țării', 320, 417, 24)
}
function clock(c: Ink, hour: number) {
  c.save()
  c.translate(320, 198)
  c.strokeStyle = paper
  c.lineWidth = 4
  ellipse(c, 0, 0, 146, 146)
  for (let i = 0; i < 60; i++) {
    rule(c, i % 5 ? -1 : -3, -138, i % 5 ? 2 : 6, i % 5 ? 7 : 19)
    c.rotate(tau / 60)
  }
  for (const [t, h, r] of [
    [hour / 12, 82, 9],
    [hour, 114, 5],
    [hour * 60, 124, 2],
  ]) {
    c.save()
    c.rotate(tau * t)
    rule(c, -r * 0.5, -h, r, h + 17)
    c.restore()
  }
  ellipse(c, 0, 0, 9, 9, paper)
  c.restore()
  type(c, 'NOAPTE BUNĂ', 320, 390, 35)
}

function frame(c: Ink, g: Simulation, time: number) {
  const home = g.life.home
  const i = home.segment
  rule(c, 0, 0, 640, 480, dark)
  if (i < 0) {
    for (let j = 0; j < 9; j++) rule(c, 32 + 64 * j, 30, 64, 418, 'hsl(0 0% ' + (87 - j * 9) + '%)')
    rule(c, 120, 186, 400, 104, dark)
    type(c, 'PROGRAMUL  1', 320, 220, 35)
    type(c, '19.00 – 22.00', 320, 265, 24)
    return
  }
  if (i === 0) news(c, time)
  else if (i === 1 || i === 3) works(c, time, i === 3, g.pocket.book.shifts)
  else if (i === 2) power(c, time)
  else if (i === 4) forecast(c, time)
  else clock(c, g.life.hour)
  if (i !== 4) type(c, 'T V', 540, 60, 24, 71)
  rule(c, 58, 443, 524, 1, half)
  type(c, g.life.clockText, 92, 424, 19, 104)
}

/** The tube is a bowed surface in the bookcase. Tuning alters horizontal
 * sync and the sound together. The printed image only changes at 12 Hz. */
/** The picture on the air, for every other set in the flat. */
export const onAir: { picture?: T.Texture } = {}

export function programmeSet(g: Craft): Update {
  const c = document.createElement('canvas').getContext('2d')!
  c.canvas.width = 640
  c.canvas.height = 480
  const picture = new T.CanvasTexture(c.canvas)
  picture.colorSpace = T.SRGBColorSpace
  picture.minFilter = T.LinearFilter
  picture.generateMipmaps = false
  onAir.picture = picture
  const geometry = new T.PlaneGeometry(0.868, 0.651, 32, 24)
  const p = geometry.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.034 - 0.051 * (p.getX(i) ** 2 + p.getY(i) ** 2))
  const uniforms = { image: { value: picture }, time: { value: 0 }, gain: { value: 0 }, feedPower: { value: 0 } }
  const screen = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
      varying vec2 q;
      void main(){
        q=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
      fragmentShader: `
      varying vec2 q;
      uniform sampler2D image;
      uniform float time,gain,feedPower;
      float hash(vec2 p){
        vec3 u=fract(vec3(p.xyx)*.1031);
        u+=dot(u,u.yzx+33.33);
        return fract((u.x+u.y)*u.z);
      }
      void main(){
        vec2 st=q*2.-1.;
        float edge=pow(abs(st.x),8.)+pow(abs(st.y),8.);
        if(edge>1.04) discard;
        vec2 pt=st*(.965+.029*dot(st,st))*.5+.5;
        float y=floor(pt.y*322.);
        float t=floor(time*22.);
        float a=hash(vec2(y,t))-.5;
        float noise=hash(floor(pt*vec2(520.,324.))+t*.181);
        float envelope=exp(-19.*abs(pt.y-fract(time*.35)));
        pt.x+=a*(.001+.082*(1.-gain))+.118*envelope*(1.-gain);
        vec3 video=texture2D(image,clamp(pt,0.,1.)).rgb;
        float scan=.91+.09*sin(pt.y*1613.)*(1.-smoothstep(.001,.0035,fwidth(pt.y)));
        float signal=video.r*(.81+.19*gain)*scan*1.63;
        float level=mix((.007+noise*.32)*(.88+.21*a),signal,.065+.908*gain);
        level*=1.-.094*envelope;
        vec3 glass=vec3(.013,.021,.022)+vec3(.022,.031,.033)*smoothstep(.21,.98,q.y)*(1.-q.x*.63);
        vec3 rgb=mix(glass,vec3(.873,1.,.992)*level,feedPower);
        rgb*=(1.-.34*edge);
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }
    `,
    })
  )
  screen.name = 'Alb-negru · ' + programme[0]
  screen.position.set(11.925, 1.228, -26.91)
  g.local.add(screen)
  let last = -1,
    segment = -2
  return (sim) => {
    const l = sim.life,
      h = l.home
    const now = sim.time + l.panelTime
    const on = h.power && !h.blackout
    uniforms.feedPower.value = +on
    uniforms.time.value = now
    uniforms.gain.value = h.live ? h.signal : 0.27
    if (!on || !h.flat) return
    if (Math.abs(now - last) > 0.081 || h.segment !== segment) {
      frame(c, sim, now)
      picture.needsUpdate = true
      last = now
      segment = h.segment
    }
  }
}
