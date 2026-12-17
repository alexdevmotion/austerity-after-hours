import { atlasInk } from '../render/ink.ts'
import * as T from 'three'
import { Batch, surface } from './batch.ts'
import { facade, random, type Tile } from './atlas.ts'
import { cord, turn } from './underground-parts.ts'
import type { Point } from '../world.ts'

const quarter = Math.PI / 2
const iron = 0x312c29,
  patina = 0x665d52,
  chalk = 0xb3ada0,
  greyDish = 0x938778,
  blackBox = 0x292a2a
const pane: Tile = [0, 0, 4096, 4096]

// The converted office beside Electrica has two stacked façade quads. Project
// the exact paintBlock(11) glass rectangles back through their packed UVs.
// Rows 0 and 1 of the six-storey texture repeat on the upper two floors.
// Keep brokenWindow's nine blown-out openings untouched, even after power-up.
const ruptures = [[3, 6], [], [4, 5], [7], [4], [1]]
// Rooms are staged from the bottom up. Keep the two-bag silhouette unique
// to the seventh landing mentioned on the radio. -1 leaves a light off.
const residents = [
  [17, -1, 0, 13, -1, 8, 12, 2, -1],
  [7, 9, -1, 14, -1, -1, 3, 16, 15],
  [14, 1, -1, 12, -1, 8, 6, -1, 4],
  [3, -1, 10, 8, -1, -1, -1, 0, 17],
  [-1, 15, 2, -1, -1, 7, 9, 13, 12],
  [13, -1, 8, -1, -1, 0, -1, -1, 7],
  [6, -1, 16, 5, -1, 3, 17, 14, -1],
  [17, 1, 6, -1, -1, 12, -1, 8, 0],
]
export function oborWindows(geometry: T.BufferGeometry) {
  const p = geometry.getAttribute('position'),
    uv = geometry.getAttribute('uv')
  const [tileX, tileY, w, h] = facade(11)
  const windows: {
    bay: number
    floor: number
    u: number
    y: number
    width: number
    height: number
    broken: boolean
  }[] = []
  for (let i = 0; i < p.count; i += 4) {
    if (p.getX(i) !== 187 || p.getX(i + 2) !== 187 || p.getZ(i + 1) > 50 || p.getZ(i) < 50) continue
    const left = uv.getX(i) * 4096 - tileX,
      top = (1 - uv.getY(i + 2)) * 4096 - tileY
    const right = uv.getX(i + 2) * 4096 - tileX,
      bottom = (1 - uv.getY(i)) * 4096 - tileY
    if (Math.abs(left - 2.5) > 0.1 || Math.abs(top - 2.5) > 0.1 || Math.abs(right - w + 2.5) > 0.1) continue
    const dx = (p.getZ(i) - p.getZ(i + 1)) / (right - left)
    const dy = (p.getY(i + 2) - p.getY(i)) / (bottom - top)
    const rows = Math.round(((bottom - top) * 6) / h)
    for (let row = 0; row < rows; row++) {
      const height = ((dy * h) / 6) * 0.82
      const y = p.getY(i + 2) - ((row * h) / 6 + 9 - top) * dy - height / 2
      for (let bay = 0; bay < 9; bay++) {
        const u = 50 - p.getZ(i) + (((bay + 0.5) * w) / 9 - left) * dx
        windows.push({
          bay,
          floor: Math.floor((y - 4) / 3.2),
          u,
          y,
          width: ((dx * w) / 9) * 0.94,
          height,
          broken: ruptures[row].includes(bay),
        })
      }
    }
  }
  return windows
}

// A shared sheet of eighteen rooms. The lower half is a transparent foreground
// for the lamp, plants, people and pets at a different depth from the back wall.
function interiors() {
  const panel = document.createElement('canvas')
  const cell = 192
  panel.width = panel.height = 6 * cell
  const g = atlasInk(panel)
  const rnd = random(841922)
  const charcoal = '#271f23'
  const box = (x: number, y: number, w: number, h: number, c: string) => {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  const ellipse = (x: number, y: number, w: number, h: number, c: string, angle = 0) => {
    g.fillStyle = c
    g.beginPath()
    g.ellipse(x, y, w, h, angle, 0, Math.PI * 2)
    g.fill()
  }
  const poly = (c: string, ...v: number[]) => {
    g.fillStyle = c
    g.beginPath()
    for (let i = 0; i < v.length; i += 2) g.lineTo(v[i], v[i + 1])
    g.closePath()
    g.fill()
  }
  const tile = (i: number) => {
    g.restore()
    g.save()
    g.translate((i % 6) * cell, Math.floor(i / 6) * cell)
    g.beginPath()
    g.rect(0, 0, cell, cell)
    g.clip()
  }
  g.save()
  for (let i = 0; i < 18; i++) {
    tile(i)
    const blue = i % 4 === 2,
      center = 58 + rnd() * 72
    const glow = g.createRadialGradient(center, 53, 8, center, 53, 161)
    glow.addColorStop(0, blue ? '#b1edff' : '#ffe6ad')
    glow.addColorStop(0.52, blue ? '#4f9bdc' : ['#dd7451', '#f4be7c', '#da9162', '#eeab50'][i % 4])
    glow.addColorStop(1, blue ? '#26324b' : '#944228')
    g.fillStyle = glow
    g.fillRect(0, 0, cell, cell)
    for (let j = 0; j < 20; j++) box(j * 10, 8, 1, 160, '#44172219')
    box(0, 0, 192, 9, '#74472980')
    box(0, 10, 192, 2, '#ffffdac8')
    box(0, 164, 192, 28, '#271a1ccc')
    if (i % 3 === 0 && i !== 6 && i !== 15) {
      // A kitchen in the former archive, complete with hanging mugs.
      for (let k = 0; k < 4; k++) {
        box(10 + 45 * k, 25, 42, 49, '#875238')
        box(13 + 45 * k, 28, 36, 43, i % 2 ? '#b08464' : '#67504a')
        box(18 + 45 * k, 57, 3, 9, '#efd59b')
        box(13 + 45 * k, 78, 2, 7, charcoal)
        ellipse(14 + 45 * k, 88, 5, 7, '#78504a')
      }
      box(36, 74, 108, 3, '#fffae7')
      box(0, 127, 192, 48, '#705347')
      for (let k = 0; k < 5; k++) box(3 + 39 * k, 132, 34, 41, '#382728')
      box(0, 124, 192, 5, '#433339')
    } else {
      // Shelving, a framed landscape, books of various heights and a CRT.
      const shelf = i % 2 ? 7 : 129
      box(shelf, 39, 56, 131, '#422832')
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 9; k++) {
          const h = 12 + 15 * rnd()
          box(
            shelf + 4 + k * 5,
            68 + j * 32 - h,
            4,
            h,
            ['#9f563e', '#a58563', '#786356', '#907669'][Math.floor(rnd() * 4)]
          )
        }
      box(75, 41, 43, 33, '#53393c')
      box(79, 45, 35, 25, '#c59f75')
      poly('#90623b', 79, 70, 94, 49, 102, 64, 108, 53, 114, 70)
      box(i % 2 ? 90 : 8, 137, 91, 36, '#65382b')
      if (blue) {
        const x = i % 2 ? 110 : 22
        box(x, 92, 59, 46, charcoal)
        box(x + 5, 96, 44, 35, '#c5fcff')
        for (let l = 0; l < 12; l++) box(x + 6, 96 + 3 * l, 42, 1, '#476ecf96')
        ellipse(x + 54, 101, 2, 2, '#bcac81')
      }
    }
    // Cord and pendant shade.
    const y = 30 + rnd() * 24
    box(center, 0, 2, y, charcoal)
    ellipse(center, y, 20, 20, '#fff0c268')
    if (i % 3 === 1) ellipse(center, y, 12, 11, '#fffdeb')
    else {
      poly(charcoal, center - 5, y - 7, center + 5, y - 7, center + 20, y + 6, center - 19, y + 6)
      ellipse(center, y + 6, 16, 3, '#fffcee')
    }
    tile(i + 18)
    if (i % 2 === 0) {
      g.translate(cell, 0)
      g.scale(-1, 1)
    }
    if (i % 3 === 0 || i === 5 || i === 11) {
      // Profile and the bent foreground arm read through a gauze curtain.
      const x = 66 + (i % 5) * 11,
        y = (i === 6 || i === 9 ? 98 : 62) + (i % 4) * 5
      const coat = i % 3 ? '#3f2a2a' : '#342b31'
      ellipse(x, y, 10, 13, charcoal)
      if (i % 2) ellipse(x - 9, y - 7, 6, 6, charcoal)
      poly(charcoal, x + 8, y - 6, x + 14, y + 3, x + 7, y + 6)
      box(x - 6, y + 5, 12, 16, charcoal)
      poly(coat, x - 17, y + 24, x - 5, y + 15, x + 8, y + 15, x + 17, y + 29, x + 20, 194, x - 22, 194)
      if (i === 6 || i === 9 || i === 3) {
        // A broad newspaper or a folded letter catches the light from behind.
        const w = i === 3 ? 23 : 45
        poly(coat, x + 6, y + 26, x + 16, y + 25, x + 32, y + 50, x + 42, y + 29, x + 46, y + 51, x + 32, y + 62)
        poly('#5a4138', x + 31, y + 4, x + 31 + w, y + 11, x + 25 + w, y + 45, x + 23, y + 38)
        box(x + 34, y + 19, w * 0.66, 3, '#211d1e')
        ellipse(x + 26, y + 32, 5, 7, charcoal)
        continue
      }
      if (i === 12 || i === 15) {
        // A late phone call and a neighbour lifting a cup.
        poly(
          coat,
          x + 8,
          y + 18,
          x + 15,
          y + 16,
          x + 32,
          y + 38,
          x + 13,
          y + 1,
          x + 20,
          y + 4,
          x + 42,
          y + 42,
          x + 30,
          y + 50,
          x + 8,
          y + 33
        )
        ellipse(x + 14, y + 3, 6, 8, charcoal)
        if (i === 15) box(x + 14, y, 16, 11, coat)
        continue
      }
      poly(
        coat,
        x + 8,
        y + 20,
        x + 18,
        y + 28,
        x + 26,
        y + 43,
        x + 44,
        y + 33,
        x + 48,
        y + 40,
        x + 24,
        y + 55,
        x + 8,
        y + 45
      )
      ellipse(x + 48, y + 35, 5, 7, charcoal)
      if (i === 5) {
        for (const [u, v] of [
          [x + 48, y + 35],
          [x - 30, y + 54],
        ]) {
          ellipse(u, v + 12, 7, 14, charcoal)
          box(u - 15, v + 14, 30, 39, charcoal)
        }
        poly(coat, x - 9, y + 19, x - 16, y + 22, x - 34, y + 55, x - 26, y + 58, x - 6, y + 38)
      } else if (i === 0) {
        box(x + 46, y + 34, 3, 21, charcoal)
        box(x + 29, y + 50, 36, 23, charcoal)
        box(x + 22, y + 52, 51, 4, charcoal)
      } else {
        ellipse(x + 49, y + 27, 15, 12, charcoal)
        poly(charcoal, x + 55, y + 20, x + 76, y + 13, x + 58, y + 30)
        box(x + 42, y + 13, 14, 4, charcoal)
      }
    } else if (i % 3 === 1) {
      box(0, 164, 192, 28, charcoal)
      for (let k = i === 7 ? 1 : 0; k < (i === 4 ? 2 : 3); k++) {
        const x = 39 + k * 61,
          y = 154 - (k % 2) * 13
        box(x - 13, y, 26, 17, charcoal)
        const h = 22 + ((i * 7 + k * 11) % 25)
        box(x, y - h, 1.9, h + 1, charcoal)
        for (let j = -2; j <= 2; j++)
          ellipse(x + j * 7, y - h + 7 * Math.abs(j), 3 + ((k + i) % 4), 12 + h / 9, charcoal, j * 0.66)
      }
    } else {
      box(0, 153, 192, 39, charcoal)
      // Sleeping and upright cats on different sills.
      if (i !== 2 && i !== 14) {
        ellipse(85, 148, 19, 10, charcoal)
        ellipse(99, 137, 10, 11, charcoal)
        poly(charcoal, 90, 137, 91, 122, 98, 131, 107, 121, 108, 138)
        ellipse(65, 147, 14, 4, charcoal, 0.45)
      }
      if (i % 2) {
        box(142, 110, 4, 43, charcoal)
        poly(charcoal, 123, 111, 133, 91, 155, 91, 165, 111)
      }
    }
  }
  g.restore()
  const map = new T.CanvasTexture(panel)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function windowMaterial() {
  return new T.ShaderMaterial({
    fog: true,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      atlas: { value: interiors() },
      clock: { value: 0 },
      elapsed: { value: -1 },
      dusk: { value: 0 },
    },
    vertexShader: `
      #include <fog_pars_vertex>
      attribute vec4 room;
      varying vec4 flatData;
      varying vec2 pane;
      varying vec3 ray;
      void main(){
        flatData=room;
        pane=uv;
        ray=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <fog_pars_fragment>
      varying vec4 flatData;
      varying vec2 pane;
      varying vec3 ray;
      uniform sampler2D atlas;
      uniform float clock,elapsed,dusk;
      vec4 sheet(float id,vec2 uv){
        vec2 origin=vec2(mod(id,6.),5.-floor(id/6.));
        return texture2D(atlas,(origin+clamp(uv,.012,.988))/6.);
      }
      vec3 apartment(float id,float seed) {
        vec2 d=clamp(vec2(-ray.z,ray.y)/max(.01,-ray.x),-3.,3.);
        vec2 q=(pane-.5)*.82+.5+d*vec2(.34,.32);
        float tv=1.-step(.5,abs(mod(id,4.)-2.));
        vec3 light=mix(vec3(1.,.51,.231),vec3(.29,.64,.85),tv);
        vec3 wall=sheet(id,q).rgb;
        if(q.y>1.||q.y<0.||q.x>1.||q.x<0.) {
          // A grazing ray meets the nearer wall or ceiling first.
          vec2 entry=abs(step(vec2(0.),d)-(.82*pane+.09))/max(abs(d)*vec2(.34,.32),vec2(.0001));
          float lamp=step(entry.y,entry.x)*step(.0,d.y);
          float depth=clamp(min(entry.x,entry.y),0.,1.);
          vec2 hit=.82*pane+.09+d*vec2(.34,.32)*depth;
          wall=light*mix(.24,.73,lamp)*(.41+.47*depth);
          wall*=.67+.33*smoothstep(.01,.12,depth);
          wall+=light*lamp*1.54*exp(-28.*length(vec2(hit.x-.53,depth-.71)));
        }
        // The moving silhouette sits just behind the glass and stays in
        // front of the furniture as the camera travels along the street.
        vec2 nearUV=pane+d*.058;
        if(mod(id,3.)<.5 || id==5. || id==11.) {
          nearUV.x+=.064*sin(clock*.56+seed*23.);
          nearUV.y+=.008*sin(clock*1.32+seed*17.);
        }
        vec4 front=sheet(id+18.,nearUV);
        vec3 col=mix(wall,front.rgb,front.a);
        float pleat=sin(pane.x*99.+pane.y*2.+seed*21.);
        float bow=sin(pane.y*3.14159);
        float sweep=.012*sin(clock*1.2+seed*16.);
        float curtain=smoothstep(.0,.034,.15+.17*seed-.125*bow-min(pane.x+sweep,pane.x*-.91+.934));
        col=mix(col,col*.44+light*(.15+.077*pleat),curtain);
        if(seed>.66 && pane.y>.75-(seed-.66)*.6) col*=.22+.24*fract(pane.y*42.);
        col*=.71+.29*smoothstep(.0,.083,min(min(pane.x,1.-pane.x),min(pane.y,1.-pane.y)));
        float pulse=sin(clock*6.+seed*31.)*.06+sin(clock*14.)*.026;
        return col*(1.+tv*pulse)*mix(vec3(1.,.62,.49),vec3(.88,1.,1.1),max(tv,seed));
      }
      vec3 lift(float level){
        // The car passes behind a fixed wire cage and stops at level seven.
        float rise=6.*smoothstep(.34,3.,elapsed);
        float x=abs(pane.x-.5);
        float y=pane.y+(level-rise)*1.21;
        vec3 wall=vec3(.1,.155,.137);
        if(x<.39)wall*=.32;
        if(x<.35 && y>.03 && y<.89){
          wall=vec3(.42,.27,.15);
          if(x<.299 && y>.33 && y<.79) wall=vec3(1.38,.84,.346);
          if(x<.009) wall*=.085;
        }
        float bars=step(.876,fract(pane.x*13.));
        if(x<.376 && bars>.5)wall*=.19;
        if(pane.y>.884 && pane.y<.923 && x<.26) wall=vec3(.68,.87,.79);
        return wall;
      }
      void main(){
        // Round interpolated tile IDs before modulo and animated branches.
        float id=floor(flatData.x+.5), age=elapsed-flatData.y;
        float seed=flatData.w;
        float lit=smoothstep(.0,.105,age)*flatData.z;
        if(seed<.22 && age>.118 && age<.19) lit*=.17;
        vec3 color;
        if(id<0.) {
          color=vec3(.063,.048,.045)+vec3(2.07,1.19,.47)*lit;
        }else{
          vec3 sky=mix(vec3(.067,.098,.116),vec3(.017,.027,.059),dusk);
          vec3 dark=sky*(.19+.83*(1.-pane.y))*(.53+.47*seed);
          vec3 room=id>=18.?lift(id-18.):apartment(id,seed);
          color=dark+room*(.031-.023*dusk+lit*1.34);
        }
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
}

function balcony(g: Batch, x: number, y: number, n: number) {
  g.surface = surface.render
  g.box(x, y + 0.207, 0.598, 4.52, 0.194, 1.194, n % 3 ? 0x9c9084 : 0x735f58, true)
  g.surface = surface.metal
  g.box(x, y + 1.255, 1.155, 4.47, 0.057, 0.063, patina)
  g.box(x, y + 0.411, 1.155, 4.47, 0.04, 0.05, iron)
  for (const s of [-1, 1]) {
    g.box(x + s * 2.206, y + 1.255, 0.61, 0.056, 0.059, 1.156, patina)
    g.box(x + s * 2.206, y + 0.769, 1.155, 0.066, 0.991, 0.062, iron)
    for (let i = 0; i < 4; i++) g.box(x + s * 2.206, y + 0.764, 0.19 + i * 0.211, 0.028, 0.964, 0.028, iron)
  }
  for (let i = -9; i <= 9; i++) g.box(x + i * 0.223, y + 0.774, 1.155, 0.033, 0.951, 0.033, iron)
  if (n % 3 === 0) g.box(x, y + 0.735, 1.126, 4.31, 0.792, 0.027, n % 2 ? 0x466469 : 0x944737)
  if (n % 4 === 0) {
    // A dish on its rusted corner bracket.
    g.box(x - 1.866, y + 1.073, 1.223, 0.049, 0.79, 0.048, iron)
    turn(
      g,
      x - 1.866,
      y + 1.65,
      1.229,
      'z',
      0xbbb5a4,
      [
        [0, 0],
        [0.17, 0.04],
        [0.382, 0.102],
        [0.384, 0.119],
      ],
      14
    )
    g.strut([x - 1.866, y + 1.31, 1.315], [x - 1.866, y + 1.609, 1.557], 0.021, iron)
    g.box(x - 1.866, y + 1.609, 1.557, 0.067, 0.067, 0.103, greyDish)
  } else if (n % 4 === 2 || n % 5 === 1) {
    const shirts = [0x963c2b, 0x547381, 0xe3dbc6, 0xada482]
    cord(g, [x - 2.157, y + 1.438, 1.083], [x + 2.157, y + 1.438, 1.083], 0.136, 0.01, iron)
    for (let i = 0; i < 4; i++) {
      const u = x - 1.495 + i * 0.889
      const top = y + 1.313 + 0.025 * (u - x) ** 2
      const length = (i + n) % 2 ? 0.822 : 1.034
      g.surface = surface.fabric
      g.panel(u, top - length / 2, 1.202, 0.647, length, undefined, shirts[(n + i) % 4])
      g.surface = surface.canvas
      for (const s of [-1, 1]) g.box(u + 0.21 * s, top, 1.217, 0.035, 0.092, 0.044, chalk)
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const u = x + 1.52 - 0.522 * i
      g.surface = surface.canvas
      turn(
        g,
        u,
        y + 0.291,
        0.758,
        'y',
        0x98432e,
        [
          [0.163, 0],
          [0.218, 0.348],
          [0.231, 0.372],
          [0.221, 0.387],
          [0, 0.387],
        ],
        8
      )
      for (let j = -2; j <= 2; j++)
        g.strut([u, y + 0.66, 0.758], [u + 0.18 * j, y + 1.47 - 0.213 * Math.abs(j), 0.731], 0.064, 0x426141)
    }
  }
}

function masonry(g: Batch, windows: ReturnType<typeof oborWindows>) {
  g.frame(187, 50, quarter)
  for (const { bay, floor, u, y, width, height, broken } of windows) {
    if (bay === 0) {
      g.surface = surface.render
      g.box(0, 4.056 + 3.2 * floor, 0.149, 21.443, 0.261, 0.306, 0x88877b, true)
      g.surface = surface.metal
      g.box(0, y + height / 2 - 0.441, 0.115, 21.162, 0.053, 0.088, patina)
    }
    if (floor === 0) {
      g.surface = surface.render
      const x = u + width / 2 + 0.065
      if (bay < 8) g.box(x, 16.801, 0.101, bay === 4 ? 0.334 : 0.094, 25.515, 0.2, bay === 4 ? 0x91887a : 0x665e58)
    }
    if (!broken) {
      g.surface = surface.canvas
      g.box(u, y - height / 2 - 0.012, 0.116, width + 0.109, 0.076, 0.212, 0x888274, true)
      if (bay !== 4 && (bay + floor * 2) % 4 !== 2)
        g.box(u + (bay % 2 ? 0.336 : -0.337), y, 0.096, 0.043, height, 0.072, 0x524e48)
    }
    if (bay === 1 || bay === 7) {
      balcony(g, u + (bay === 1 ? -1 : 1) * width * 0.529, 4 + 3.2 * floor, floor + (bay === 1 ? 2 : 7))
    }
    if (bay === 4) {
      // The old caged lift now shares a riser with the emergency supply.
      const rail = u + width / 2 + 0.06
      g.surface = surface.metal
      for (const s of [-1, 1]) g.box(rail + s * 0.099, y - 0.096, 0.241, 0.043, 3.257, 0.05, iron)
      g.box(rail, y - 0.491, 0.246, 0.313, 0.39, 0.087, blackBox)
      if (!broken) for (const s of [-1, 1]) g.box(u + s * width * 0.379, y, 0.112, 0.066, height, 0.089, patina)
    }
  }
  for (const x of [-7.12, 0, 7.12]) {
    g.surface = surface.metal
    g.box(x, 3.858, 0.443, 2.77, 0.122, 0.153, 0x62584f, true)
  }
}

export function obor(scene: T.Scene) {
  const block = scene.getObjectByName('Block 150 / 50')
  if (!(block instanceof T.Mesh)) return { update() {} }
  const windows = oborWindows(block.geometry)
  // Avoid attaching free-standing balconies if the map layout is regenerated.
  if (windows.length !== 72 || windows.some((w) => w.floor < 0 || w.floor >= residents.length))
    return { update() {} }
  const group = new T.Group()
  group.name = 'Obor · scara B'
  scene.add(group)
  const shell = new Batch()
  masonry(shell, windows)
  shell.emit(group, block.material, 'Balcoane')
  const panes = new Batch().frame(187, 50, quarter)
  const data: number[] = []
  const rnd = random(195955)
  const add = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    id: number,
    delay: number,
    strength: number,
    seed: number
  ) => {
    panes.panel(x, y, z, w, h, pane)
    for (let i = 0; i < 4; i++) data.push(id, delay, strength, seed)
  }
  for (const { bay, floor, u, y, width, height, broken } of windows) {
    const delay = 0.08 + floor * 0.35
    if (bay === 4) {
      add(u + width / 2 + 0.06, y - 0.49, 0.297, 0.186, 0.181, -1, delay, 0.41, 0.5)
    }
    if (broken) continue
    const id = bay === 4 ? 18 + floor : residents[floor][bay]
    const strength = id >= 0 ? 0.625 + 0.647 * rnd() : 0
    add(
      u,
      y,
      0.031,
      width - 0.036,
      height - 0.032,
      id >= 0 ? id : 8,
      delay + Math.abs(4 - bay) * 0.053 + rnd() * 0.195,
      strength,
      rnd()
    )
  }
  for (const x of [-7.12, 0, 7.12]) add(x, 3.862, 0.527, 2.52, 0.053, -1, 0.056, 0.85, 0.53)
  const material = windowMaterial()
  const mesh = panes.emit(group, material, 'Apartamente')
  mesh.geometry.setAttribute('room', new T.Float32BufferAttribute(data, 4))
  const { clock, elapsed, dusk } = material.uniforms
  let previous: boolean | undefined
  let since = -20
  return {
    update(time: number, player: Point, powered: boolean, night: number) {
      if (powered !== previous || time < clock.value) {
        since = powered && previous === false && time >= clock.value ? time : time - 20
        previous = powered
      }
      group.visible = (player.x - 187) ** 2 + (player.z - 50) ** 2 < 154 ** 2
      clock.value = time
      elapsed.value = powered ? time - since : -1
      dusk.value = night
    },
  }
}
