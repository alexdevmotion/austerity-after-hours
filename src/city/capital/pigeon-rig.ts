import * as T from 'three'

// All measurements are in metres, with the bill pointing along -Z. The
// bind pose has both wings outstretched. Each wrist folds independently.
type V = [number, number, number]
type Rib = [number, number, number, number, number, number, number?]

const blue = 0x8895a4,
  ash = 0xbfc6ce,
  slate = 0x495464,
  ink = 0x202736,
  pearl = 0xf1eddd,
  foot = 0xe07063

// Two staggered rows of scalloped feather tips. Mipmaps let the delicate
// shaft and shadow merge into the base colour at normal walking distance.
function plumage() {
  const n = 96,
    data = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    const x = (((i % n) + 0.5) * 2) / n,
      y = ((Math.floor(i / n) + 0.5) * 2) / n
    let brightness = 0.95
    for (let row = -1; row <= 2; row++) {
      const u = ((x + 2.5 + row * 0.5) % 1) - 0.5
      const tip = y - row - 0.72 + 1.24 * u * u
      const edge = Math.max(0, 1 - Math.abs(tip) * 14)
      const vane = Math.max(0, 1 - 4 * u * u)
      brightness -= 0.218 * edge * (0.5 + 0.5 * vane)
      if (tip < 0 && tip > -0.8) {
        brightness += 0.058 * vane - 0.101 * Math.max(0, 1 - Math.abs(u) * 17)
        brightness += 0.021 * Math.sin((tip + Math.abs(u) * 0.91) * 94)
      }
    }
    const shade = Math.round(255 * Math.min(1, brightness))
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = shade
    data[i * 4 + 3] = 255
  }
  const map = new T.DataTexture(data, n, n)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.needsUpdate = true
  return map
}

function pigeonSkin() {
  const positions: number[] = [],
    colors: number[] = [],
    faces: number[] = []
  const joints: number[] = [],
    weights: number[] = []
  const uv: number[] = []
  const bones: T.Bone[] = []
  const tint = new T.Color()
  function joint(name: string, parent: number, x: number, y: number, z: number) {
    const node = new T.Bone()
    node.name = name
    node.position.set(x, y, z)
    if (parent >= 0) bones[parent].add(node)
    return bones.push(node) - 1
  }
  function point(a: number, v: V, color: number, b = a, mix = 0) {
    const i = positions.length / 3
    positions.push(...v)
    uv.push(0.132, 0.12)
    tint.setHex(color)
    colors.push(tint.r, tint.g, tint.b)
    joints.push(a, b, 0, 0)
    weights.push(1 - mix, mix, 0, 0)
    return i
  }
  function coat(first: number, wing = false) {
    for (let k = first; k < positions.length; k += 3) {
      const x = positions[k],
        y = positions[k + 1],
        z = positions[k + 2],
        j = (k / 3) * 2
      if (y > 0.204) continue
      uv[j] = wing ? z * 23 : x * 22 + z * 13
      uv[j + 1] = wing ? Math.abs(x) * 17 + z * 3 : -y * 25 + z * 7
    }
  }
  // Loft elliptical sections along a local axis. The final field weights
  // a section to the next joint, so the neck, shoulder and ankle flex.
  function loft(axis: number, a: number, count: number, ribs: Rib[], b = a, nape?: number) {
    let previous = -1
    const collar = nape !== undefined ? new T.Color(nape) : undefined
    for (const [u, v, w, r, s, color, mix] of ribs) {
      const offset = positions.length / 3
      for (let j = 0; j < count; j++) {
        const angle = (Math.PI * 2 * j) / count
        const x = v + r * Math.cos(angle),
          y = w + s * Math.sin(angle)
        const throat = collar && u > 0.13 && u < 0.199 ? Math.cos(angle) ** 2 : 0
        const i = point(
          a,
          axis === 0 ? [u, x, y] : axis === 1 ? [x, u - 0.0058 * throat, y] : [x, y, u],
          color,
          b,
          mix
        )
        if (collar && u > 0.13 && u < 0.199) {
          // Keep the saturated patches on the sides of the throat. The
          // blue-grey cap continues down the nape and under the bill.
          const sheen = 0.24 + 0.76 * throat
          tint.lerp(collar, 1 - sheen)
          colors[i * 3] = tint.r
          colors[i * 3 + 1] = tint.g
          colors[i * 3 + 2] = tint.b
        }
      }
      for (let j = 0; j < count; j++) {
        const k = (j + 1) % count
        if (previous >= 0) faces.push(previous + j, previous + k, offset + k, previous + j, offset + k, offset + j)
        else if (j > 0 && j < count - 1) faces.push(offset, offset + j + 1, offset + j)
      }
      previous = offset
    }
    for (let i = 1; i < count - 1; i++) faces.push(previous, previous + i, previous + i + 1)
  }

  // Layered vanes with a narrow ridge down the shaft. A dark terminal bar
  // across the tail joins up when the feathers fan out for landing.
  function feather(bone: number, from: V, to: V, half: number, color: number, tip: number) {
    const dx = to[0] - from[0],
      dz = to[2] - from[2]
    const len = Math.hypot(dx, dz)
    const v = (t: number, side: number, y: number, c: number) =>
      point(
        bone,
        [
          from[0] + t * dx - (side * half * dz) / len,
          from[1] + (to[1] - from[1]) * t + y,
          from[2] + t * dz + (side * half * dx) / len,
        ],
        c
      )
    const base = v(0, 0, 0, color)
    const l = v(0.24, -1, 0, color),
      r = v(0.24, 1, 0, color),
      ridge = v(0.58, 0, 0.0036, color)
    const u = v(0.83, -0.83, 0, tip),
      w = v(0.83, 0.83, 0, tip),
      peak = v(1, 0, 0, tip)
    faces.push(base, l, ridge, base, ridge, r, l, u, ridge, ridge, w, r, u, peak, ridge, ridge, peak, w)
  }

  function build(i: number) {
    const root = joint('Pigeon ' + (i + 1), -1, 0, 0, 0)
    const body = joint('Breast', root, 0, 0.117, 0)
    const head = joint('Head', body, 0, 0.1, -0.077)
    const tail = joint('Tail', body, 0, 0.003, 0.065)
    const [mantle, saddle, nape, bar] = [
      [blue, ash, slate, ink],
      [0x899093, 0xd1cdc4, 0x53555c, 0x303342],
      [0x727c8a, 0x949eac, 0x343b49, 0x1e222b],
      [0xad8366, 0xc9a48d, 0x695856, 0x704734],
      [0x778698, 0xb0beca, 0x425262, 0x252936],
      [0xb2b5ba, 0xe6e1d7, 0x787781, 0x535967],
    ][i % 6]
    const breast = positions.length
    loft(2, body, 10, [
      [-0.096, 0, 0.14, 0.012, 0.02, nape],
      [-0.077, 0, 0.127, 0.043, 0.049, nape],
      [-0.05, 0, 0.117, 0.055, 0.064, mantle],
      [-0.01, 0, 0.113, 0.061, 0.067, mantle],
      [0.036, 0, 0.114, 0.055, 0.055, saddle],
      [0.072, 0, 0.115, 0.041, 0.039, saddle],
      [0.114, 0, 0.111, 0.022, 0.02, i === 2 ? mantle : pearl],
      [0.14, 0, 0.103, 0.015, 0.008, slate],
    ])
    // The purple gorget, blue nape and green collar have different
    // widths around the throat. The head can reach the ground to feed.
    loft(
      1,
      body,
      14,
      [
        [0.09, 0, -0.035, 0.037, 0.039, mantle, 0],
        [0.116, 0, -0.053, 0.05, 0.05, nape, 0.014],
        [0.139, 0, -0.056, 0.05, 0.052, nape, 0.036],
        [0.153, 0, -0.058, 0.047, 0.05, 0x594667, 0.118],
        [0.163, 0, -0.062, 0.044, 0.047, 0x783c6a, 0.223],
        [0.171, 0, -0.067, 0.041, 0.044, 0x364966, 0.34],
        [0.183, 0, -0.07, 0.037, 0.039, 0x16645e, 0.49],
        [0.192, 0, -0.074, 0.034, 0.037, 0x32877d, 0.703],
        [0.199, 0, -0.076, 0.033, 0.036, nape, 0.893],
        [0.206, 0, -0.078, 0.034, 0.039, nape, 1],
        [0.22, 0, -0.078, 0.035, 0.041, nape, 1],
        [0.236, 0, -0.078, 0.031, 0.036, nape, 1],
        [0.246, 0, -0.076, 0.022, 0.026, mantle, 1],
        [0.25, 0, -0.075, 0.011, 0.013, mantle, 1],
      ],
      head,
      nape
    )
    coat(breast)
    loft(2, head, 6, [
      [-0.112, 0, 0.211, 0.011, 0.009, ink],
      [-0.13, 0, 0.208, 0.007, 0.006, 0x393844],
      [-0.146, 0, 0.203, 0.001, 0.001, ink],
    ])
    loft(2, head, 6, [
      [-0.112, 0, 0.219, 0.011, 0.009, pearl],
      [-0.123, 0, 0.218, 0.009, 0.006, 0xe2ddd6],
      [-0.13, 0, 0.214, 0.005, 0.002, 0xb4a9a0],
    ])
    for (let n = -4; n <= 4; n++) {
      const c = n === 0 ? slate : n % 2 ? mantle : blue
      feather(
        tail,
        [n * 0.004, 0.127, 0.064],
        [n * 0.011, 0.091 - 0.00044 * n * n, 0.208 - 0.001 * n * n],
        0.0082,
        c,
        bar
      )
    }
    const sides = [-1, 1].map((s) => {
      const shoulder = joint(s < 0 ? 'Left shoulder' : 'Right shoulder', body, s * 0.054, 0.025, -0.048)
      const hand = joint(s < 0 ? 'Left primaries' : 'Right primaries', shoulder, s * 0.115, 0.001, 0)
      const cover = joint(s < 0 ? 'Left secondaries' : 'Right secondaries', shoulder, s * 0.026, 0.002, 0.058)
      const toes = joint(s < 0 ? 'Left ankle' : 'Right ankle', root, s * 0.018, 0.011, 0.008)
      loft(0, head, 9, [
        [s * 0.029, 0.22, -0.093, 0.0087, 0.0086, bar],
        [s * 0.034, 0.22, -0.093, 0.0074, 0.0074, 0xd8822b],
        [s * 0.035, 0.22, -0.093, 0.0058, 0.0058, 0xf2ab37],
        [s * 0.0359, 0.22, -0.093, 0.0038, 0.0038, 0x0b1115],
        [s * 0.0366, 0.22, -0.093, 0.0027, 0.0027, 0x090c13],
      ])
      loft(0, head, 5, [
        [s * 0.0365, 0.2216, -0.0942, 0.0012, 0.0012, pearl],
        [s * 0.0372, 0.2216, -0.0942, 0.0007, 0.0007, pearl],
      ])
      const x = s * 0.018
      loft(
        1,
        body,
        5,
        [
          [0.078, x, 0.009, 0.011, 0.014, mantle, 0],
          [0.051, x, 0.019, 0.0052, 0.0061, 0x8e4951, 0.36],
          [0.041, x, 0.02, 0.0043, 0.0044, foot, 0.47],
          [0.024, x, 0.011, 0.0036, 0.0038, 0xc35449, 0.82],
          [0.009, x, 0.008, 0.004, 0.004, foot, 1],
        ],
        toes
      )
      for (const n of [-1, 0, 1, 2]) {
        const d = n === 2 ? 0.028 : n === 0 ? -0.029 : -0.019
        const u = x + (n === 2 ? s * 0.004 : 0.0125 * n)
        loft(2, toes, 4, [
          [0.009, x, 0.008, 0.0034, 0.0032, foot],
          [d * 0.75, u, 0.005, 0.0025, 0.0029, 0xc34e4c],
          [d, u, 0.003, 0.0009, 0.0015, 0x6a3640],
        ])
      }
      const mantleStart = positions.length
      loft(
        0,
        shoulder,
        8,
        [
          [s * 0.036, 0.139, -0.016, 0.009, 0.03, mantle, 0],
          [s * 0.054, 0.143, -0.019, 0.018, 0.056, saddle, 0],
          [s * 0.084, 0.144, -0.016, 0.021, 0.068, saddle, 0],
          [s * 0.124, 0.144, -0.016, 0.019, 0.074, saddle, 0],
          [s * 0.131, 0.144, -0.015, 0.018, 0.074, bar, 0.032],
          [s * 0.145, 0.144, -0.015, 0.017, 0.074, bar, 0.15],
          [s * 0.152, 0.144, -0.016, 0.016, 0.072, saddle, 0.23],
          [s * 0.169, 0.144, -0.018, 0.015, 0.069, saddle, 0.5],
          [s * 0.178, 0.144, -0.018, 0.014, 0.068, bar, 0.7],
          [s * 0.189, 0.144, -0.019, 0.013, 0.065, bar, 0.91],
          [s * 0.2, 0.143, -0.022, 0.011, 0.062, mantle, 1],
          [s * 0.249, 0.141, -0.032, 0.008, 0.048, mantle, 1],
          [s * 0.285, 0.139, -0.038, 0.003, 0.021, slate, 1],
        ],
        hand
      )
      coat(mantleStart, true)
      for (let j = 0; j < 7; j++) {
        const u = 0.067 + j * 0.014
        feather(
          cover,
          [s * u, 0.144, 0.009],
          [s * (u + 0.042), 0.138, 0.108 - 0.0015 * (j - 2) ** 2],
          0.013,
          j % 2 ? mantle : saddle,
          bar
        )
      }
      for (let j = 0; j < 10; j++) {
        const u = j / 9
        feather(
          hand,
          [s * (0.215 - 0.029 * u), 0.14 - u * 0.003, -0.076 + 0.097 * u],
          [s * (0.347 - 0.107 * u * u), 0.133 - 0.01 * u, -0.065 + 0.162 * u],
          0.0146,
          j % 2 ? slate : mantle,
          bar
        )
      }
      return { s, wing: bones[shoulder], hand: bones[hand], cover: bones[cover], foot: bones[toes] }
    })
    return { root: bones[root], body: bones[body], head: bones[head], tail: bones[tail], sides }
  }
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setIndex(faces)
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    geo.computeVertexNormals()
    const mesh = new T.SkinnedMesh(
      geo,
      new T.MeshPhongMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        specular: 0x15191e,
        shininess: 18,
        map: plumage(),
      })
    )
    mesh.name = 'Porumbei'
    for (const bone of bones) if (!bone.parent) mesh.add(bone)
    mesh.bind(new T.Skeleton(bones))
    // Bounds cover both landings and the highest wingtip in a turn.
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 1.8, 0), 11)
    return mesh
  }
  return { build, finish }
}

// Feather the foot shadows into wet stone without another texture.
function contact(count: number) {
  const vertices: number[] = [0, 0, 0],
    colors: number[] = [0.019, 0.015, 0.032, 0.55],
    faces: number[] = []
  for (let i = 0; i < 12; i++) {
    const a = (2 * Math.PI * i) / 12
    vertices.push(Math.cos(a), 0, Math.sin(a))
    colors.push(0.02, 0.015, 0.03, 0)
    faces.push(0, 1 + ((i + 1) % 12), i + 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  geo.setIndex(faces)
  const mesh = new T.InstancedMesh(
    geo,
    new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
    count
  )
  mesh.name = 'Umbre pe pavaj'
  mesh.boundingSphere = new T.Sphere(new T.Vector3(), 11)
  return mesh
}

export function pigeonRig(count: number) {
  const skin = pigeonSkin()
  const birds = Array.from({ length: count }, (_, i) => skin.build(i))
  const root = new T.Group()
  root.name = 'Porumbeii din piață'
  const shadows = contact(count)
  root.add(skin.finish(), shadows)
  return { root, birds, shadows }
}
