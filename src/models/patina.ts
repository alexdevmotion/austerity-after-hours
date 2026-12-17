import * as T from 'three'
import { foreground } from './first-person/surface.ts'

let patina: T.DataTexture | undefined
const finishes: T.MeshStandardMaterial[] = []

function swatch() {
  const size = 128,
    pixels = new Uint8Array(size * size * 4)
  let seed = 381
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 24
  for (let i = 0; i < pixels.length; i += 4) pixels.set([rand(), rand(), rand(), 255], i)
  const texture = new T.DataTexture(pixels, size, size)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.needsUpdate = true
  return texture
}

function metal(near: boolean) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })
  if (near) foreground(mat)
  const depth = mat.onBeforeCompile
  mat.onBeforeCompile = (shader, renderer) => {
    if (near) depth(shader, renderer)
    shader.uniforms.uPatina = { value: (patina ??= swatch()) }
    const both = 'varying vec4 vDie;\n'
    shader.vertexShader =
      both +
      'attribute float finish;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vDie=vec4(position,finish);'
      )
    shader.fragmentShader =
      both +
      'uniform sampler2D uPatina;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        float enamel=1.-step(-.75,vDie.w);
        vec2 st=mix(vDie.xy+vDie.z*vec2(.73,.38),vec2(vDie.z,.85*vDie.y+.47*vDie.x),enamel);
        vec3 chips=texture2D(uPatina,st*3.6).rgb;
        float grain=texture2D(uPatina,st*vec2(4.32,68.)).r;
        float stain=texture2D(uPatina,st*.92).b;
        float rim=smoothstep(.0076,.0124,abs(vDie.x));
        float bare=smoothstep(.78,.89,.53*stain+.47*chips.b+(.22-.098*enamel)*rim);
        float painted=(1.-step(0.,vDie.w))*(1.-bare);
        float gleam=mix(max(.67*bare,vDie.w),.28,painted);
        float rust=(1.-smoothstep(.085,.29,.45*chips.g+.55*stain))*(1.-smoothstep(.6,.81,gleam));
        if(vDie.w<0.)diffuseColor.rgb=mix(vec3(.29,.284,.249),diffuseColor.rgb,painted);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.183,.062,.025),rust*.64);
        diffuseColor.rgb*=.72+.21*stain+.15*grain+.13*chips.r;
      `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(.827-.74*gleam+.245*(grain-.5)+.19*rust,.19,.92);
      `
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `
        #include <metalnessmap_fragment>
        metalnessFactor=.48*smoothstep(.27,.75,gleam);
      `
        )
        .replace(
          '#include <opaque_fragment>',
          `
        vec3 eye=normalize(vViewPosition);
        vec3 sky=reflect(-eye,normal);
        float fresnel=pow(1.-clamp(dot(eye,normal),.0,1.),3.);
        float strip=1.-smoothstep(.03,.25,abs(dot(sky,vec3(.45,.87,.19))-.26));
        float edgeLight=pow(max(0.,dot(normal,normalize(eye+vec3(-.6,.68,.44)))),43.);
        vec3 shop=mix(vec3(.095,.049,.026),vec3(.24,.32,.41),smoothstep(-.4,.74,sky.y));
        outgoingLight+=diffuseColor.rgb*.14+(shop*(.29+strip*.81+.91*fresnel)+vec3(.93,.83,.66)*edgeLight)*gleam;
        #include <opaque_fragment>
      `
        )
  }
  // Both materials share the casting but only the eye camera compresses depth.
  mat.customProgramCacheKey = () => (near ? 'patina / foreground' : 'patina / world')
  return mat
}

/** Shared oxidised metal and chipped enamel. Negative finish marks painted faces. */
export function patinaMetal(firstPerson: boolean) {
  return (finishes[Number(firstPerson)] ??= metal(firstPerson))
}
