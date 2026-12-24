import * as T from 'three'

/** 1 while the camera follows the player from behind, 0 for every view that
 * may look someone in the eye. */
export const passingBy = { value: 0 }
const prepared = new WeakSet<T.Material>()

/** Dissolve anyone who walks into the camera, instead of filling the screen
 * with the back of their head. Their shadow stays on the pavement. */
export function dissolve(person: T.Object3D) {
  person.traverse((part) => {
    if (!(part instanceof T.Mesh)) return
    for (const material of [part.material].flat()) {
      if (!(material instanceof T.MeshStandardMaterial) || prepared.has(material)) continue
      prepared.add(material)
      const compile = material.onBeforeCompile
      const key = material.customProgramCacheKey()
      material.customProgramCacheKey = () => key + ' / dissolves'
      material.onBeforeCompile = (shader, renderer) => {
        compile.call(material, shader, renderer)
        // A garment may extend the shader of the suit below it.
        if (shader.uniforms.uPassingBy) return
        shader.uniforms.uPassingBy = passingBy
        // Measure to the whole body. Fading by depth would open up the back
        // of a head and show the inside of the face.
        shader.vertexShader =
          'varying float vGap;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            `#include <project_vertex>
            vec3 gap=cameraPosition-modelMatrix[3].xyz;
            gap.y=max(0.,gap.y-1.6);
            vGap=length(gap);`
          )
        shader.fragmentShader =
          'uniform float uPassingBy; varying float vGap;\n' +
          shader.fragmentShader.replace(
            '#include <clipping_planes_fragment>',
            `#include <clipping_planes_fragment>
            if(uPassingBy>0. && vGap<1.3) {
              float dots=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
              if(dots>=smoothstep(.65,1.3,vGap)) discard;
            }`
          )
      }
    }
  })
}
