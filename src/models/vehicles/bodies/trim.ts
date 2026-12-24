import type { Card } from './card.ts'
import type { Layer } from './skin.ts'

type Source = (style: number, card: Card, detail: 'near' | 'traffic') => (Layer | undefined)[]
let source: Source = () => []
/** The emblem workshop registers here, so that badges join the opaque draw. */
export const wearEmblems = (make: Source) => void (source = make)
export const emblems: Source = (...args) => source(...args)
