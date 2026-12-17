import * as T from 'three'
import { Coach } from '../../models/vehicles/fabrication.ts'
import type { P } from '../../models/forms.ts'

export const silver = 0xc3c7c3,
  nickel = 0x9ea9aa,
  brushed = 0x7f8888,
  lead = 0x383c3d,
  seal = 0x212324,
  scarlet = 0xbb2c21,
  cream = 0xeddfbf,
  enamel = 0xd7c9a7,
  tobacco = 0x924628,
  cocoa = 0x642c1a

// Indexed batches use finish for the different surface responses. Zero to
// one covers paint and metal, larger values identify the moving or lit parts.
export const linoleum = 1.1,
  fluorescent = 2,
  indicator = 2.5,
  headlamp = 3,
  tail = 3.5,
  loop = 4,
  dial = 5

export type Face = (u: number, v: number, depth: number) => P

/** A section through a stamped rubber surround, in metres from the aperture.
 * Positive inset moves inward. The same contour fits either the cab or side. */
export function surround(
  body: Coach,
  glass: Coach | null,
  at: Face,
  width: number,
  height: number,
  radius: number,
  bands: [inset: number, depth: number, color: number, gloss?: number][],
  tint = 0x93abb0,
  steps = 4,
  betweenCorners = 0
) {
  const section = steps + 1 + betweenCorners
  const count = 4 * section
  const point = (index: number, inset: number, depth: number, square = false) => {
    const k = index % count
    const quadrant = Math.floor(k / section),
      i = k % section
    const a = (quadrant + Math.min(i, steps) / steps) * Math.PI * 0.5
    const du = quadrant === 0 || quadrant === 3 ? 1 : -1
    const dv = quadrant < 2 ? 1 : -1
    const r = Math.max(0.001, radius - inset)
    const progress = 1 - (2 * Math.max(0, i - steps)) / (betweenCorners + 1)
    const u = du * (width * 0.5 - radius) * (quadrant % 2 ? 1 : progress) + r * (square ? du : Math.cos(a))
    const v = dv * (height * 0.5 - radius) * (quadrant % 2 ? progress : 1) + r * (square ? dv : Math.sin(a))
    return at(u, v, depth)
  }
  for (let b = 1; b < bands.length; b++) {
    const [i0, d0] = bands[b - 1],
      [i1, d1, color, gloss] = bands[b]
    body.grid(
      color,
      count,
      1,
      (u, v) => point(Math.round(u * count), v === 0 ? i0 : i1, v === 0 ? d0 : d1),
      gloss ?? 0.17
    )
  }
  if (glass) {
    const [inset, depth, , finish] = bands[bands.length - 1]
    const solid = glass === body
    const face = Array.from({ length: count }, (_, k) => point(k, solid ? inset : inset - 0.002, depth))
    glass.panel(tint, face, solid ? finish : 0.8)
    if (solid) body.panel(tint, Array.from({ length: count }, (_, k) => point(k, 0, 0)).reverse(), 0.14)
  }
  // Square wall opening to the rounded shoulder, at both faces of the panel.
  return (inset: number, depth: number, color: number) => {
    // Each corner is a fan. A full strip would also emit zero-area edges
    // along the straight rails, which can poison the half-float bloom pass.
    for (let i = 0; i < count; i += section) {
      const arc = Array.from({ length: steps + 1 }, (_, j) => point(i + j, inset, depth))
      body.panel(color, [point(i, inset, depth, true), ...arc], 0.23)
    }
  }
}

export function housing(
  f: Coach,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r: number,
  gloss: number
) {
  const taper = Math.min(Math.abs(d) * 0.37, r * 0.76)
  surround(
    f,
    f,
    (u, v, t) => [x + u, y + v, z + t],
    w,
    h,
    r,
    [
      [0, 0, c],
      [0, d - Math.sign(d) * taper, c, gloss],
      [taper, d, c, gloss],
    ],
    c,
    f.detailed ? 4 : 2
  )
}

export function port(
  body: Coach,
  glass: Coach,
  s: number,
  z: number,
  y: number,
  w: number,
  h: number,
  outer: number,
  inner: number,
  radius: number,
  inside: number,
  outside = silver
) {
  const center = (outer + inner) * 0.5
  const at: Face = (u, v, d) => [s * d, y + v, z + u]
  if (!body.detailed) {
    const fill = surround(
      body,
      glass,
      at,
      w,
      h,
      radius,
      [
        [0, outer, seal],
        [0.045, outer, seal],
        [0.045, inner, seal],
      ],
      0x93abb0,
      2
    )
    fill(0, outer, outside)
    return
  }
  const shoulder = surround(body, glass, at, w, h, radius, [
    [0, outer, outside],
    [0.007, outer + 0.005, brushed, 0.6],
    [0.015, outer + 0.009, lead, 0.32],
    [0.031, outer + 0.007, seal, 0.1],
    [0.041, outer - 0.002, brushed, 0.46],
    [0.05, center, seal, 0.1],
  ])
  shoulder(0, outer, outside)
  shoulder(0, inner, inside)
  surround(body, null, at, w, h, radius, [
    [0, inner, inside],
    [0.012, inner - 0.004, brushed, 0.52],
    [0.03, inner - 0.006, seal, 0.11],
    [0.037, inner, lead, 0.12],
    [0.05, center, seal, 0.1],
  ])
}

/** A small linear noise tile combines metal brushing with fine pitting.
 * The saloon, glazing and both directions use the same mip chain. */
export function grainTile() {
  const size = 128,
    pixels = new Uint8Array(size * size * 4)
  let seed = 1986
  const byte = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 24
  for (let y = 0; y < size; y++) {
    const brushing = byte()
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      pixels[i] = byte()
      pixels[i + 1] = brushing
      pixels[i + 2] = byte()
      pixels[i + 3] = byte()
    }
  }
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

/** A coach-local light rig. Fluorescents and broad station reflections don't
 * allocate real-time lamps per carriage, and remain when a station scrolls away. */
export function trainLight(grain: T.Texture, direction: number) {
  const time = { value: 0 },
    tunnel = { value: 0 },
    travel = { value: 0 }
  const motion = { value: 0 },
    opening = { value: 0 },
    pace = { value: 0 }
  const create = (pane: boolean, end: number) => {
    const m = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      transparent: pane,
      depthWrite: !pane,
    })
    m.name = pane ? 'IVA · laminated glazing' : 'IVA · aluminium and enamel'
    m.forceSinglePass = true
    m.customProgramCacheKey = () => (pane ? 'iva-glass' : 'iva-body')
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        ivaTime: time,
        ivaTunnel: tunnel,
        ivaTravel: travel,
        ivaMotion: motion,
        ivaOpening: opening,
        ivaEnd: { value: end },
        ivaPace: pace,
        ivaHeading: { value: direction },
        ivaGrain: { value: grain },
      })
      const shared = `
        varying vec3 coach;
        varying vec3 carriageWorld;
        varying float sheen;
        uniform float ivaTime, ivaTunnel, ivaTravel, ivaMotion, ivaOpening, ivaEnd, ivaPace;
      `
      shader.vertexShader =
        shared +
        'attribute float finish;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          sheen = finish;
          if (abs(finish-4.) < .01) {
            float arm = max(0.,1.985-position.y);
            transformed.z += arm*(.017+.115*ivaMotion)*sin(ivaTime*3.86+position.z*.19);
            transformed.x += arm*.075*ivaMotion*sin(ivaTime*2.35);
          }
          if (abs(finish-5.) < .01) {
            float a = ivaPace*3.98;
            vec2 p = position.xy-vec2(.576,1.015);
            transformed.xy += mat2(cos(a),-sin(a),sin(a),cos(a))*p-p;
          }
          coach = transformed;
          carriageWorld = (modelMatrix*vec4(transformed,1.)).xyz;
        `
        )
      shader.fragmentShader =
        shared +
        `
        uniform sampler2D ivaGrain;
        uniform float ivaHeading;
        float ivaStripe(float x, float halfWidth, float softness) {
          return 1. - smoothstep(halfWidth, halfWidth+softness, abs(x));
        }
      ` +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec3 viewDir = normalize(vViewPosition);
        vec3 ray = inverseTransformDirection(reflect(-viewDir, normal), viewMatrix);
        float rim = pow(1.-clamp(dot(viewDir,normal),0.,1.),3.);
        vec3 local = coach;
        float along = carriageWorld.z + ivaTravel;
        vec3 n=abs(inverseTransformDirection(normal,viewMatrix));
        vec2 face = n.y>.705?local.xz:vec2(n.x>n.z?local.z:local.x,local.y);
        vec4 grit = texture2D(ivaGrain,face*1.63)-.5;
        vec4 pit = texture2D(ivaGrain,face*.062)-.5;
        float rub=grit.x*.49+pit.z*.22+grit.y*.29;
        float upRay = max(ray.y,.11);
        float onRoof = smoothstep(.08,.27,ray.y);
        float xDir = ivaHeading*ray.x;
        // Reflect the two saloon light strips at their actual separation.
        float ceilingDistance = max(.04,2.09-local.y)/upRay;
        float cove = abs(local.x + xDir*ceilingDistance) - .712;
        float lengthwise = mod(carriageWorld.z+ray.z*ceilingDistance+.77,1.655)-.8275;
        float tubeMask = ivaStripe(lengthwise,.638,.153);
        float glint = ivaStripe(cove+.016*pit.r,.043,.115)*onRoof*(.31+.69*tubeMask);
        // Station pillars run by at eight-metre intervals. The warmer tunnel
        // lamps interpolate into the reflected platform on departure.
        float stationT = (3.68-local.y)/upRay;
        float canopy = ivaStripe(abs(carriageWorld.x+ray.x*stationT)-2.55,.091,.18)*onRoof;
        float column = ivaStripe(mod(along+ray.z*4.76+4.,8.)-4.,.56,.22);
        float beam = ivaStripe(mod(along+ray.z*2.84+3.4,6.8)-3.4,.15,.21);
        float belt = ivaStripe(ray.y+.07+.019*pit.a,.057,.12);
        float outside = mix(.94-.59*column,.17+.69*beam,ivaTunnel);
        vec3 reflections = vec3(.33,.39,.39)*belt*outside
                         + vec3(1.,.89,.66)*(glint*.79+canopy*.74*(1.-ivaTunnel))
                         + vec3(.86,.43,.22)*beam*(.06+.27*onRoof);
        float interior = 1.-smoothstep(1.43,1.5,abs(local.x));
        interior *= step(-.012,local.y)*step(-7.29,local.z)*step(local.z,9.23);
        float tubeA = ivaStripe(abs(local.x)-.712,.035,.68);
        float shadow = .55+.45*smoothstep(.03,.85,local.y);
        float pulse = 1.-ivaTunnel*.035*(.5+.5*cos(ivaTime*10.4+local.z*.21));
        vec3 cabinLight = vec3(1.,.908,.741) * pulse * (.31+.16*tubeA) * shadow;
        vec3 albedo = diffuseColor.rgb;
        ${
          pane
            ? `
          float cab = 1.-smoothstep(-8.88,-8.71,local.z);
          float pane = max(cab,smoothstep(1.4,1.44,abs(local.x)));
          float lamp = ivaStripe(ray.y-.22,.052,.054)*beam;
          float muting = max(.44,1.-.49*ivaTunnel)+.21*pit.x;
          float shine = (.57*glint+.42*canopy*muting+.45*lamp)*(.54+.46*pane);
          float uprights=ivaStripe(mod(along+ray.z*3.1+2.125,4.25)-2.125,.023,.042);
          float band = ivaStripe(ray.y+.14,.12,.024)*outside;
          outgoingLight = albedo*.071 + reflections*.27 + vec3(.85,.89,.86)*shine
                        + vec3(.096,.132,.158)*(rim+.16+.75*onRoof*outside)
                        + vec3(.057,.048,.03)*(band+.66*uprights) + vec3(.012)*rub;
          diffuseColor.a = clamp(.09+.115*pane+.155*cab+.15*ivaTunnel+.34*rim+shine*.53+.055*rub,0.,.79);
        `
            : `
          float side = abs(local.x);
          float darkness = .78+.22*smoothstep(.015,.31,local.y);
          float crew = smoothstep(-8.951,-8.557,local.z)*(1.-smoothstep(-7.328,-7.244,local.z));
          float falloff=.91+.105*cos((local.z+6.501)*3.797);
          float platform=.83+.17*cos(along*.785);
          float doorway = abs(mod(local.z+8.355,4.25)-2.125);
          float edgeShade = 1.-.31*ivaStripe(side-1.42,.022,.13)*ivaStripe(local.y-1.941,.018,.11);
          edgeShade *= 1.-.16*ivaStripe(abs(doorway)-.749,.016,.105)*step(1.33,side);
          outgoingLight *= mix(.89-.63*ivaTunnel,.71-.16*ivaTunnel,interior);
          outgoingLight += albedo*mix(vec3(.109,.122,.147),cabinLight,interior);
          outgoingLight *= mix(platform,falloff,interior)*darkness*edgeShade*(1.-.39*crew);
          outgoingLight *= 1.+.139*rub+.087*pit.b+.071*grit.y;
          float metal = sheen<.96?sheen:.15;
          float floorMask = step(.98,sheen)*step(sheen,1.2);
          float rail = smoothstep(.43,.68,metal);
          outgoingLight += ((.069+rim*.49)*reflections+vec3(.144,.127,.104)*rim)*metal;
          vec3 nickel = albedo*(.128+.13*grit.g)+vec3(.081,.095,.105)*smoothstep(-.036,.01,ray.y);
          nickel += reflections*.67+vec3(.34,.303,.25)*ivaStripe(abs(ray.y)-.23,.019,.084);
          nickel += vec3(.072,.059,.046)*ivaStripe(ray.y+.44,.039,.051);
          outgoingLight = mix(outgoingLight,nickel,rail*.86);
          // Warm highlights on curved vinyl, a rougher finish than the poles.
          float seating=step(.24,metal)*step(metal,.35)*step(side,1.408)*step(.385,local.y)*step(local.y,.89);
          outgoingLight+=vec3(.115,.077,.055)*seating*ivaStripe(cove,.059,.401)*onRoof;
          if (floorMask>.5) {
            vec2 p=local.xz;
            float wear = 1.-smoothstep(.24,1.14,abs(p.x));
            float odds = smoothstep(.245,.401,grit.x);
            float contact = mix(.25,1.,smoothstep(.039,.49,1.13-abs(p.x)));
            float door = ivaStripe(doorway,.42,.38)*ivaOpening*smoothstep(-.6,.72,-p.x);
            float tray = ivaStripe(cove+.16*rub,.039,.319)*onRoof*tubeMask;
            outgoingLight = (albedo*(.56+wear*.29+.43*rub+.25*pit.b) + vec3(.087,.076,.057)*odds
                           + vec3(.043,.04,.031)*tray*wear)*contact*falloff+vec3(.092,.066,.042)*door;
          }
          if (abs(sheen-2.) < .01) {
            outgoingLight=albedo*(1.43+.018*sin(ivaTime*42.)) * pulse;
          }
          if (abs(sheen-2.5)<.01) {
            float during = smoothstep(0.,.12,ivaOpening)*(1.-smoothstep(.88,1.,ivaOpening));
            outgoingLight=albedo*(.24+2.35*during*(.55+.45*cos(ivaTime*23.)));
          }
          if (abs(sheen-3.)<.01) outgoingLight=albedo*(ivaEnd > .5 ? 2.3 : .21);
          if (abs(sheen-3.5)<.01) outgoingLight=albedo*(ivaEnd < -.5 ? 2.6 : .32);
        `
        }
        #include <opaque_fragment>
      `
        )
    }
    return m
  }
  const body = create(false, 0),
    glass = create(true, 0),
    nose = create(false, 1),
    rear = create(false, -1)
  let previous: number | undefined
  return {
    body,
    glass,
    nose,
    rear,
    update(t: number, gap: number, speed: number, shade: number, stationTravel?: number) {
      const seconds = previous === undefined ? 0 : Math.min(0.25, Math.max(0, t - previous))
      previous = t
      time.value = t
      tunnel.value = T.MathUtils.clamp(shade, 0, 1)
      travel.value = stationTravel ?? (travel.value - speed * seconds) % 469.2
      motion.value = Math.min(1, Math.abs(speed) / 8)
      pace.value = Math.min(1, (Math.abs(speed) * 3.6) / 100)
      opening.value = gap
    },
    dispose() {
      for (const m of [body, glass, nose, rear]) m.dispose()
    },
  }
}
