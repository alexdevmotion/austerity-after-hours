/** Order of the photographed layers. The shaders use these numbers. */
export const layers = [
  'plaster',
  'concrete',
  'aggregate',
  'brick',
  'ruin',
  'marble',
  'terrazzo',
  'tiles',
  'enamel',
  'rust',
  'oak',
  'planks',
  'snow',
  'weather',
] as const
export type Layer = (typeof layers)[number]

const files =
  typeof document === 'undefined'
    ? {}
    : import.meta.glob<string>('./textures/walls/*.webp', { eager: true, query: '?url', import: 'default' })
export const wallFile = (name: Layer) => files[`./textures/walls/${name}.webp`]
/** Every wall photograph the city asks for. */
export const wallPhotographs = layers.flatMap((name) => wallFile(name) ?? [])
