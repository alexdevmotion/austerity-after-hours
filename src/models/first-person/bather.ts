import * as T from 'three'
import { Forms, type Band } from '../forms.ts'
import { bronze } from '../summer/wrists.ts'

const { smoothstep: smooth } = T.MathUtils

// A continuous skin from elbow to knuckles. The swimmer rolls his
// wrist while the forearm is still moving through the surface.
export function wetArm() {
  const f = new Forms()
  f.loft(
    bronze,
    0,
    [
      [-0.576, 0.051, 0.056, -0.006, 0.773, 0.012],
      [-0.439, 0.056, 0.059, -0.004, 0.925, 0.006],
      [-0.382, 0.056, 0.055, 0, 0.931],
      [-0.347, 0.052, 0.054, 0.001, 0.922, -0.003],
      [-0.316, 0.059, 0.058, 0.001, 0.948, -0.006],
      [-0.271, 0.063, 0.056, 0.001, 0.978, -0.008],
      [-0.237, 0.058, 0.054, 0.002, 0.961, -0.007],
      [-0.196, 0.052, 0.049, 0.001, 0.987, -0.006],
      [-0.132, 0.042, 0.04, 0, 1.012, -0.003],
      [-0.076, 0.035, 0.032, -0.001],
      [-0.041, 0.033, 0.026, -0.002, 0.967],
      [-0.023, 0.033, 0.024, -0.002, 0.938],
      [-0.012, 0.035, 0.023, -0.001, 0.973],
      [-0.005, 0.034, 0.022, -0.001, 1.011],
      [0.006, 0.034, 0.021, -0.001, 0.966],
      [0.016, 0.036, 0.022, -0.001, 0.973],
      [0.031, 0.041, 0.023, -0.001, 1.008, -0.002],
      [0.044, 0.045, 0.023, -0.002, 1.009, -0.002],
      [0.061, 0.046, 0.021, -0.001, 1.024, -0.001],
      [0.074, 0.046, 0.019, 0, 0.985],
      [0.082, 0.046, 0.018, 0, 1.041],
      [0.088, 0.045, 0.016, 0, 1.033],
      [0.095, 0.042, 0.013, -0.001, 0.929],
      [0.099, 0.039, 0.008, -0.003, 0.876],
    ],
    36,
    0.828
  )
  f.joint = 1
  f.loft(
    0xbb7552,
    0,
    [
      [0.012, 0.014, 0.013, -0.004, 0.76, -0.019],
      [0.026, 0.019, 0.016, -0.006, 0.94, -0.029],
      [0.041, 0.018, 0.016, -0.009, 0.963, -0.036],
      [0.053, 0.017, 0.015, -0.012, 1.026, -0.042],
      [0.071, 0.013, 0.013, -0.014, 0.942, -0.05],
      [0.084, 0.012, 0.013, -0.015, 0.988, -0.053],
      [0.092, 0.011, 0.012, -0.015, 0.927, -0.055],
      [0.101, 0.011, 0.011, -0.016, 1.036, -0.055],
      [0.111, 0.01, 0.01, -0.016, 1.041, -0.056],
      [0.118, 0.007, 0.007, -0.016, 0.972, -0.056],
      [0.121, 0.003, 0.003, -0.016, 0.933, -0.056],
    ],
    16,
    0.94
  )
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.0219
    const base = 0.081 - 0.0017 * (i - 1) ** 2
    const length = [0.091, 0.102, 0.095, 0.081][i]
    const fan = [-0.008, -0.001, 0.007, 0.015][i]
    const width = [0.0115, 0.0119, 0.011, 0.0097][i]
    const pad = (t: number) => 0.002 - 0.014 * t * t - 0.003 * (i - 1) ** 2
    const finger: Band[] = [
      [0, 1.03, 1.19, 1.014],
      [0.086, 1.044, 1.151, 1.036],
      [0.145, 1.031, 1.09, 0.901],
      [0.226, 0.955, 1.074, 0.96],
      [0.372, 0.918, 0.984, 0.933],
      [0.448, 0.957, 0.995, 1.018],
      [0.487, 0.924, 0.936, 0.913],
      [0.517, 0.93, 0.955, 0.954],
      [0.633, 0.856, 0.882, 0.921],
      [0.699, 0.829, 0.824, 0.941],
      [0.735, 0.881, 0.883, 0.985],
      [0.771, 0.846, 0.826, 0.949],
      [0.858, 0.794, 0.798, 1.021],
      [0.918, 0.748, 0.738, 1.029],
      [0.959, 0.624, 0.579, 1.014],
      [0.986, 0.401, 0.361, 0.991],
      [1, 0.159, 0.131, 0.931],
    ]
    f.loft(
      0xbd7654,
      x,
      finger.map(([t, rx, rz, tone]) => [base + length * t, rx * width, rz * width, pad(t), tone, fan * t]),
      14,
      0.854
    )
    const nail: Band[] = [
      [0.788, 0.318, 0.772],
      [0.821, 0.484, 0.786],
      [0.889, 0.527, 0.756],
      [0.943, 0.486, 0.635],
      [0.965, 0.317, 0.529],
    ]
    f.loft(
      0xe4ac8b,
      x,
      nail.map(([t, rx, z]) => [base + length * t, rx * width, 0.00127, pad(t) + z * width, 0.988, fan * t]),
      10,
      0.831
    )
  }
  const geo = f.geometry(true)
  const { position, skinWeight, skinIndex, color } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    const pad = skinIndex.getX(i) === 0
    const hand = smooth(y, -0.067, 0.032)
    const curl = smooth(y, 0.083, 0.162) * smooth(x, -0.051, -0.04)
    skinIndex.setXYZ(i, 0, 1, 2)
    skinWeight.setXYZ(i, 1 - hand, hand - curl, curl)
    if (pad && y > -0.121 && y < 0.106) {
      const rise = smooth(y, -0.124, 0.068) * (1 - smooth(y, 0.084, 0.106)) * smooth(z, -0.004, 0.012)
      const tendon = Math.cos((x / (0.02 + 0.027 * y) + 0.506) * Math.PI * 2)
      const knuckles = smooth(y, 0.059, 0.089) * (1 - smooth(y, 0.102, 0.106))
      const convex = 0.0024 - 0.0045 * (x / 0.046) ** 2
      position.setZ(i, z + rise * ((0.00131 + 0.0016 * knuckles) * tendon + convex))
      position.setY(i, y + knuckles * (0.0028 * tendon - 0.011 * (x / 0.046) ** 2))
      const shade = 0.97 + 0.049 * tendon * rise
      color.setXYZ(i, color.getX(i) * shade, color.getY(i) * shade, color.getZ(i) * shade)
    }
  }
  geo.computeVertexNormals()
  return geo
}

/** Use the existing skin swatch. Water breaks the long highlight into
 * small sunlit flecks and adds a cool reflected rim along the wet wrist. */
export function wetSkin(swatch: T.Texture) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.pores = { value: swatch }
    const vary = 'varying vec3 skinAt;\n'
    shader.vertexShader =
      vary + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n skinAt=position;')
    shader.fragmentShader =
      vary +
      'uniform sampler2D pores;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 uv=skinAt.xy+vec2(.65,-.66)*skinAt.z;
      float detail=texture2D(pores,uv*5.87).r-.5;
      float bead=texture2D(pores,uv*1.72).r;
      vec3 eye=normalize(vViewPosition);
      vec3 sun=normalize(eye+vec3(-.25,.84,.296));
      float sheen=pow(max(0.,dot(sun,normal)),32.);
      float rim=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
      outgoingLight*=.95+.244*detail+.092*bead;
      outgoingLight+=vec3(.11,.145,.186)*rim+vec3(1.,.954,.83)*sheen*(.082+.293*smoothstep(.72,.93,bead));
      #include <opaque_fragment>
    `
      )
  }
  return material
}
