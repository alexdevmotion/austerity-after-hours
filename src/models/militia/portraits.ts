import * as T from 'three'
import { ageHead } from '../portrait.ts'

// One extra shape across the whole patrol. The same displacement field is
// used with different weights, including the narrower jaw at the other end.
export function jaw(mesh: T.SkinnedMesh) {
  const { bones, boneInverses } = mesh.skeleton
  const head = boneInverses[bones.findIndex((b) => b.name === 'Head')],
    back = head.clone().invert()
  const { position, uv1 } = mesh.geometry.attributes
  const map = new T.Float32BufferAttribute(new Float32Array(position.count * 3), 3)
  const v = new T.Vector3(),
    p = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(uv1.getX(i) - 0.31) > 0.01 || position.getY(i) < 0.71) continue
    p.fromBufferAttribute(position, i)
    v.copy(p).applyMatrix4(head)
    if (v.y > 0.026 || v.z < 0.02) continue
    const weight = T.MathUtils.smoothstep(0.026 - v.y, 0, 0.03)
    ageHead(v, true)
    const lower = T.MathUtils.smoothstep(-v.y, 0.032, 0.069)
    v.z += lower * 0.003
    v.y -= lower * 0.005
    v.x *= 1 + lower * 0.069
    v.applyMatrix4(back).sub(p).multiplyScalar(weight)
    map.setXYZ(i, v.x, v.y, v.z)
  }
  map.name = 'Service portrait'
  return map
}

// Work in the skin's rest frame so the edge of the moustache stays on the
// upper lip when talking or reacting. Strands merge at street distance.
export const whiskers = `
  if (skin>.5 && vHead.z>.052 && vHead.y<.03) {
    float x=abs(vHead.x);
    float jawShade=smoothstep(.005,.04,.62*x-.01-vHead.y);
    float jawFade=1.-smoothstep(.064,.101,x);
    float stubble=jawShade*jawFade*uService.y;
    diffuseColor.rgb*=1.-stubble*(.71+.28*thread.g);
    if(uService.x>.0 && x<.048) {
      float tip=x/uService.x;
      float curve=tip*tip;
      float strand=texture2D(uWeave,vec2(x*19.-vHead.y*8.,vHead.y*1.95)).r;
      float split=1.-smoothstep(.0,.005,x);
      float centre=-.019-.01*curve-.007*curve*curve-.0016*split;
      float shape=(vHead.y-centre+.0016*curve*strand);
      float radius=(.0063+.0017*sin(4.32*tip))*(1.-.49*split);
      radius+=.0013*closeUp*(strand-.44);
      float dy=abs(shape)-radius;
      float feather=max(.0006,min(.003,fwidth(vHead.y)*.65));
      float coverage=(1.-smoothstep(-feather,feather,dy))*(1.-smoothstep(.84,1.,tip));
      vec3 fibre=uHair*(.47+.63*strand+.28*shape/.007)+vec3(.006,.004,.002);
      diffuseColor.rgb=mix(diffuseColor.rgb,fibre,coverage*smoothstep(.078,.097,vHead.z));
    }
  }
  if(skin>.5) diffuseColor.rgb*=vec3(1.+.135*uService.z,1.+.096*uService.z,1.+.051*uService.z);
  if(eyes>.5) diffuseColor.rgb*=.71;
`
