import * as T from 'three'

export type P = [number, number, number]
export type Band = [height: number, xRadius: number, zRadius: number, z?: number, light?: number, x?: number]

const ink = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
// The extra attribute models retroreflective piping, enamel, glass, and signal lights
// in a single batch. A sky strip keeps the glass legible in unlit alleys.
ink.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'attribute float finish; varying float coating;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n coating = finish;')
  shader.fragmentShader =
    'varying float coating;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 eye = normalize(vViewPosition);
      vec3 ray = inverseTransformDirection(reflect(-eye, normal), viewMatrix);
      float rim = pow(1.0-max(0.0,dot(normal,eye)), 3.0);
      float height = smoothstep(-0.2,0.7,ray.y);
      vec3 band = mix(vec3(0.05,0.014,0.088), vec3(0.18,0.14,0.38), height);
      band += vec3(1.,.31,.14) * (1.-smoothstep(.0,.25,abs(ray.y-.2)));
      float gleam = pow(max(dot(ray, normalize(vec3(-.6,.25,-.6))),0.),42.);
      outgoingLight += diffuseColor.rgb * .14 + vec3(.09,.046,.16) * rim;
      outgoingLight += (band * (.34+rim*.75)+gleam*vec3(1.,.78,.5)) * clamp(coating,0.,1.);
      if (coating>.69 && coating<.92) {
        // A low-cost skyline probe for the tinted glass and chrome trim.
        float az = atan(ray.x,ray.z)*5.09;
        float tower = fract(sin(floor(az)*31.64+2.7)*4357.26);
        float sky = smoothstep(.1,.14,ray.y-tower*.49);
        float window = step(.58,fract(az*5.))*step(.58,fract(ray.y*24.));
        vec3 city = mix(vec3(.019,.017,.053),vec3(.115,.087,.17),tower);
        city += vec3(.54,.18,.062)*window*step(.74,tower);
        vec3 sunset = mix(vec3(.86,.21,.17),vec3(.15,.077,.28),smoothstep(.2,.8,ray.y));
        outgoingLight = mix(outgoingLight,mix(city,sunset,sky),.51);
      }
      outgoingLight += max(0.,coating-1.) * diffuseColor.rgb;
      #include <opaque_fragment>`
    )
}

const vec = new T.Vector3(),
  other = new T.Vector3(),
  tint = new T.Color()
const tau = Math.PI * 2

/** Append panels directly into one indexed, vertex-painted surface per model. */
export class Forms {
  private xyz: number[] = []
  private rgb: number[] = []
  private finish: number[] = []
  private elements: number[] = []
  private joints: number[] = []
  joint = 0

  private point(p: P, color: number, shine: number, value: number) {
    this.xyz.push(...p)
    tint.setHex(color)
    this.rgb.push(tint.r * value, tint.g * value, tint.b * value)
    this.finish.push(shine)
    this.joints.push(this.joint, 0, 0, 0)
    return this.finish.length - 1
  }

  panel(color: number, points: P[], shine = 0, values?: number[]) {
    const start = this.finish.length
    points.forEach((v, i) => this.point(v, color, shine, values?.[i] ?? 1))
    for (let i = 2; i < points.length; i++) this.elements.push(start, start + i - 1, start + i)
  }

  /** Smooth open cloth. Sample a shared grid so a fold can continue across
   * many quads without a crease or a closing face across the hem. */
  patch(
    c: number,
    columns: number,
    rows: number,
    at: (i: number, j: number) => P,
    shine = 0,
    light?: (i: number, j: number) => number
  ) {
    const stride = columns + 1
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= columns; i++) {
        const n = this.point(at(i, j), c, shine, light?.(i, j) ?? 1)
        if (i && j) this.elements.push(n - stride - 1, n - stride, n, n - stride - 1, n, n - 1)
      }
    }
  }

  /** A closed garment or hull with optional squared shoulders. */
  loft(c: number, x: number, bands: Band[], n = 10, exponent = 1, shine = 0, horizontal = false) {
    const start = this.finish.length
    const signed = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), exponent)
    bands.forEach(([y, width, depth, z = 0, value = 1, dx = 0], r) => {
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n
        const l = x + dx + width * signed(Math.cos(a)),
          h = z + depth * signed(Math.sin(a))
        const j = this.point(horizontal ? [l, h, y] : [l, y, h], c, shine, value)
        if (r) {
          const k = i === n - 1 ? j - i : j + 1
          this.elements.push(j - n, j, k, k, k - n, j - n)
        }
      }
    })
    const last = this.finish.length - n
    for (let i = 2; i < n; i++) this.elements.push(start, start + i - 1, start + i, last, last + i, last + i - 1)
  }

  ball(c: number, x: number, y: number, z: number, a: number, b: number, d: number, n = 8, shine = 0) {
    this.loft(
      c,
      x,
      [
        [y - b, 0.13 * a, 0.13 * d, z, 0.58],
        [y - 0.57 * b, 0.84 * a, 0.84 * d, z, 0.82],
        [y, a, d, z],
        [y + 0.66 * b, 0.8 * a, 0.8 * d, z, 1.04],
        [y + b, 0.14 * a, 0.14 * d, z],
      ],
      n,
      1,
      shine
    )
  }

  box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, shine = 0) {
    const a = x - w / 2,
      b = x + w / 2,
      l = y - h / 2,
      t = y + h / 2,
      u = z - d / 2,
      v = z + d / 2
    const p: P[] = [
      [a, l, u],
      [a, t, u],
      [b, t, u],
      [b, l, u],
      [a, l, v],
      [a, t, v],
      [b, t, v],
      [b, l, v],
    ]
    for (const face of [
      [0, 1, 2, 3],
      [7, 6, 5, 4],
      [4, 5, 1, 0],
      [3, 2, 6, 7],
      [1, 5, 6, 2],
      [4, 0, 3, 7],
    ])
      this.panel(
        c,
        face.map((i) => p[i]),
        shine,
        [0.85, 1, 1, 0.85]
      )
  }

  rod(c: number, from: P, to: P, r: number, n = 6, shine = 0, endRadius = r) {
    const direction = vec.fromArray(to).sub(other.fromArray(from)).normalize()
    const u = new T.Vector3(0, 1, 0)
    if (Math.abs(direction.y) > 0.9) u.set(1, 0, 0)
    u.cross(direction).normalize()
    const v = new T.Vector3().crossVectors(direction, u)
    const start = this.finish.length
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n,
        ca = Math.cos(a),
        sa = Math.sin(a)
      const dx = u.x * ca + v.x * sa,
        dy = u.y * ca + v.y * sa,
        dz = u.z * ca + v.z * sa
      const k = this.point([from[0] + r * dx, from[1] + r * dy, from[2] + r * dz], c, shine, 1)
      this.point([to[0] + endRadius * dx, to[1] + endRadius * dy, to[2] + endRadius * dz], c, shine, 1)
      const next = i === n - 1 ? start : k + 2
      this.elements.push(k, next, next + 1, k, next + 1, k + 1)
      if (i >= 2) this.elements.push(start, k, k - 2, start + 1, k - 1, k + 1)
    }
  }

  path(c: number, points: P[], r: number, shine = 0) {
    for (let i = 1; i < points.length; i++) this.rod(c, points[i - 1], points[i], r, 5, shine)
  }

  /** Vertices so far, to remember which belong to a panel. */
  get length() {
    return this.finish.length
  }

  geometry(rigged = false) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    g.setAttribute('finish', new T.Float32BufferAttribute(this.finish, 1))
    g.setIndex(this.elements)
    if (rigged) {
      const weights = new Float32Array(this.joints.length)
      for (let i = 0; i < weights.length; i += 4) weights[i] = 1
      g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
      g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.joints, 4))
    }
    g.computeVertexNormals()
    return g
  }
  mesh() {
    return new T.Mesh(this.geometry(), ink)
  }

  skin(bones: T.Bone[]) {
    const obj = new T.SkinnedMesh(this.geometry(true), ink)
    obj.add(bones[0])
    obj.bind(new T.Skeleton(bones))
    obj.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.48)
    return obj
  }
}

const size = 64
const data = new Uint8Array(size * size * 4)
for (let i = 0; i < size * size; i++) {
  const radius = ((((i % size) + 0.5) / size) * 2 - 1) ** 2 + (((Math.floor(i / size) + 0.5) / size) * 2 - 1) ** 2
  data.set([255, 255, 255, 255 * Math.max(0, 1 - radius) ** 2], i * 4)
}
const spot = new T.DataTexture(data, size, size)
spot.magFilter = T.LinearFilter
spot.needsUpdate = true
const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
const shade = new T.MeshBasicMaterial({
  map: spot,
  color: 0x100b1f,
  transparent: true,
  opacity: 0.85,
  depthWrite: false,
})
export function contact(root: T.Object3D, w: number, d: number) {
  const mesh = new T.Mesh(plane, shade)
  mesh.scale.set(w, 1, d)
  mesh.position.y = 0.042
  root.add(mesh)
  return mesh
}
export function glow(
  parent: T.Object3D,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  intensity = 0.72
) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: spot,
      color: c,
      transparent: true,
      opacity: intensity,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
  )
  sprite.position.set(x, y, z)
  sprite.scale.set(w, h, 1)
  parent.add(sprite)
  return sprite
}
