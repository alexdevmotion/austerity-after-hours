// Lets Node build the drawn world without a browser: bundler imports become
// blank files, pictures stay empty and a canvas accepts every stroke. Import
// this before anything from src/render.
import { registerHooks } from 'node:module'
import * as T from 'three'

registerHooks({
  resolve(specifier, context, next) {
    if (/\?url$|\.css$/.test(specifier))
      return { url: 'data:text/javascript,export default ""', shortCircuit: true }
    try {
      return next(specifier, context)
    } catch (error) {
      if (error.code !== 'ERR_MODULE_NOT_FOUND' || !specifier.startsWith('.')) throw error
      return next(specifier + '.ts', context)
    }
  },
  load(url, context, next) {
    const file = next(url, context)
    if (!url.includes('/src/') || !file.source) return file
    const source = String(file.source).replace(
      /import\.meta\.glob(<[^>]*>)?\(/g,
      '((..._: unknown[]) => ({}) as Record<string, any>)('
    )
    return { ...file, source }
  },
})

const nothing = () => {}
const pen = () =>
  new Proxy(
    {},
    {
      get: (own, key) =>
        key in own
          ? own[key]
          : key === 'measureText'
            ? (text) => ({
                width: String(text).length * 10,
                actualBoundingBoxAscent: 8,
                actualBoundingBoxDescent: 2,
              })
            : key === 'getImageData' || key === 'createImageData'
              ? (x, y, w, h) => {
                  const [a, b] = key === 'getImageData' ? [w, h] : [x, y]
                  return { width: a, height: b, data: new Uint8ClampedArray(a * b * 4) }
                }
              : /^create.*(Gradient|Pattern)$/.test(String(key))
                ? () => ({ addColorStop: nothing, setTransform: nothing })
                : nothing,
      set: (own, key, value) => ((own[key] = value), true),
    }
  )
const element = () => {
  const node = {
    width: 1,
    height: 1,
    style: {},
    dataset: {},
    classList: { add: nothing, remove: nothing, toggle: nothing },
    addEventListener: nothing,
    append: nothing,
    appendChild: nothing,
    setAttribute: nothing,
    querySelector: element,
    querySelectorAll: () => [],
  }
  const context = Object.assign(pen(), { canvas: node })
  return Object.assign(node, { getContext: () => context })
}
/** Call after the imports: `src` decides at import that nothing is drawn. */
export function openPage() {
  globalThis.document ??= {
    createElement: element,
    createElementNS: element,
    querySelector: element,
    getElementById: element,
    addEventListener: nothing,
    body: element(),
    documentElement: element(),
  }
  globalThis.matchMedia ??= () => ({ matches: false, addEventListener: nothing })
  globalThis.window ??= globalThis
  globalThis.innerWidth ??= 1280
  globalThis.innerHeight ??= 720
}
T.TextureLoader.prototype.load = () => new T.Texture()

/** Every material made after this file was imported. */
export const materials = new Set()
Object.defineProperty(T.Material.prototype, 'name', {
  configurable: true,
  get() {
    return this._name
  },
  set(name) {
    this._name = name
    materials.add(this)
  },
})
