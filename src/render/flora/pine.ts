import * as T from 'three'
import { creeper } from '../../models/flora/grow.ts'
import { kinds } from '../../models/flora/species.ts'
import { plantMaterial } from './shade.ts'

const kin = kinds.indexOf('spruce')
let shared: { geometry: T.BufferGeometry; material: T.Material } | undefined
/** Prostrate mountain pine for an ordinary `InstancedMesh`: about two units
 * across and one high, with its foot at the origin. */
export function mountainPine() {
  return (shared ??= {
    geometry: creeper(),
    material: plantMaterial(
      'near',
      {
        head: 'attribute vec4 grain,trait;\n',
        place: `
 vec3 at=instanceMatrix[3].xyz;
 float seed=fract(dot(at.xz,vec2(.371,.717)));
 vec3 worldPoint=blow(position,vec3(at.x,0.,at.z),1.,trait.w);
 vec3 worldNormal=normal.xyz;
 vGrain=normalMatrix*(mat3(instanceMatrix)*grain.xyz);
 vLeaf=uv;
 vCard=vec4(trait.xyz,thin[${kin}]);
 vCool=autumn(${kin},.1)*(.95+.35*seed);vWarm=autumn(${kin},.5+.5*seed)*vec3(1.5,1.35,1.);
 vBark=barks[${kin}];
 vFade=vec2(1.,0.);
`,
      },
      {},
      'pine'
    ),
  })
}
