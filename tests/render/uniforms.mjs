import * as T from 'three'

const bases = {
  MeshLambertMaterial: 'lambert',
  MeshBasicMaterial: 'basic',
  MeshStandardMaterial: 'physical',
  MeshPhysicalMaterial: 'physical',
  PointsMaterial: 'points',
  SpriteMaterial: 'sprite',
  MeshDepthMaterial: 'depth',
}
const include = /^[ \t]*#include +<([\w\d./]+)>/gm
const expand = (text) => text.replace(include, (_, name) => expand(T.ShaderChunk[name] ?? ''))
const bare = (text) => text.replace(/\/\*[^]*?\*\/|\/\/.*$/gm, '')
/** What the patch itself declares: a name, its GLSL type and its length. */
function* declared(text) {
  for (const [, type, names] of bare(text).matchAll(
    /\buniform\s+(?:(?:highp|mediump|lowp)\s+)?(\w+)\s+([^;{]+);/g
  ))
    for (const one of names.split(',')) {
      const [, name, size] = /^\s*(\w+)\s*(?:\[([^\]]+)\])?\s*$/.exec(one) ?? []
      if (name) yield { type, name, size: size && Number(size) }
    }
}
const widths = { vec2: 2, vec3: 3, vec4: 4, mat2: 4, mat3: 9, mat4: 16, float: 1 }
/** The GLSL type Three will upload a value as, or a count of plain numbers. */
function typeOf(v) {
  if (typeof v === 'number') return 'float'
  if (typeof v === 'boolean') return 'bool'
  if (v?.isTexture)
    return v.isDataArrayTexture
      ? 'sampler2DArray'
      : v.isData3DTexture
        ? 'sampler3D'
        : v.isCubeTexture
          ? 'samplerCube'
          : 'sampler2D'
  if (v?.isVector2) return 'vec2'
  if (v?.isVector3 || v?.isColor) return 'vec3'
  if (v?.isVector4 || v?.isQuaternion) return 'vec4'
  if (v?.isMatrix3) return 'mat3'
  if (v?.isMatrix4) return 'mat4'
}
function fits(type, size, value) {
  // Filled in before the first draw, like a photograph that is still on its way.
  if (value === null) return true
  if (value === undefined) return false
  if (type.startsWith('sampler2DShadow')) return !!value.isTexture
  if (Array.isArray(value) || ArrayBuffer.isView(value)) {
    if (typeof value[0] === 'number') return value.length === widths[type] * (size ?? 1)
    return (!size || value.length === size) && value.every((v) => fits(type, undefined, v))
  }
  const is = typeOf(value)
  return is === type || (type === 'int' && is === 'float') || (type === 'bool' && is === 'float')
}

/** Every uniform of a material whose value cannot be what its shader declares.
 * WebGL refuses such an upload without stopping the draw, so the uniform stays
 * at zero: that is how a road turns black. */
export function faults(material) {
  let { uniforms, vertexShader, fragmentShader } = material
  if (!material.isShaderMaterial) {
    if (material.onBeforeCompile === T.Material.prototype.onBeforeCompile) return []
    const base = T.ShaderLib[bases[material.type]]
    const shader = {
      uniforms: T.UniformsUtils.clone(base.uniforms),
      vertexShader: base.vertexShader,
      fragmentShader: base.fragmentShader,
      defines: {},
    }
    material.onBeforeCompile(shader, {})
    ;({ uniforms, vertexShader, fragmentShader } = shader)
  }
  const out = []
  for (const stage of [vertexShader, fragmentShader]) {
    const whole = bare(expand(stage))
    for (const { type, name, size } of declared(stage)) {
      // Declared for a branch that this material never compiles.
      if ((whole.match(new RegExp('\\b' + name + '\\b', 'g'))?.length ?? 0) < 2) continue
      const u = uniforms[name]
      if (!u) out.push(`${type} ${name} has no value`)
      else if (!fits(type, size, u.value))
        out.push(
          `${type}${size ? `[${size}]` : ''} ${name} is fed ${typeOf(u.value) ?? (u.value === null ? 'null' : u.value?.length)}`
        )
    }
  }
  return out
}
