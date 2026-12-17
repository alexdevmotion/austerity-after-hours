import * as T from 'three'
import { contact } from './forms.ts'
import { solePads } from './soles.ts'
import { shoePitch } from './summer/canvas.ts'

const bodyWidth = 1.14,
  bodyDepth = 0.86
const heels = [new T.Vector3(), new T.Vector3()]
const balls = [new T.Vector3(), new T.Vector3()]
const inverse = new T.Matrix4(),
  eye = new T.Vector3()
const shape = new T.Vector4()
const { smoothstep: smooth, clamp } = T.MathUtils

// The rubber soles of the canvas shoes and ring boots are rigid. Their
// two contact points live in the same frame used to cut the shoe uppers.
function rigid(pitch: number) {
  const turn = new T.Quaternion().setFromEuler(new T.Euler(pitch, 0, Math.PI, 'YXZ')).invert()
  return {
    heel: new T.Vector3(0, -0.104, -0.009).applyQuaternion(turn),
    ball: new T.Vector3(0, -0.104, 0.129).applyQuaternion(turn),
    width: 0.065,
  }
}
const canvas = rigid(shoePitch)
const boxing = rigid(-1.147)

let material: T.ShaderMaterial | undefined
function create(base: T.MeshBasicMaterial) {
  return new T.ShaderMaterial({
    name: 'Heel and toe contact',
    transparent: true,
    depthWrite: false,
    fog: true,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      shade: { value: base.color },
      spot: { value: base.map },
      shape: { value: shape },
      sink: { value: 0 },
      heelL: { value: heels[0] },
      ballL: { value: balls[0] },
      heelR: { value: heels[1] },
      ballR: { value: balls[1] },
    },
    vertexShader: `
      #include <fog_pars_vertex>
      uniform vec4 shape;
      uniform float sink;
      varying vec2 ground;
      void main() {
        vec3 p = position;
        p.xz *= shape.zw;
        p.y -= shape.x * sink;
        ground = p.xz * vec2(${bodyWidth},${bodyDepth});
        vec4 mvPosition = modelViewMatrix * vec4(p,1.);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      #include <fog_pars_fragment>
      uniform sampler2D spot;
      uniform vec3 shade, heelL, ballL, heelR, ballR;
      uniform vec4 shape;
      varying vec2 ground;

      // A rolling foot can be in contact at one end and airborne at
      // the other. Widen the penumbra as the sole leaves the ground.
      float sole(vec3 heel, vec3 ball, float aa) {
        vec2 axis = ball.xz - heel.xz;
        vec2 fromHeel = ground - heel.xz;
        float u = dot(fromHeel,axis)/max(.0001,dot(axis,axis));
        float t = clamp(u,0.,1.);
        float d = length(fromHeel - axis*t);
        // Continue the slope to the edge of each rounded cap. On toe-off
        // the toe can still be planted when the ball is already 4 cm up.
        float h = max(0.,mix(heel.y,ball.y,clamp(u,-.45,1.45)));
        float r = shape.y*(.946+.114*t);
        float blur = .043+aa+h*.47;
        float touch = 1.-smoothstep(r-.59*blur, r+1.31*blur, d);
        float air = 1.-smoothstep(.013, .186+.59*h+aa, d);
        return (touch*.628/(1.+31.*h) + air*.34/(1.+11.*h))*(1.-smoothstep(.078,.219,h));
      }
      void main() {
        float body = texture2D(spot,ground/vec2(${bodyWidth},${bodyDepth})+.5).a;
        float opacity = body * .85;
        if(shape.x>0.) {
          float aa = min(.035,.22*length(fwidth(ground)));
          float unshaded = (1.-sole(heelL,ballL,aa))*(1.-sole(heelR,ballR,aa));
          opacity = mix(opacity,1.-(1.-body*.49)*unshaded,shape.x);
        }
        gl_FragColor = vec4(shade,opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
}

/** One depth-tested quad per person. All actors share the same uniforms.
 * Update just before the draw, after this frame's bones and camera settle.
 * No second scene traversal or per-actor render target is necessary. */
export function soleShadow(root: T.Group, actor: T.Object3D, skeleton: T.Skeleton, standing: T.BufferGeometry) {
  const base = contact(root, bodyWidth, bodyDepth)
  const flat = base.material
  const shade = (material ??= create(flat))
  const shadow: T.Mesh = base
  shadow.name = 'Foot contact'
  let feet: { ankle: T.Matrix4; toe: T.Matrix4 }[] | undefined
  let shoe: typeof canvas | undefined
  let street: ReturnType<typeof solePads> | undefined
  shadow.onBeforeRender = (_renderer, _scene, camera, _geometry, current) => {
    if (current !== shade) return
    eye.setFromMatrixPosition(camera.matrixWorld)
    const m = root.matrixWorld.elements
    const d2 = (m[12] - eye.x) ** 2 + (m[13] - eye.y) ** 2 + (m[14] - eye.z) ** 2
    const detail = 1 - smooth(d2, 100, 324)
    shape.set(detail, 0, 1, 1)
    if (detail > 0) {
      inverse.copy(root.matrixWorld).invert()
      feet ??= ['Left', 'Right'].map((side) => ({
        ankle: skeleton.getBoneByName(side + 'Foot')!.matrixWorld,
        toe: skeleton.getBoneByName(side + 'ToeBase')!.matrixWorld,
      }))
      if (!shoe) street ??= solePads(standing, skeleton)
      const floor = shoe === boxing ? 0.037 : 0
      // Bring the near patch down to the tread. The painted rings rise
      // 8 mm above the boards, while an ordinary road only needs a bias.
      const clearance = floor ? 0.042 : 0.005 + 0.006 * smooth(root.position.y, 0.033, 0.052)
      shade.uniforms.sink.value = shadow.position.y - clearance
      for (let i = 0; i < 2; i++) {
        const pad = shoe ?? street![i]
        const { ankle, toe } = feet[i]
        const heel = heels[i].copy(pad.heel).applyMatrix4(ankle).applyMatrix4(inverse)
        const ball = balls[i]
          .copy(pad.ball)
          .applyMatrix4(shoe ? ankle : toe)
          .applyMatrix4(inverse)
        heel.y -= floor
        ball.y -= floor
        shape.y += pad.width * 0.5
        if (Math.min(heel.y, ball.y) - 0.45 * Math.abs(heel.y - ball.y) > 0.219) continue
        shape.z = Math.max(shape.z, ((Math.max(Math.abs(heel.x), Math.abs(ball.x)) + 0.255) * 2) / bodyWidth)
        shape.w = Math.max(shape.w, ((Math.max(Math.abs(heel.z), Math.abs(ball.z)) + 0.255) * 2) / bodyDepth)
      }
      shape.y = clamp(shape.y * actor.scale.x, 0.052, 0.082)
    }
    shade.uniformsNeedUpdate = true
  }
  function plant(standing: boolean, summer: boolean, ring: boolean) {
    shadow.material = standing ? shade : flat
    shoe = ring ? boxing : summer ? canvas : undefined
  }
  return { shadow, plant }
}
