import * as T from 'three'
import { contact, type P } from '../forms.ts'

export type { P }
export type Joint = T.Bone
type Influence = Joint | [Joint, Joint, number]
type Skin = Joint | ((p: P) => Influence)
type Colour = number | ((p: P, u: number, v: number) => number)
type Surface = (u: number, v: number) => P
/** Long axis, centre of the section, half-width, half-height, side offset. */
export type Section = [number, number, number, number, number?]
export const tau = Math.PI * 2
export const smooth = T.MathUtils.smoothstep

export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

let coat: T.MeshStandardMaterial | undefined
function surfaceMaterial() {
  if (coat) return coat
  const side = 256,
    bytes = new Uint8Array(side * side * 4),
    rand = random(9145)
  for (let i = 0; i < bytes.length; i += 4) {
    bytes[i] = 255 * rand()
    bytes[i + 1] = 255 * rand()
    bytes[i + 2] = 255 * rand()
    bytes[i + 3] = 255
  }
  const fibre = new T.DataTexture(bytes, side, side)
  fibre.wrapS = fibre.wrapT = T.RepeatWrapping
  fibre.generateMipmaps = true
  fibre.minFilter = T.LinearMipmapLinearFilter
  fibre.magFilter = T.LinearFilter
  fibre.needsUpdate = true
  const mat = (coat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }))
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFibre = { value: fibre }
    const vary = 'varying vec4 hair; varying float shoulderBelt;\n'
    shader.vertexShader =
      vary +
      'attribute float polish; attribute float belt;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nhair=vec4(position,polish); shoulderBelt=belt;'
      )
    shader.fragmentShader =
      vary +
      'uniform sampler2D uFibre;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        #ifdef BEAR_COAT
        // Comb down the flanks and back along the ridge in bind space.
        vec2 st = vec2(hair.z + .54*hair.x, hair.y + .37*hair.x);
        float clump = texture2D(uFibre,st*vec2(.24,.085)).r;
        st.x += .018*clump - .31*st.y;
        st.y += .28*hair.z;
        // Blend samples, never coordinates. Interpolating the two
        // projections stretches the fibres across the neck and shoulders.
        float ridge = max(smoothstep(.94,1.25,-hair.z),smoothstep(.97,1.34,hair.y));
        vec2 bridge = vec2(hair.x+.24*hair.z, hair.y + .36*abs(hair.x) - .56*hair.z);
        float flank = texture2D(uFibre,st*vec2(1.05,.24)).g;
        float guard = texture2D(uFibre,bridge*vec2(1.25,.78)).b;
        float fibre = mix(flank,guard,ridge);
        float surface = (1.14*(fibre-.5)+.46*(clump-.5)) * (1.-hair.w);
        diffuseColor.rgb *= max(.28,1.+surface);
        #else
        vec2 st = vec2(hair.y + .37*hair.x, hair.z + .79*hair.x);
        vec2 comb = vec2(st.x+.041*sin(st.y*6.4),st.y*.39);
        float fibre = texture2D(uFibre, 2.3 * comb).g;
        float fleck = texture2D(uFibre, .22 * st).r;
        float tone = texture2D(uFibre, .062 * st).b;
        float surface = (.58*(fibre-.5)+.22*(fleck-.5)+.25*(tone-.5)) * (1.-hair.w);
        if(shoulderBelt>.5) {
          float seam = hair.z - .012*cos(hair.x*12.+hair.y*9.) + .009*sin(hair.y*17.-hair.x*11.) + .024*surface;
          float band = smoothstep(-.472,-.457,seam)*(1.-smoothstep(-.161,-.145,seam-.136*(.54-hair.y)));
          vec3 cream = mix(vec3(.632,.465,.35),vec3(.887,.731,.558),smoothstep(.2,.69,hair.y));
          diffuseColor.rgb = mix(diffuseColor.rgb,cream,band);
        }
        diffuseColor.rgb *= (1.+surface) * (.79+.21*smoothstep(0.,.31,hair.y));
        #endif
      `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(.895-.781*hair.w+surface*.1,.125,1.);
      `
        )
        .replace(
          '#include <opaque_fragment>',
          `
        float edge=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
        #ifdef BEAR_COAT
        // Keep the grazing light warm on fur. Only exposed skin and enamel reflect.
        outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
          + diffuseColor.rgb*(.18+.23*edge)
          + smoothstep(.12,.7,hair.w)*(reflectedLight.directSpecular+reflectedLight.indirectSpecular);
        outgoingLight += vec3(.083,.032,.006)*smoothstep(.77,.8,hair.w)
          + vec3(.9,.78,.54)*step(.97,hair.w);
        #else
        outgoingLight+=diffuseColor.rgb*(.106+.32*edge)+vec3(.039,.042,.053)*edge;
        float reflection=pow(max(0.,dot(normal,normalize(vec3(.18,.32,1.)))),81.);
        outgoingLight+=vec3(.58,.65,.71)*reflection*hair.w;
        #endif
        #include <opaque_fragment>
      `
        )
  }
  return mat
}

/** Cubic interpolation makes the outline continuous over adjacent
 * sections. All drafting coordinates use metres in the resting pose. */
function spline(rows: Section[], v: number, column: number) {
  const progress = v * (rows.length - 1)
  const i = Math.min(rows.length - 2, Math.floor(progress)),
    t = progress - i
  const a = rows[Math.max(0, i - 1)][column] ?? 0,
    b = rows[i][column] ?? 0
  const c = rows[i + 1][column] ?? 0,
    d = rows[Math.min(rows.length - 1, i + 2)][column] ?? 0
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
}

export function sections(rows: Section[], vertical = false): Surface {
  return (u, v) => {
    const a = tau * u
    const l = spline(rows, v, 0),
      mid = spline(rows, v, 1)
    const x = spline(rows, v, 4) + Math.cos(a) * Math.max(0.00005, spline(rows, v, 2))
    const y = Math.sin(a) * Math.max(0.00005, spline(rows, v, 3))
    return vertical ? [x, l, mid - y] : [x, mid + y, l]
  }
}

/** Build one vertex-painted, skinned draw. Use an absolute bind position
 * for each joint and let the skeleton handle its parent's motion. */
export class FarmRig {
  readonly root = new T.Group()
  private readonly rest = new Map<Joint, T.Vector3>()
  private readonly ids = new Map<Joint, number>()
  private readonly xyz: number[] = []
  private readonly tint: number[] = []
  private readonly gloss: number[] = []
  private readonly belts: number[] = []
  private readonly fibres: number[] = []
  belt = false
  private readonly indices: number[] = []
  private readonly joints: number[] = []
  private readonly weights: number[] = []
  private readonly dye = new T.Color()
  skin!: Skin

  joint(name: string, p: P, parent?: Joint) {
    const bone = new T.Bone()
    bone.name = name
    bone.position.set(...p)
    this.rest.set(bone, bone.position.clone())
    this.ids.set(bone, this.ids.size)
    if (parent) {
      bone.position.sub(this.rest.get(parent)!)
      parent.add(bone)
    }
    return bone
  }

  private vertex(p: P, colour: number, gloss: number, light: number) {
    this.xyz.push(...p)
    this.dye.setHex(colour).multiplyScalar(light)
    this.tint.push(this.dye.r, this.dye.g, this.dye.b)
    const skin = typeof this.skin === 'function' ? this.skin(p) : this.skin
    if (Array.isArray(skin)) {
      const [a, b, t] = skin
      this.joints.push(this.ids.get(a)!, this.ids.get(b)!, 0, 0)
      this.weights.push(1 - t, t, 0, 0)
    } else {
      this.joints.push(this.ids.get(skin)!, 0, 0, 0)
      this.weights.push(1, 0, 0, 0)
    }
    this.gloss.push(gloss)
    this.belts.push(+this.belt)
  }

  patch(at: Surface, colour: Colour, n: number, m: number, gloss = 0.055, wrapped = true) {
    const first = this.gloss.length
    const count = wrapped ? n : n + 1
    for (let j = 0; j <= m; j++)
      for (let i = 0; i < count; i++) {
        const u = i / n,
          v = j / m,
          p = at(u, v)
        this.vertex(p, typeof colour === 'function' ? colour(p, u, v) : colour, gloss, 1)
        if (!j || i === n) continue
        const a = first + (j - 1) * count + i,
          b = i === count - 1 ? a - i : a + 1
        this.indices.push(a, b, a + count, a + count, b, b + count)
      }
  }

  volume(rows: Section[], colour: Colour, n = 16, subdivisions = 2, vertical = false, gloss = 0.055) {
    const shape = sections(rows, vertical)
    const first = this.gloss.length
    const resolution = (rows.length - 1) * subdivisions
    this.patch(shape, colour, n, resolution, gloss)
    for (const end of [0, 1]) {
      const ring = first + n * end * resolution
      const centre = this.gloss.length
      const [length, mid, , , x = 0] = rows[end * (rows.length - 1)]
      const p: P = vertical ? [x, length, mid] : [x, mid, length]
      this.vertex(p, typeof colour === 'function' ? colour(p, 0, end) : colour, gloss, 1)
      for (let i = 0; i < n; i++) {
        const a = ring + i,
          b = ring + ((i + 1) % n)
        this.indices.push(centre, end ? a : b, end ? b : a)
      }
    }
    return shape
  }

  oval(p: P, size: P, colour: Colour, n = 12, gloss = 0.07, turn?: P) {
    const rotation = turn ? new T.Quaternion().setFromEuler(new T.Euler(...turn)) : undefined
    const v = new T.Vector3()
    this.patch(
      (u, t) => {
        const phi = Math.PI * (t - 0.5),
          r = Math.cos(phi)
        v.set(size[0] * Math.cos(tau * u) * r, size[1] * Math.sin(tau * u) * r, size[2] * Math.sin(phi))
        if (rotation) v.applyQuaternion(rotation)
        return [v.x + p[0], v.y + p[1], v.z + p[2]]
      },
      colour,
      n,
      Math.ceil(n / 2),
      gloss
    )
  }

  /** Parallel transport avoids a twist when a curved strand turns upright. */
  tube(points: P[], radius: number, colour: Colour, end = radius, n = 6, gloss = 0.085) {
    const path = points.map((p) => new T.Vector3(...p))
    const x = new T.Vector3(1, 0, 0),
      v = new T.Vector3()
    const frame = path.map((_, i) => {
      const t = path[Math.min(i + 1, path.length - 1)]
        .clone()
        .sub(path[Math.max(0, i - 1)])
        .normalize()
      if (Math.abs(x.dot(t)) > 0.987) {
        if (Math.abs(t.y) < 0.8) x.set(0, 1, 0)
        else x.set(0, 0, 1)
      }
      x.addScaledVector(t, -t.dot(x)).normalize()
      return [x.clone(), new T.Vector3().crossVectors(t, x)]
    })
    this.patch(
      (u, t) => {
        const i = Math.round(t * (path.length - 1)),
          r = radius + (end - radius) * t
        const [a, b] = frame[i]
        return v
          .copy(path[i])
          .addScaledVector(a, r * Math.cos(u * tau))
          .addScaledVector(b, r * Math.sin(u * tau))
          .toArray()
      },
      colour,
      n,
      points.length - 1,
      gloss
    )
  }

  /** A fine tapered guard hair, soft feather barb or blade of fur. */
  tuft(a: P, b: P, c: P, colour: number, normal: P) {
    const i = this.gloss.length
    this.vertex(a, colour, 0.025, 0.864)
    this.vertex(b, colour, 0.025, 0.913)
    this.vertex(c, colour, 0.025, 1.09)
    // The light follows the coat beneath each strand, avoiding bright
    // individual triangles as the view passes over them.
    const u = new T.Vector3(...b).sub(new T.Vector3(...a))
    const v = new T.Vector3(...c).sub(new T.Vector3(...a))
    const outward = u.cross(v).dot(new T.Vector3(...normal)) >= 0
    this.indices.push(i, i + (outward ? 1 : 2), i + (outward ? 2 : 1))
    this.fibres.push(i, ...normal)
  }

  finish(name: string, width: number, length: number) {
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    geom.setAttribute('color', new T.Float32BufferAttribute(this.tint, 3))
    geom.setAttribute('belt', new T.Float32BufferAttribute(this.belts, 1))
    geom.setAttribute('polish', new T.Float32BufferAttribute(this.gloss, 1))
    geom.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.joints, 4))
    geom.setAttribute('skinWeight', new T.Float32BufferAttribute(this.weights, 4))
    geom.setIndex(this.indices)
    geom.computeVertexNormals()
    const normal = geom.getAttribute('normal')
    for (let i = 0; i < this.fibres.length; i += 4) {
      const offset = this.fibres[i]
      for (let v = offset; v < offset + 3; v++)
        normal.setXYZ(v, this.fibres[i + 1], this.fibres[i + 2], this.fibres[i + 3])
    }
    const mesh = new T.SkinnedMesh(geom, surfaceMaterial())
    const bones = Array.from(this.ids.keys())
    for (const bone of bones) if (!bone.parent) mesh.add(bone)
    mesh.bind(new T.Skeleton(bones))
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.43, 0), Math.max(1, length * 0.85))
    this.root.add(mesh)
    contact(this.root, width, length)
    this.root.children[1].position.y = 0.007
    return this.root
  }
}
