import * as T from 'three'
import { sectorPoint } from '../../outer-capital.ts'
import { foliage, random, type Tile } from '../atlas.ts'
import { Batch, type Vec } from '../batch.ts'
import type { District } from '../beltway.ts'
import { turned } from '../estuary.ts'
import { airShader } from '../../render/air.ts'

// The opposite bank sits beyond the last recoverable car position. Its
// streets can only be seen across the water. Use a single wall per face,
// with the number of window bays and floors in its usual atlas rectangle.
const stone = [0xc0ad95, 0xadada1, 0x899e9a, 0xb88569, 0xb8a282, 0xaaa19b]
const slate = 0x4e5056
const tile = (style: number, bays: number, n: number): Tile => [
  (style + 2) * 512,
  4091 - 16 * n,
  bays * 16 + 5,
  n * 16 + 5,
]
const visibility = 536
const span = 352

function plot(g: Batch, side: number, u: number, d: number, angle = 0) {
  const { x, z } = sectorPoint(side, u, d)
  g.frame(x, z, (side * Math.PI) / 2 + angle)
}

// Keep the trees, retaining bank and housing in the same haze. From a
// rooftop the four water edges need to meet the buildings at their feet.
function bank(g: Batch, side: number, start: number) {
  const rand = random(567 + side * 1957 + start)
  const edge = (u: number) => 1320 + 5.7 * Math.sin(0.039 * u + side * 2.7) + 4.9 * Math.cos(0.018 * u)
  const crest = (u: number) => 2.39 + 0.72 * Math.sin(0.056 * u + side) + 0.44 * Math.sin(0.18 * u)
  g.frame(0, 0, (side * Math.PI) / 2)
  for (let i = 0; i < 32; i++) {
    const a = start + (i * span) / 32,
      b = a + span / 32
    g.quad(
      [a, -0.25, -edge(a)],
      [b, -0.25, -edge(b)],
      [b, crest(b), -edge(b) - 5],
      [a, crest(a), -edge(a) - 5],
      0x605a47
    )
    g.quad([a, crest(a), -edge(a) - 5], [b, crest(b), -edge(b) - 5], [b, 2.1, -1338], [a, 2.1, -1338], 0x59593b)
  }
  for (const [near, far, tint] of [
    [1338, 1343, 0x73706a],
    [1343, 1384, 0x53523d],
    [1384, 1390, 0x807b72],
    [1390, 1460, 0x535442],
  ]) {
    g.quad([start, 2.1, -near], [start + span, 2.1, -near], [start + span, 2.1, -far], [start, 2.1, -far], tint)
  }
  for (let i = 0; i < 86; i++) {
    const u = start + rand() * span
    const back = rand() > 0.77
    const d = back ? 1377 + 5 * rand() : edge(u) + 7 + 5 * rand()
    const h = 3 + rand() * 10
    const shape = foliage(+(i % 3 === 0))
    const col = rand() > 0.55 ? 0x9c9053 : 0x5e6944
    plot(g, side, u, d, 0.83 * (rand() - 0.5))
    g.panel(0, h * 0.53 + 1.93, 0, h * 0.8, h, shape, col)
    g.panel(0, h * 0.29 + 1.44, 0.02, 0.082 + 0.021 * h, h * 0.64, undefined, 0x2d2726)
  }
}

function flats(g: Batch, w: number, n: number, style: number, tint: number, aerial: boolean) {
  const h = 3.08 * n,
    l = w * 0.5,
    r = style === 2 ? 9 : 7.3
  const windows = tile(style, Math.round(w / (style === 2 ? 2.45 : 3.37)), n)
  const end = tile(0, 4, n)
  g.quad([-l, 0, r], [l, 0, r], [l, h, r], [-l, h, r], tint, windows, 0.74)
  g.quad([l, 0, -r], [-l, 0, -r], [-l, h, -r], [l, h, -r], tint, windows, 0.47)
  for (const s of [-1, 1]) {
    const x = s * l
    g.quad([x, 0, r], [x, 0, -r], [x, h, -r], [x, h, r], tint, end, s < 0 ? 0.52 : 0.32)
  }
  g.box(0, h + 0.27, 0, w + 0.88, 0.57, r * 2 + 0.73, slate)
  const axis = l * (style === 1 ? 0.38 : -0.48)
  if (n > 5) {
    g.box(axis, h + 1.68, 0, 6.11, 2.52, 6.78, 0x796f63)
    if (style === 1 || style === 2) {
      // Protruding stair tower and a slit of frosted glass.
      g.box(axis, h * 0.5 + 1, r + 0.55, 3.98, h + 2, 1.93, 0x8e6959)
      g.panel(axis, h * 0.5, r + 1.71, 1.58, h, tile(2, 1, n), 0x6a7e83)
    }
  }
  if (aerial) {
    const y = h + (n > 5 ? 2.83 : 0.56)
    g.box(axis, y + 2.35, 0, 0.26, 4.7, 0.26, 0x413b3e)
    g.strut([axis - 1.92, y + 4.41, 0], [axis + 1.92, y + 4.41, 0], 0.118, slate)
    g.strut([axis, y + 3.46, 0], [axis + 2.8, h + 0.45, 0], 0.078, slate)
  }
}

// The walls made by turned() are chords, so set the clerestory openings
// in the middle of those faces. Float 20 cm clear of the wall to avoid
// depth ties in the final 100 m of the camera frustum.
function clerestory(g: Batch, x: number, r: number, n: number, sill: number, head: number, w: number, step = 1) {
  const inset = r * Math.cos(Math.PI / n) + 0.2
  for (let i = 0; i < n; i += step) {
    const a = ((i + 0.5) * 2 * Math.PI) / n,
      c = Math.cos(a),
      s = Math.sin(a)
    const p = (u: number, y: number): Vec => [x + inset * c - u * s, y, inset * s + u * c]
    const shoulder = head - w * 0.87
    g.quad(p(-w, sill), p(w, sill), p(w, shoulder), p(-w, shoulder), 0x3e3332)
    g.quad(p(-w, shoulder), p(w, shoulder), p(w * 0.43, head), p(-w * 0.43, head), 0x3e3332)
  }
}

// A stepped cornice, brick shaft and glazed watch room recall the
// Foișorul de Foc. The lookout is framed by the gap east of the hotel.
function lookout(g: Batch) {
  const brick = 0xa8583c,
    coping = 0xc69870,
    metal = 0x465059
  turned(
    g,
    0,
    0,
    [
      [0, 6.43],
      [4.5, 6.43],
      [5.3, 5.83, coping],
      [28.6, 5.37],
      [30.4, 6.31, coping],
      [31.2, 6.49],
      [36.9, 6.48],
      [37.86, 7.28, coping],
      [38.44, 7.28],
      [38.53, 5.74, coping],
      [41.23, 5.73, 0x35434a],
      [41.38, 6.65, metal],
      [43.94, 2.17, metal],
      [44.1, 0.35, metal],
    ],
    brick,
    12
  )
  for (let i = 0; i < 12; i++) {
    const a = (2 * Math.PI * i) / 12,
      x = Math.sin(a),
      z = Math.cos(a)
    g.box(x * 5.77, 39.9, z * 5.77, 0.44, 2.78, 0.44, coping)
    g.box(x * 6.54, 34.19, z * 6.54, 0.48, 5.34, 0.48, coping)
  }
  for (let y = 8.1; y < 26; y += 5.82) {
    clerestory(g, 0, 5.83 - (0.46 * (y - 5.3)) / 23.3, 12, y, y + 2.32, 0.56, 2)
  }
  clerestory(g, 0, 6.49, 12, 31.87, 36.16, 0.87)
  turned(
    g,
    0,
    0,
    [
      [38.96, 7.23],
      [39.18, 7.23],
    ],
    metal,
    12
  )
  g.box(0, 45.35, 0, 0.31, 2.76, 0.31, metal)
}

function church(g: Batch) {
  const eaves = 0xb29677
  g.box(0, 7, 0, 36, 14, 12, eaves)
  g.box(0, 13.43, 0, 36.5, 0.4, 12.68, 0x765741)
  for (let i = -4; i <= 4; i++) {
    const x = i * 3.82
    g.panel(x, 8.4, 6.2, 1.31, 5.4, undefined, 0x453636)
    g.quad(
      [x - 0.655, 11.1, 6.2],
      [x + 0.655, 11.1, 6.2],
      [x + 0.38, 11.74, 6.2],
      [x - 0.38, 11.74, 6.2],
      0x453636
    )
    g.box(x + 1.91, 8.03, 6, 0.45, 10.43, 0.68, 0xceb08d)
  }
  for (const s of [-1, 1]) {
    const z = s * 6.49
    g.quad([-18.3, 13.85, z], [18.3, 13.85, z], [18.3, 18.3, 0], [-18.3, 18.3, 0], slate)
  }
  for (const x of [-12, 0, 12]) {
    const h = x ? 22.2 : 28.1,
      r = x ? 2.71 : 4.56
    turned(
      g,
      x,
      0,
      [
        [14, r],
        [h, r],
        [h + 0.68, r * 1.17],
        [h + 1.22, r * 1.22, slate],
        [h + 0.77 * r, r * 0.88, slate],
        [h + 1.48 * r, r * 0.15, slate],
      ],
      eaves,
      8
    )
    clerestory(g, x, r, 8, 18.1, h - 0.47, r * 0.218)
    const y = h + 1.44 * r
    g.box(x, y + 1.64, 0, 0.31, 3.41, 0.31, slate)
    g.box(x, y + 2.3, 0, 1.9, 0.29, 0.29, slate)
  }
}

function works(g: Batch) {
  const clay = 0x93553e,
    smoke = 0x5d5552
  g.box(0, 6, 0, 85, 12, 23, 0x7d695b)
  for (let i = -4; i <= 4; i++) {
    const x = i * 9
    g.quad([x - 4.5, 11, 11.58], [x + 4.5, 11, 11.58], [x + 4.5, 16.3, 11.58], [x - 4.5, 11.6, 11.58], smoke)
    g.quad([x - 4.5, 11.6, 11.58], [x + 4.5, 16.3, 11.58], [x + 4.5, 16.3, -11.58], [x - 4.5, 11.6, -11.58], slate)
    g.panel(x, 7.23, 11.57, 8.5, 6.4, tile(2, 4, 2), 0x948677)
  }
  for (const [x, h] of [
    [-32, 49],
    [-14, 58],
    [27, 71],
  ]) {
    const top = h - 23
    g.panel(x, h + 0.78, -4.13, 0.91, 0.86, tile(3, 1, 1), 0xff3e23)
    turned(
      g,
      x,
      -6,
      [
        [10, 3.64],
        [top, 2.34],
        [top + 5.9, 2.21, 0xc0b29f],
        [top + 11, 2.08],
        [top + 16.9, 1.95, 0xc0b29f],
        [h, 1.86],
        [h + 0.56, 2.02, smoke],
      ],
      clay,
      7
    )
  }
}

function aerialTower(g: Batch) {
  const concrete = 0x93918a,
    steel = 0x4a4741
  flats(g, 39, 12, 2, 0xa9ada5, false)
  g.panel(0, 85.5, 0, 1.11, 1.14, tile(3, 1, 1), 0xff3621)
  g.box(0, 38.09, 0, 40.5, 1.1, 19.5, concrete)
  g.box(0, 40.12, -1, 18, 3.12, 12, steel)
  for (const s of [-1, 1]) {
    g.strut([s * 2.35, 41, 0], [s * 0.43, 65, 0], 0.278, steel)
    for (let i = 0; i < 6; i++)
      g.strut([s * (2.35 - i * 0.32), 41 + i * 4, 0], [-s * (2.03 - i * 0.32), 45 + i * 4, 0], 0.11, steel)
  }
  for (let i = 0; i < 6; i++) {
    g.box(0, 66.4 + i * 3.4, 0, 0.75, 3.4, 0.75, i % 2 ? 0xa94436 : 0xc2b098)
    if (i < 2) g.box(0, 46 + 8 * i, 0, 8 - 1.45 * i, 0.74, 6.2, concrete)
  }
}

function ensemble(g: Batch, side: number, start: number) {
  bank(g, side, start)
  const rand = random(19670419 + side * 1447 + start)
  const village = side === 2 && start < 0
  const reserved = (u: number) =>
    side === 3
      ? Math.abs(u - 12) < 33
      : side === 1
        ? Math.abs(u + 62) < 42
        : side === 2
          ? Math.abs(u - 231) < 65
          : Math.abs(u - 206) < 46
  // The farther row alternates slabs and pairs of point blocks. Leave
  // sky at the centre of the northern axis behind Casa Scînteii.
  for (const rear of [true, false]) {
    let u = start + 7
    while (u < start + span - 17) {
      const tower = rear && rand() < 0.48
      const w = tower ? 19.76 : 24 + rand() * 35
      const centre = u + w * 0.5
      const angle = (rand() - 0.5) * 0.81
      const n = village
        ? 3 + Math.floor(rand() * 3)
        : tower
          ? 11 + Math.floor(rand() * 4)
          : (rear ? 8 : 4) + Math.floor(rand() * 5)
      const tint = stone[Math.floor(rand() * stone.length)]
      const depth = (rear ? 1411 : 1358) + rand() * 13
      const style = tower ? 1 : Math.floor(rand() * 3)
      if (!reserved(centre) && !(side === 0 && Math.abs(centre) < 45) && rand() > (village ? 0.47 : 0.09)) {
        plot(g, side, centre, depth, angle)
        flats(g, w, n, style, tint, rand() < 0.47)
        if (tower && centre + 36 < start + span && !reserved(centre + 36) && rand() < 0.73) {
          plot(g, side, centre + 36, depth - 9, angle)
          flats(g, w, n, style, tint, false)
          u += 36
        }
      }
      u += w + 9 + rand() * 18
    }
  }
  const focal = [206, -62, 231, 12][side]
  if (focal >= start && focal < start + span) {
    plot(g, side, focal, 1356, [0.15, -0.39, 0.12, 0][side])
    const accent = [aerialTower, church, works, lookout][side]
    accent(g)
  }
}

function skylineMaterial() {
  const light = { value: 0 }
  const trees = { value: null as T.Texture | null }
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    // These meshes draw after the sky. A soft fade on the outermost
    // buildings avoids a hard cut at the 550 m camera plane.
    blending: T.CustomBlending,
    blendSrc: T.SrcAlphaFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    blendSrcAlpha: T.OneFactor,
    blendDstAlpha: T.OneMinusSrcAlphaFactor,
    uniforms: { night: light, trees },
    vertexShader: `
      varying vec3 paint;
      varying vec3 block;
      varying vec3 detail;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        paint=color;
        block=position;
        float style=floor(uv.x*8.);
        // The first two 512-pixel strips refer to real foliage in
        // the city atlas. Strips 2–4 encode a procedural facade.
        detail=vec3(style<2.?uv:(uv*4096.-vec2(style*512.,0.)-2.5)/16.,style-2.);
      }`,
    fragmentShader: `
      ${airShader}
      uniform sampler2D trees;
      uniform float night;
      varying vec3 paint;
      varying vec3 block;
      varying vec3 detail;
      void main(){
        float d=distance(cameraPosition,block);
        float relief=smoothstep(1.,23.,block.y);
        float haze=smoothstep(78.,506.,d);
        vec3 face=paint*mix(vec3(.87,.86,.9),vec3(.132,.156,.22),night);
        if(detail.z<-.5){
          vec4 leaf=texture2D(trees,detail.xy);
          if(leaf.a<.42) discard;
          face*=leaf.rgb;
        }else if(detail.z<2.5){
          vec2 uv=detail.xy;
          vec2 aa=clamp(.53*fwidth(uv),.013,.42);
          vec2 cell=abs(fract(uv)-.5);
          vec2 extent=detail.z<.5?vec2(.269,.274):detail.z<1.5?vec2(.421,.338):vec2(.463,.291);
          vec2 pane=1.-smoothstep(extent-aa,extent+aa,cell);
          float glow=pane.x*pane.y;
          float shade=dot(floor(uv),vec2(.632781,.31324))+dot(paint,vec3(3.2,16.4,1.5));
          float hash=fract(shade*fract(shade*37.42));
          float on=smoothstep(.81,.825,hash);
          // Recessed balconies, pale sliding panels and the narrow
          // shadows of the continuous office ribbon windows.
          if(detail.z>1.5){
            face*=.57+.43*smoothstep(.22-aa.y,.22+aa.y,cell.y);
          }else if(detail.z>.5){
            vec3 band=mod(floor(uv.x),3.)<1.?vec3(.66,.62,.58):vec3(1.);
            face*=band*(1.-.41*smoothstep(.72-aa.y,.72+aa.y,fract(uv.y)));
          }else{
            face*=1.-.28*smoothstep(.438-aa.x,.438+aa.x,cell.x);
          }
          face=mix(face,vec3(.041,.052,.059)*(1.-.73*night),glow*.84);
          face+=.053*glow*smoothstep(.16,.88,hash)*(1.-night);
          vec3 lamp=mix(vec3(.83,.41,.13),vec3(.67,.66,.46),smoothstep(.97,.992,hash));
          face+=glow*on*lamp*(.066+.91*night)*(.57+.43*fract(hash*31.4));
        }else if(detail.z<3.5){
          face=paint*(.63+3.41*night);
        }
        float opacity=1.-smoothstep(421.,${visibility}.,d);
        // Where the estuary opens onto the Black Sea there is no
        // opposite bank. Fade it out as the coast comes into view.
        opacity*=1.-smoothstep(432.,597.,min(cameraPosition.x,cameraPosition.z));
        float lastStreet=max(abs(block.x),abs(block.z));
        opacity*=1.-smoothstep(1432.,1460.,lastStreet);
        float air=mix(.78,.35,haze)*mix(.41,1.,relief);
        gl_FragColor=vec4(mix(airlight(normalize(block-cameraPosition)),face,air*.72),opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  return { material, light, trees }
}

export function outskirtsSkyline(d: District) {
  const { material, light, trees } = skylineMaterial()
  const rows: T.Mesh[] = []
  for (let side = 0; side < 4; side++)
    for (let i = -2; i < 2; i++) {
      const g = new Batch()
      ensemble(g, side, i * span)
      const row = g.emit(d.scene, material, 'Dincolo de dig / cartier ' + side + ' / ' + i)
      row.renderOrder = 11
      rows.push(row)
    }
  d.update.push((_, camera, dusk, _hour, show) => {
    light.value = dusk
    trees.value = (d.material as T.MeshLambertMaterial).map
    for (const row of rows) {
      const { center, radius } = row.geometry.boundingSphere!
      const dx = center.x - camera.position.x,
        dz = center.z - camera.position.z
      row.visible =
        show === undefined &&
        Math.min(camera.position.x, camera.position.z) < 597 &&
        dx * dx + dz * dz < (visibility + radius) ** 2
    }
  })
}
