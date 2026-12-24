/** Opaque surfaces leave their mirror strength in the alpha of the scene
 * target: 1 is dull, 0 is a still puddle. Film traces the reflection from
 * the finished picture. Glass, smoke and people drawn on top put the 1 back
 * by themselves. Append this after `#include <opaque_fragment>`, or at the
 * end of a ShaderMaterial. `mirror` is any GLSL float expression, 0 to 1. */
export const gloss = (mirror: string) => `\n gl_FragColor.a=1.-clamp(${mirror},0.,1.);\n`
