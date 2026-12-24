import * as T from 'three'
import { Forms, type P } from './forms.ts'
import type { Resident } from './residents.ts'
import { hardHat, headwear } from './headwear.ts'
import { workwear } from './workwear.ts'
import { expressions } from './expressions.ts'
import { ageHead } from './portrait.ts'
import { fatherFace, pressTrousers, sundayBest } from './tudor.ts'
import { winterShopper } from './winter/queue.ts'
import { fitSleeves } from './winter/sleeve.ts'
import { surface as lookOf, weave as cut } from './surface/index.ts'

const sewn = new Map<string, T.BufferGeometry>()
let surface: T.MeshStandardMaterial | undefined

/** Share the character's textile noise across the cast. Non-negative finish
 * controls polish. The three cloth swatches are tweed, a printed batic and
 * close-cut wool. Bare shoulders have a softer finish at −6 and Ilie's
 * winter clothes use a broken twill at −7.
 * Keep the pattern in the garment's rest frame. */
export function fabric(weave: T.Texture) {
  if (surface) return surface
  surface = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })
  surface.onBeforeCompile = (shader) => {
    lookOf(shader)
    shader.uniforms.uWeave = { value: weave }
    const shared = 'varying vec4 vTrim;\n'
    shader.vertexShader =
      shared +
      'attribute float finish;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vTrim = vec4(position,finish); if(finish < -6.5) vTrim.xyz = vec3(uv, 0.);'
      )
    const roses = `
      vec3 roses(vec3 cloth,vec2 warp){
        vec2 uv=vec2(warp.x*18.,warp.y*17.);
        float fade=1.-smoothstep(.064,.42,length(fwidth(uv)));
        uv.x+=.5*mod(floor(uv.y),2.);
        vec2 p=fract(uv)-.5;
        float d=length(p);
        float petals=.213+.054*cos(5.*atan(p.y,p.x));
        float leaf=1.-smoothstep(.046,.089,abs(p.x+p.y)+.41*abs(p.y+.29));
        cloth=mix(cloth,vec3(.119,.21,.103),fade*leaf);
        cloth=mix(cloth,vec3(.566,.147,.101),fade*(1.-smoothstep(petals-.025,petals+.04,d)));
        return mix(cloth,vec3(.813,.538,.226),fade*(1.-smoothstep(.072,.117,d)));
      }
    `
    shader.fragmentShader =
      shared +
      'uniform sampler2D uWeave;\n' +
      roses +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec2 warp = vTrim.xy + vTrim.z * vec2(.7, -.29);
        float finish = vTrim.w;
        vec2 weft = vec2(${cut('cotton')});
        float press = .7, warm = .5;
        if(finish < -6.5) { weft = vec2(${cut('tweed')}); press = .9; warm = 1.; }
        else if(finish < -5.5) { weft = vec2(${cut('pores')}); press = .5; warm = 0.; }
        else if(finish < -3.5 && finish > -4.5) weft = vec2(${cut('tweed')});
        else if(finish < -2.5 && finish > -3.5) { weft = vec2(${cut('fleece')}); press = 1.; warm = 1.; }
        else if(finish < -.5 && finish > -1.5) { weft = vec2(${cut('knit')}); press = .9; warm = 1.; }
        else if(finish > .12) { weft = vec2(${cut('leather')}); press = .5*(1.-smoothstep(.3,.6,finish)); warm = 0.; }
        Chart chart = unroll(vTrim.xyz);
        vec3 relief = swatch(chart, weft.x, weft.y);
        vec2 slope = relief.xy * press;
        vec3 thread = vec3(clamp(relief.z * .5, 0., 1.));
        float patina = texture2D(uWeave, warp * .19).r;
        float gloss = max(0., vTrim.w);
        vec3 cloth = diffuseColor.rgb;
        bool skin = vTrim.w < -5.5 && vTrim.w >= -6.5;
        if (vTrim.w < -6.5) {
          cloth *= .99 + .5*(thread.r-.5);
        } else if (skin) {
          cloth *= 1.08 + .052 * (thread.r-.5) + .048 * (patina-.5);
        } else if(vTrim.w < -4.5) {
          vec3 n=abs(cross(dFdx(vTrim.xyz),dFdy(vTrim.xyz)));
          n/=max(.000000001,n.x+n.y+n.z);
          n=n*n*n;
          n/=max(.000000001,n.x+n.y+n.z);
          cloth=roses(cloth,vTrim.zy)*n.x+roses(cloth,vTrim.xz)*n.y+roses(cloth,vTrim.xy)*n.z;
        } else if(vTrim.w < -3.5) {
          vec2 uv = vec2(vTrim.y,vTrim.z) * 13.2;
          vec2 fold = abs(fract(uv)-.5);
          vec2 check = smoothstep(vec2(.19),vec2(.24),fold);
          float line = 1.-smoothstep(.007,.032,abs(min(fold.x,fold.y)-.115));
          vec3 plaid = mix(cloth,vec3(.845,.746,.564),.42*(check.x+check.y));
          float fade = 1.-smoothstep(.12,.43,length(fwidth(uv)));
          cloth = mix(mix(cloth,vec3(.845,.746,.564),.38),plaid*(1.-line*.56),fade);
        } else if(vTrim.w < -2.5) {
          cloth *= .5 + 1.1 * thread.r + .3 * (patina-.5);
        } else if(vTrim.w < -1.5) {
          vec2 uv = vec2(warp.x*27.,warp.y*26.);
          float fade = 1.-smoothstep(.06,.32,length(fwidth(uv)));
          uv.x += mod(floor(uv.y),2.)*.5;
          vec2 p = fract(uv)-.5;
          float d = length(p);
          float petals = .143+.055*cos(5.*atan(p.y,p.x));
          float leaf = 1.-smoothstep(.02,.062,abs(p.x+p.y)+.4*abs(p.y+.35));
          cloth = mix(cloth,vec3(.11,.29,.145),fade*leaf);
          cloth = mix(cloth,vec3(.91,.53,.27),fade*(1.-smoothstep(petals-.015,petals+.04,d)));
        } else if(vTrim.w < -.5) {
          cloth *= .3 + 1.36 * thread.g;
        }
        if (skin) cloth = winterSkin(cloth);
        if (uFine && !skin && gloss < .12 && vViewPosition.z < 9.) {
          vec3 crumple = swatch(chart, ${cut('creases')});
          slope += crumple.xy * (warm > .9 ? .16 : .32);
          cloth *= mix(1., crumple.z, .18);
        }
        diffuseColor.rgb = cloth * (1. + (1.5*(thread.r-.5) + .14*(patina-.5)) * (skin ? .3 : 1.-gloss));
      `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        roughnessFactor = skin ? .52 + .3*(.5-thread.g) : clamp(.91 - .88*gloss + .08 * (thread.g - .5),.18,1.);
      `
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `
        #include <metalnessmap_fragment>
        metalnessFactor = .63*smoothstep(.35,.76,gloss);
      `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        normal = emboss(normal, slope, chart);
        gFlesh = skin ? 1. : 0.;
        gNap = warm;
      `
        )
  }
  return surface
}

const fitted = new WeakMap<
  T.BufferGeometry,
  { mask: T.Float32BufferAttribute; variants: Map<string, T.BufferGeometry> }
>()

/** Follow UV seams to identify the individual panels in the baked model. */
export function panelRoots(geo: T.BufferGeometry) {
  const { uv1 } = geo.attributes
  const index = geo.index!,
    parent = Uint32Array.from({ length: uv1.count }, (_, i) => i)
  function panel(i: number) {
    while (i !== parent[i]) {
      parent[i] = parent[parent[i]]
      i = parent[i]
    }
    return i
  }
  for (let i = 0; i < index.count; i += 3) {
    const root = panel(index.getX(i))
    parent[panel(index.getX(i + 1))] = parent[panel(index.getX(i + 2))] = root
  }
  for (let i = 0; i < uv1.count; i++) parent[i] = panel(i)
  return parent
}

/** The original coat mask stops at a fixed height. Extend it to the hem
 * of each sewn panel without also dyeing the trousers or neck scarf. */
function coatPanels(geo: T.BufferGeometry, shirtOnly = false) {
  const { uv1 } = geo.attributes
  const panel = panelRoots(geo)
  const count = new Uint32Array(uv1.count)
  const painted = new Uint32Array(uv1.count)
  for (let i = 0; i < uv1.count; i++) {
    const group = panel[i]
    count[group]++
    if (uv1.getY(i) > 0.7) painted[group]++
  }
  // The short-sleeve shirt is the largest fully dyed panel on both worker
  // meshes. Leave the bib, straps and legs in their original blue denim.
  let shirt = -1
  if (shirtOnly) {
    let largest = 0
    for (let i = 0; i < count.length; i++) {
      if (count[i] !== painted[i] || count[i] <= largest) continue
      shirt = i
      largest = count[i]
    }
  }
  const mask = new Float32Array(uv1.count * 2)
  for (let i = 0; i < uv1.count; i++) {
    const group = panel[i]
    mask[i * 2] = uv1.getX(i)
    mask[i * 2 + 1] = Number(shirtOnly ? group === shirt : painted[group] > 0.24 * count[group])
  }
  return new T.Float32BufferAttribute(mask, 2)
}

/** Bend the unarticulated shopper fingers around their handles in hand
 * space. Tuck Ana's long fringe under her cap or kerchief. Preserve the
 * artist's normals at the duplicated seams on the rest of the mesh. */
function tailor(mesh: T.SkinnedMesh, g: T.BufferGeometry, profile: Resident, pinching: boolean) {
  const { position, normal, skinIndex, uv1, color } = g.attributes
  const v = new T.Vector3(),
    coords = new Float32Array(position.count * 3)
  const n = new T.Vector3(),
    normals = new Float32Array(position.count * 3)
  const bone = (name: string) => mesh.skeleton.bones.findIndex((b) => b.name === name)
  const book = profile.outfit === 'office'
  const father = profile.outfit === 'tata'
  const relaxed = profile.elder || profile.outfit === 'peco' || father
  const near = mesh.name !== 'Distant'
  const free = near && profile.outfit === 'shopper' && !pinching
  const broad = near && profile.outfit === 'shopper' && profile.key === 'anton'
  const hands = book || profile.outfit === 'shopper' || relaxed ? [bone('LeftHand'), bone('RightHand')] : []
  const z = new T.Vector3(0, 0, 1)
  const inverse = mesh.skeleton.boneInverses
  const frame = hands.map((i) => inverse[i].clone().invert())
  const head = inverse[bone('Head')],
    skull = head.clone().invert()
  const placket = broad ? new T.Vector3(0, 0, 1).transformDirection(skull) : undefined
  const chest = inverse[bone('Spine2')],
    chestFrame = chest.clone().invert()
  const smooth = T.MathUtils.smoothstep
  for (let i = 0; i < position.count; i++) {
    const side = hands.indexOf(skinIndex.getX(i))
    v.fromBufferAttribute(position, i)
    n.fromBufferAttribute(normal, i)
    if (side === 0 || (side === 1 && (pinching || relaxed || free))) {
      const sign = side === 0 ? 1 : -1
      v.applyMatrix4(inverse[hands[side]])
      const reach = v.y - 0.076
      if (relaxed || (free && side === 1)) {
        // The little finger curls first. Keep the index more open when
        // pointing things out, and flatten the tucked hand on the coat.
        const curl = free || (near && side === 1 && profile.elder === 'apartment')
        const thumb = smooth(v.z, 0.021, 0.044) * (1 - smooth(v.y, 0.086, 0.127))
        const bend = smooth(v.y, 0.087, 0.159)
        if (curl && v.y > 0.088) {
          const radius = 0.057 + 0.067 * smooth(v.z, -0.043, 0.033)
          const a = (v.y - 0.088) / radius
          const arc = radius - v.x * sign
          v.x = sign * (radius - Math.cos(a) * arc)
          v.y = 0.088 + Math.sin(a) * arc
          n.transformDirection(inverse[hands[side]])
            .applyAxisAngle(z, -sign * a)
            .transformDirection(frame[side])
        } else if (!curl) v.x += sign * 0.011 * bend
        v.x -= sign * (curl ? 0.019 : 0.033) * thumb * smooth(v.x * sign, 0.022, 0.054)
        v.z = v.z * (1 - (curl ? 0.43 : 0.29) * bend) - 0.011 * thumb
      } else if (book) {
        const thumb = smooth(v.z, 0.022, 0.05) * smooth(v.y, 0.026, 0.057)
        v.z += 0.021 * thumb
        v.x -= 0.014 * thumb * (1 - smooth(v.z, 0.043, 0.071))
      } else if (v.x * sign > 0.02 && v.z > 0.039 && v.y < 0.12) {
        v.z -= 0.022 * smooth(v.y, 0.055, 0.098)
      } else if (reach > 0) {
        const radius = side === 0 ? 0.025 : broad ? 0.034 + 0.029 * smooth(v.z, -0.016, 0.02) : 0.063
        const a = Math.min(3.21, reach / radius)
        const arc = radius - (v.x * sign - 0.16 * reach)
        v.x = sign * (radius - Math.cos(a) * arc)
        v.y = 0.076 + Math.sin(a) * arc
        v.z *= 1 - 0.14 * smooth(reach, 0, 0.08)
        n.transformDirection(inverse[hands[side]])
          .applyAxisAngle(z, -sign * a)
          .transformDirection(frame[side])
      }
      v.applyMatrix4(frame[side])
    } else if (placket && Math.abs(v.x) < 0.031 && uv1.getY(i) > 0.5) {
      // The top panel turns back on itself under the bottom button.
      // Lay that fold flat where the leather cinches it to the waist.
      v.applyMatrix4(head)
      if (v.y < -0.575 && v.y > -0.649 && v.z > 0.129 && v.z < 0.15) n.lerp(placket, 0.93).normalize()
      v.applyMatrix4(skull)
    } else if (father && uv1.getX(i) > 0.07 && uv1.getX(i) < 0.36) {
      v.applyMatrix4(head)
      fatherFace(v, uv1.getX(i) < 0.15)
      v.applyMatrix4(skull)
    } else if (profile.elder && Math.abs(uv1.getX(i) - 0.31) < 0.012) {
      v.applyMatrix4(head)
      ageHead(v, profile.elder === 'village')
      v.applyMatrix4(skull)
    } else if (profile.key === 'ana' && Math.abs(uv1.getX(i) - 0.09) < 0.01 && color.getY(i) < 0.82) {
      v.applyMatrix4(head)
      const lift = smooth(v.z, 0.052, 0.086) * smooth(v.x, -0.075, -0.042)
      v.y += Math.max(0, 0.068 - v.y) * lift * 0.84
      v.z -= 0.008 * lift * (1 - smooth(v.y, 0.065, 0.114))
      if (profile.elder && profile.elder !== 'apartment') {
        v.x *= 0.88
        v.z *= 0.9
      }
      v.applyMatrix4(skull)
    } else if (profile.key === 'ema' && Math.abs(uv1.getX(i) - 0.09) < 0.01 && color.getY(i) < 0.82) {
      // The braid was fitted before the jacket. Ease it around the collar
      // and onto the cloth while retaining the original spine weights.
      v.applyMatrix4(chest)
      const tail = smooth(-v.z, 0.009, 0.032) * (1 - smooth(v.y, 0.271, 0.375))
      v.z -= (0.029 + 0.023 * smooth(v.y, 0.072, 0.126)) * tail
      v.applyMatrix4(chestFrame)
    }
    v.toArray(coords, 3 * i)
    n.toArray(normals, 3 * i)
  }
  g.setAttribute('position', new T.BufferAttribute(coords, 3))
  g.setAttribute('normal', new T.BufferAttribute(normals, 3))
}

/** Discard whole pieces at both detail levels. The worker's bare forearms
 * share an arm joint with the neck seam and a wrist joint with the gloves.
 * On the other two shoppers the pouches are sewn entirely to the thighs. */
function underJacket(mesh: T.SkinnedMesh, padded: boolean) {
  const { uv1, skinIndex } = mesh.geometry.attributes
  const panel = panelRoots(mesh.geometry)
  const skip = new Uint8Array(panel.length)
  if (!padded) skip.fill(1)
  for (let i = 0; i < panel.length; i++) {
    const bone = mesh.skeleton.bones[skinIndex.getX(i)].name
    if (padded) {
      if (Math.abs(uv1.getX(i) - 0.31) < 0.012 && bone.endsWith('ForeArm')) skip[panel[i]] = 1
    } else if (!bone.endsWith('UpLeg')) skip[panel[i]] = 0
  }
  return (i: number) => skip[panel[i]]
}

export function fitResident(mesh: T.SkinnedMesh, p: Resident, seed: number) {
  const geo = mesh.geometry
  let patterns = fitted.get(geo)
  if (!patterns) fitted.set(geo, (patterns = { mask: coatPanels(geo), variants: new Map() }))
  const { variants } = patterns
  const attendant = p.outfit === 'peco'
  const cut = !!p.winter || (p.outfit === 'factory' && (p.key === 'worker' || p.key === 'doru'))
  const plain = ((p.outfit === 'clerk' || p.outfit === 'office') && p.key === 'ema') || cut
  let key = 'coat'
  if (p.outfit === 'tata') key = 'tata'
  else if (attendant) key = 'peco'
  else if (p.winter) key = p.winter
  else if (p.elder) key = p.elder
  else if (p.outfit === 'office') key = 'office'
  else if (cut) key = 'helmet'
  else if (plain || (p.key === 'ana' && p.outfit === 'clerk')) key = 'collar'
  else if (p.outfit === 'shopper') key = seed % 3 === 2 ? 'bag' : 'card'
  const cached = variants.get(key)
  if (cached) return cached
  const g = new T.BufferGeometry()
  for (const [name, attr] of Object.entries(geo.attributes)) g.setAttribute(name, attr)
  const padded = p.winter === 'padded'
  g.setAttribute('uv1', attendant ? coatPanels(geo, true) : padded ? geo.attributes.uv1 : patterns.mask)
  g.setIndex(geo.index)
  if (cut || plain || attendant) {
    // Both caps are baked into the base mesh. Cut whole triangles, using
    // the same joint at both detail levels.
    const { position, uv1 } = geo.attributes
    const skull = mesh.skeleton.boneInverses[mesh.skeleton.bones.findIndex((b) => b.name === 'Head')]
    const omit = p.winter ? underJacket(mesh, padded) : undefined
    const v = new T.Vector3(),
      index = geo.index!,
      keep: number[] = []
    for (let i = 0; i < index.count; i += 3) {
      const j = index.getX(i)
      if (omit && (g.attributes.uv1.getY(j) > 0.5 || omit(j))) continue
      if (
        (cut || attendant) &&
        uv1.getX(j) > 0.4 &&
        v.fromBufferAttribute(position, j).applyMatrix4(skull).y > 0.015
      )
        continue
      if (plain && Math.abs(uv1.getX(j) - 0.95) < 0.009) continue
      keep.push(j, index.getX(i + 1), index.getX(i + 2))
    }
    g.setIndex(keep)
  }
  if (attendant || p.outfit === 'tata' || p.outfit === 'shopper' || p.key === 'ana' || p.key === 'ema')
    tailor(mesh, g, p, p.outfit === 'shopper' && seed % 3 !== 2)
  if (p.key === 'anton' || (p.key === 'ana' && (p.outfit === 'office' || p.outfit === 'clerk')) || p.elder) {
    // The new roll neck replaces the baked cravat at both detail levels.
    // Identify its knot, tails and band as complete sewn panels.
    const { position, uv1 } = geo.attributes
    const trim = new Uint8Array(position.count),
      other = new Uint8Array(position.count)
    const belted = p.key === 'anton' && p.outfit === 'shopper' && mesh.name !== 'Distant'
    const panel = panelRoots(geo)
    if (p.outfit === 'tata') pressTrousers(mesh, g, panel)
    const chest = mesh.skeleton.boneInverses[mesh.skeleton.bones.findIndex((b) => b.name === 'Spine2')]
    const v = new T.Vector3()
    for (let i = 0; i < position.count; i++) {
      if (uv1.getX(i) < 0.96) continue
      v.fromBufferAttribute(position, i).applyMatrix4(chest)
      // Remove only the narrow, raised pipe on the old coat vent. The
      // underlying wool is continuous and now carries the placket stitch.
      if (belted && Math.abs(v.x) < 0.01 && v.y < -0.16 && v.z > 0.228) {
        trim[panel[i]] = 1
        continue
      }
      if (Math.abs(v.x) > 0.094 || v.y < 0.142 || v.y > 0.365) other[panel[i]] = 1
      if (v.z > 0.086) trim[panel[i]] = 1
    }
    const index = geo.index!.array.filter((i) => other[panel[i]] || !trim[panel[i]])
    g.setIndex(new T.BufferAttribute(index, 1))
  }
  if (mesh.name !== 'Distant') {
    g.morphAttributes.position = expressions(mesh)
    g.morphTargetsRelative = true
  }
  variants.set(key, g)
  return g
}

/** Draft each apron strap directly over the garment's shoulder section.
 * The ray starts inside the blouse, so it also finds back-facing panels.
 * Only the small set of shirt triangles at shoulder height participates. */
type Stitch = { point: T.Vector3; weights: [number, number][] }
/** A sewn detail follows the underlying triangle, including any bend at
 * the shoulder or toe. Keep the four strongest bones for the vertex. */
export function stitchWeights(mesh: T.SkinnedMesh, vertices: number[], face: number, bary: T.Vector3) {
  const { skinIndex, skinWeight } = mesh.geometry.attributes
  const bones = new Map<number, number>()
  for (let j = 0; j < 3; j++) {
    const index = vertices[face + j]
    for (let k = 0; k < 4; k++) {
      const bone = skinIndex.getComponent(index, k)
      const w = skinWeight.getComponent(index, k) * bary.getComponent(j)
      if (w > 0) bones.set(bone, (bones.get(bone) ?? 0) + w)
    }
  }
  const weights = Array.from(bones)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
  const total = weights.reduce((sum, w) => sum + w[1], 0)
  for (const row of weights) row[1] /= total
  return weights
}

function shoulder(mesh: T.SkinnedMesh, bone: number, stitches: Stitch[]) {
  const { position, uv1 } = mesh.geometry.attributes
  const frame = mesh.skeleton.boneInverses[bone]
  const index = mesh.geometry.index!
  const triangles: T.Vector3[] = []
  const vertices: number[] = []
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  for (let i = 0; i < index.count; i += 3) {
    const n = index.getX(i)
    if (uv1.getX(n) < 0.96) continue
    a.fromBufferAttribute(position, n).applyMatrix4(frame)
    if (a.y < 0.072 || a.y > 0.405 || Math.abs(a.x) > 0.233) continue
    b.fromBufferAttribute(position, index.getX(i + 1)).applyMatrix4(frame)
    c.fromBufferAttribute(position, index.getX(i + 2)).applyMatrix4(frame)
    if (Math.max(a.x, b.x, c.x) < -0.126 || Math.min(a.x, b.x, c.x) > 0.126) continue
    triangles.push(a.clone(), b.clone(), c.clone())
    vertices.push(n, index.getX(i + 1), index.getX(i + 2))
  }
  const ray = new T.Ray(),
    hit = new T.Vector3()
  return (x: number, angle: number): P => {
    ray.origin.set(x, 0.159, 0.033)
    ray.direction.set(0, Math.sin(angle), Math.cos(angle))
    let best = 0,
      face = -1
    for (let j = 0; j < triangles.length; j += 3) {
      if (!ray.intersectTriangle(triangles[j], triangles[j + 1], triangles[j + 2], false, hit)) continue
      const gap = hit.distanceTo(ray.origin)
      if (gap < 0.23 && gap > best) {
        best = gap
        face = j
      }
    }
    // Transfer the blouse's skin weights at the seam. The straps stay
    // flat as the shoulders roll forward, even with both arms extended.
    const point = ray.at((best || 0.126) + 0.007, new T.Vector3())
    if (face >= 0) {
      const bary = new T.Vector3()
      T.Triangle.getBarycoord(ray.at(best, hit), triangles[face], triangles[face + 1], triangles[face + 2], bary)
      stitches.push({ point, weights: stitchWeights(mesh, vertices, face, bary) })
    }
    return point.toArray()
  }
}

/** Hat, coat, straps and satchel share one extra draw per resident. Pieces
 * are drafted in metres around a joint, then converted once to the GLB's
 * compressed bind space. No accessory needs a separate animation mixer. */
export function wear(mesh: T.SkinnedMesh, weave: T.Texture, profile?: Resident, seated = false) {
  const { skeleton } = mesh
  const name = profile
    ? [profile.outfit, profile.key, profile.variant, profile.elder, profile.winter, seated ? 'bancă' : undefined]
        .filter((v) => v !== undefined)
        .join(' · ')
    : 'Ilie · schimbul de lucru'
  let geometry = sewn.get(name)
  if (!geometry) {
    const joint = (name: string) => skeleton.bones.findIndex((b) => b.name === name)
    const head = joint('Head'),
      chest = joint('Spine2'),
      back = joint('Spine'),
      hip = joint('Hips')
    const left = joint('LeftUpLeg'),
      right = joint('RightUpLeg'),
      shinL = joint('LeftLeg'),
      shinR = joint('RightLeg')
    const f = new Forms()
    const stitches: Stitch[] = []
    f.joint = head
    if (profile?.outfit === 'tata') sundayBest(f, profile, joint)
    else if (profile?.winter) winterShopper(f, profile.winter, joint)
    else if (profile) {
      headwear(f, profile)
      f.joint = chest
      workwear(f, profile, hip, joint('Neck'), () => shoulder(mesh, chest, stitches), seated)
    } else hardHat(f, 0xe29b29)
    geometry = f.geometry(true)
    const { position, skinWeight, skinIndex } = geometry.attributes
    const frames = skeleton.boneInverses.map((m) => m.clone().invert())
    const bend = profile?.winter ? fitSleeves(skeleton, frames, geometry) : undefined
    const v = new T.Vector3()
    for (let i = 0; i < position.count; i++) {
      const bone = skinIndex.getX(i)
      v.fromBufferAttribute(position, i)
      if (!profile) {
        // Ilie has a full set of windblown locks above the temples.
        v.y += 0.013
        v.z = v.z * 1.08 + 0.005
        v.x *= 1.035
      } else if (profile.outfit === 'peco' && bone === head && v.y > 0.05) {
        v.x *= 0.95
        v.z *= 0.95
      } else if (profile.outfit === 'factory' && bone === head) {
        v.y += 0.009
      } else if (profile.winter && bone === head) {
        v.y += 0.017 * T.MathUtils.smoothstep(v.z, -0.095, 0.079)
      }
      if (seated && profile?.elder && bone === hip) {
        // Draft the lap in seat coordinates before the pelvis tilt.
        const { y, z } = v
        v.y = 0.842 * y - 0.539 * z
        v.z = 0.539 * y + 0.842 * z
      } else if (profile?.elder && bone === chest && v.y < -0.21) {
        // The waist follows the hips. Gather each side of the hem around
        // its corresponding knee, keeping the centre of the skirt closed.
        const s = T.MathUtils.smoothstep(v.x, -0.152, 0.152)
        const thigh = T.MathUtils.smoothstep(-v.y, 0.21, 0.545)
        const calf = T.MathUtils.smoothstep(-v.y, 0.545, 0.793) * 0.84
        if (calf > 0) {
          skinIndex.setXYZW(i, left, right, shinL, shinR)
          skinWeight.setXYZW(i, s * (1 - calf), (1 - s) * (1 - calf), s * calf, (1 - s) * calf)
        } else {
          skinIndex.setXYZ(i, hip, left, right)
          skinWeight.setXYZ(i, 1 - thigh, s * thigh, (1 - s) * thigh)
        }
      } else if (bone === chest && v.y < 0.09) {
        const a = T.MathUtils.smoothstep(v.y, -0.145, 0.09)
        const b = 1 - T.MathUtils.smoothstep(v.y, -0.27, -0.093)
        skinIndex.setXYZ(i, chest, back, hip)
        skinWeight.setXYZ(i, a, (1 - a) * (1 - b), (1 - a) * b)
      } else if (bone === chest && v.y > 0.14 && stitches.length) {
        const match = stitches.find((s) => v.distanceToSquared(s.point) < 0.000024)
        if (match)
          for (let k = 0; k < 4; k++) {
            skinIndex.setComponent(i, k, match.weights[k]?.[0] ?? 0)
            skinWeight.setComponent(i, k, match.weights[k]?.[1] ?? 0)
          }
      }
      if (!bend?.(i, v, bone)) v.applyMatrix4(frames[bone])
      position.setXYZ(i, v.x, v.y, v.z)
    }
    geometry.computeVertexNormals()
    sewn.set(name, geometry)
  }
  if (!geometry.index!.count) return
  const layer = new T.SkinnedMesh(geometry, fabric(weave))
  layer.name = name
  layer.bind(skeleton, mesh.bindMatrix)
  layer.boundingSphere = mesh.boundingSphere
  layer.receiveShadow = layer.castShadow = true
  return layer
}
