import * as T from 'three'
import { herringbone } from '../winter/wool.ts'

/** Reserve the nearest quarter of the depth buffer. The arms still occlude
 * each other correctly at a wall, and the emitter stays in world space. */
export function foreground(material: T.Material) {
  material.onBeforeCompile = (shader) => {
    const token =
      material instanceof T.SpriteMaterial
        ? 'gl_Position = projectionMatrix * mvPosition;'
        : '#include <project_vertex>'
    shader.vertexShader = shader.vertexShader.replace(
      token,
      token + '\n gl_Position.z = gl_Position.z*.25 - .75*gl_Position.w;'
    )
  }
}

// One small repeatable swatch keeps the pores and weave anchored to the
// moving garment. Mipmaps filter its threads during a fast jab.
function swatch() {
  const size = 128
  const pixels = new Uint8Array(size * size * 4)
  let seed = 3617
  for (let i = 0; i < size * size; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    const x = i % size,
      y = Math.floor(i / size)
    const thread = Math.sin((x + y) * Math.PI * 0.5) * Math.cos((y - x) * Math.PI * 0.25)
    pixels.set(
      [
        seed >>> 24,
        Math.round(128 + 118 * thread),
        Math.round(128 + 100 * Math.sin(x * Math.PI * 0.25)),
        herringbone(x, y),
      ],
      i * 4
    )
  }
  const map = new T.DataTexture(pixels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

/** Camera-local fill from the coils, plus a restrained reflection on the
 * raised glove seams. Markers in the finish attribute distinguish rib knit,
 * fleece, leather, brass and the luminous enamel in the same draw. */
export function surface() {
  const light = new T.Color(0)
  const origin = new T.Vector3()
  const cloth = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const map = swatch()
  foreground(cloth)
  const depth = cloth.onBeforeCompile
  cloth.onBeforeCompile = (shader, renderer) => {
    depth(shader, renderer)
    shader.uniforms.swatch = { value: map }
    shader.uniforms.coilColor = { value: light }
    shader.uniforms.coilPosition = { value: origin }
    const vary = 'varying vec4 fibre;\n'
    shader.vertexShader =
      vary +
      'attribute float finish;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n fibre = vec4(position,finish);'
      )
    shader.fragmentShader =
      vary +
      'uniform sampler2D swatch; uniform vec3 coilColor, coilPosition;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec2 warp=fibre.xy+vec2(.73,-.37)*fibre.z;
        vec4 fleck=texture2D(swatch,warp*6.92)-.5;
        float mottling=texture2D(swatch,warp*1.35).r-.5;
        float gloss=clamp(fibre.w,.0,1.);
        float textureMix=fibre.w< -6.5?.29*fleck.r+.54*fleck.a+.24*mottling:
          fibre.w< -2.?.67*fleck.r+.43*mottling:
          fibre.w< -.5?.28*fleck.g+.22*fleck.b:.28*fleck.r+.174*mottling;
        vec3 eye=normalize(vViewPosition);
        vec3 h=normalize(eye+vec3(-.32,.8,.44));
        float spec=pow(max(.0,dot(h,normal)),mix(12.,61.,gloss));
        float rim=pow(1.-clamp(dot(eye,normal),.0,1.),3.);
        vec3 lightDir=coilPosition+vViewPosition;
        float falloff=max(.0,dot(normal,normalize(lightDir)))/(1.+dot(lightDir,lightDir)*76.);
        outgoingLight+=diffuseColor.rgb*(vec3(.18,.16,.17)+coilColor*falloff*1.8);
        outgoingLight*=1.+textureMix;
        outgoingLight+=vec3(.65,.8,1.)*rim*(.032+gloss*.155)+vec3(1.,.94,.76)*spec*(.026+.31*gloss);
        outgoingLight+=coilColor*(.025+gloss*.18)*falloff;
        if(fibre.w>5.)outgoingLight=vec3(.11,.14,.19)+coilColor*2.74;
        else outgoingLight+=max(.0,fibre.w-1.)*diffuseColor.rgb;
        #include <opaque_fragment>
      `
      )
  }
  return { cloth, light, origin, swatch: map }
}
