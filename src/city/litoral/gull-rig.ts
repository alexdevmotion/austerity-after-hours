import * as T from 'three'

type Point = [number, number, number]
const snow = 0xfffcf4,
  dove = 0xb9c6d3,
  hood = 0x222334,
  bill = 0xe44532

// The bill points down -Z. Rest holds the folded silhouette and the
// last component identifies a joint (0 torso, 1 head, 2 wing).
export function gullRig(capacity: number) {
  const pos: number[] = [],
    color: number[] = [],
    rest: number[] = [],
    triangles: number[] = []
  const tint = new T.Color()
  function vertex(p: Point, paint: number, part = 0, folded: Point = p) {
    const n = pos.length / 3
    pos.push(...p)
    tint.setHex(paint).toArray(color, n * 3)
    rest.push(...folded, part)
    return n
  }
  function strip(a: number, b: number) {
    triangles.push(a, b, b + 1, a, b + 1, a + 1)
  }
  // Loft the chest and nape separately so a gull on the wreck can
  // watch a boat pass without moving its breast or folded feathers.
  function loft(part: number, rings: [number, number, number, number, number][]) {
    const count = 6
    for (let i = 0; i < rings.length; i++) {
      const [z, y, w, h, paint] = rings[i]
      for (let j = 0; j <= count; j++) {
        const a = (j * 2 * Math.PI) / count
        const n = vertex([Math.cos(a) * w, y + Math.sin(a) * h, z], paint === dove && j >= 3 ? snow : paint, part)
        if (i && j < count) strip(n - count - 1, n)
      }
    }
  }
  loft(0, [
    [-0.128, 0.015, 0.013, 0.018, snow],
    [-0.077, 0.002, 0.048, 0.052, snow],
    [-0.016, 0, 0.056, 0.055, dove],
    [0.075, 0.006, 0.04, 0.034, dove],
    [0.137, 0.013, 0.019, 0.011, snow],
  ])
  loft(1, [
    [-0.222, 0.022, 0.002, 0.003, bill],
    [-0.18, 0.03, 0.013, 0.011, bill],
    [-0.167, 0.032, 0.024, 0.024, hood],
    [-0.134, 0.034, 0.04, 0.042, hood],
    [-0.105, 0.029, 0.035, 0.037, hood],
    [-0.086, 0.026, 0.015, 0.024, snow],
  ])
  for (const s of [-1, 1]) {
    const eye = vertex([s * 0.039, 0.043, -0.131], snow, 1)
    vertex([s * 0.041, 0.032, -0.147], snow, 1)
    vertex([s * 0.04, 0.043, -0.153], snow, 1)
    triangles.push(eye, eye + 1, eye + 2)
    const foot = vertex([s * 0.017, -0.021, 0.013], bill)
    vertex([s * 0.016, -0.025, 0.112], bill, 0, [s * 0.017, -0.112, 0.022])
    vertex([s * 0.023, -0.026, 0.111], bill, 0, [s * 0.025, -0.111, 0.012])
    vertex([s * 0.021, -0.025, 0.127], bill, 0, [s * 0.022, -0.112, -0.022])
    triangles.push(foot, foot + 1, foot + 2, foot + 1, foot + 2, foot + 3)
    const tail = vertex([s * 0.024, 0.02, 0.078], dove)
    vertex([0, 0.021, 0.081], dove)
    vertex([s * 0.067, 0.007, 0.183], snow, 0, [s * 0.038, 0.016, 0.182])
    vertex([0, 0.017, 0.19], snow)
    strip(tail, tail + 2)
    // Each cross section runs from the leading edge, over the camber
    // and down to a white trailing edge. The hand sweeps back to a point.
    const wing = [
      [0.028, 0.019, -0.064, 0.089],
      [0.14, 0.051, -0.052, 0.086],
      [0.208, 0.067, -0.073, 0.067],
      [0.26, 0.072, -0.084, 0.052],
      [0.303, 0.067, -0.078, 0.057],
      [0.338, 0.057, -0.061, 0.067],
      [0.39, 0.033, -0.027, 0.088],
      [0.447, 0.014, 0.017, 0.1],
      [0.51, -0.003, 0.067, 0.117],
      [0.55, -0.009, 0.122, 0.128],
    ]
    for (let i = 0; i < wing.length; i++) {
      const [x, y, a, b] = wing[i],
        f = (x - 0.028) / 0.522
      for (let j = 0; j < 3; j++) {
        const chord = j === 1 ? 0.36 : j * 0.5
        const stowed: Point = [
          s * (0.047 + 0.017 * Math.sin(Math.PI * f) - 0.019 * f),
          0.034 - 0.058 * chord * (1 - 0.96 * f) - 0.017 * f,
          -0.055 + 0.247 * f + chord * 0.078 * (1 - 0.96 * f),
        ]
        const n = vertex(
          [s * x, y + (j === 1 ? 0.013 * (1 - f) : -0.012 * chord), a + (b - a) * chord],
          j === 2 || x > 0.39 ? snow : dove,
          2,
          stowed
        )
        if (i && j < 2) strip(n - 3, n)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.setAttribute('rest', new T.Float32BufferAttribute(rest, 4))
  geo.setIndex(triangles)
  geo.computeVertexNormals()
  geo.computeBoundingSphere()
  const pose = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('pose', pose)
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true })
  // Roll at the shoulder and independently rotate the primaries about
  // the wrist. The hand relaxes and sweeps aft on the recovery stroke.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `
      attribute vec4 pose, rest;
      varying float vanes;
      mat2 swing(float a){float c=cos(a), s=sin(a);return mat2(c,s,-s,c);}
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      bool resting=pose.z<0.;
      vanes=0.;
      vec3 transformed=resting?rest.xyz:position;
      if(rest.w==1.){
        transformed.xz=swing(pose.w)*(position.xz+vec2(0.,.11))-vec2(0.,.11);
        if(resting)transformed.y+=.013;
      }
      if(rest.w==2.&&!resting){
        vanes=smoothstep(.03,.31,abs(position.x));
        transformed.x=abs(position.x);
        if(transformed.x>.16){
          float blend=smoothstep(.16,.36,transformed.x);
          float arch=max(0.,.1-abs(transformed.x-.26));
          transformed.y+=.25*pose.y*arch*arch/.1;
          vec3 hand=transformed-vec3(.26,.072,-.084);
          hand.xz=swing(pose.z*blend)*hand.xz;
          hand.xy=swing(pose.y*blend)*hand.xy;
          transformed=vec3(.26,.072,-.084)+hand;
        }
        transformed.xy=vec2(.028,.019)+swing(pose.x)*(transformed.xy-vec2(.028,.019));
        transformed.x*=sign(position.x);
      }
    `
      )
    // Thin primaries transmit some sunlight. Keep the opaque shoulders
    // in the warm shadow of the body and pick up blue water beneath.
    shader.fragmentShader =
      'varying float vanes;\n' +
      shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `
      #include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        float back=max(0.,-dot(directionalLights[0].direction,normal));
        reflectedLight.indirectDiffuse+=vanes*diffuseColor.rgb*directionalLights[0].color*
          (vec3(.017,.044,.09)+vec3(.069,.085,.097)*back);
      #endif
    `
      )
  }
  const mesh = new T.InstancedMesh(geo, material, capacity)
  mesh.name = 'Pescăruși / Costinești'
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return { mesh, pose }
}
